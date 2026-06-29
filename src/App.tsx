import React, { useState, useEffect } from 'react';
import { Bus, BusRoute, BusStop, Passenger, Driver, GameStats, GameTab } from './types';
import { DEFAULT_BUSES, DEFAULT_ROUTES, BUS_STOPS } from './utils/gameData';
import { sfx } from './utils/audio';
import Office from './components/Office';
import Garage from './components/Garage';
import DriverSquad from './components/DriverSquad';
import RoutesSelector from './components/RoutesSelector';
import BusCanvas from './components/BusCanvas';
import { motion, AnimatePresence } from 'motion/react';
import { Bus as BusIcon, Landmark, Users, Route as RouteIcon, TrendingUp, Info, Play, Volume2, VolumeX, Award } from 'lucide-react';

export default function App() {
  // --- ROOT TYCOON STATE ---
  const [cash, setCash] = useState<number>(() => {
    const saved = localStorage.getItem('cbs_cash');
    return saved ? parseFloat(saved) : 2500; // start with some active budget
  });

  const [stats, setStats] = useState<GameStats>(() => {
    const saved = localStorage.getItem('cbs_stats');
    return saved ? JSON.parse(saved) : {
      totalPassengersDelivered: 0,
      totalEarnings: 2500,
      totalFines: 0,
      totalFuelSpent: 0,
      totalDistanceDriven: 0,
    };
  });

  const [fleet, setFleet] = useState<Bus[]>(() => {
    const saved = localStorage.getItem('cbs_fleet');
    return saved ? JSON.parse(saved) : DEFAULT_BUSES;
  });

  const [drivers, setDrivers] = useState<Driver[]>(() => {
    const saved = localStorage.getItem('cbs_drivers');
    return saved ? JSON.parse(saved) : []; // hired drivers roster
  });

  const [routes, setRoutes] = useState<BusRoute[]>(() => {
    const saved = localStorage.getItem('cbs_routes');
    return saved ? JSON.parse(saved) : DEFAULT_ROUTES;
  });

  const [activeBusId, setActiveBusId] = useState<string>(() => {
    const saved = localStorage.getItem('cbs_activeBusId');
    return saved ? saved : 'bus_standard';
  });

  const [activeTab, setActiveTab] = useState<GameTab>('office');
  const [activeDrivingRoute, setActiveDrivingRoute] = useState<BusRoute | null>(null);

  // --- AUTOMATION STATE ---
  const [driverLogs, setDriverLogs] = useState<string[]>(() => {
    const saved = localStorage.getItem('cbs_logs');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [activeDriverRouteAssignments, setActiveDriverRouteAssignments] = useState<{ [driverId: string]: string | null }>(() => {
    const saved = localStorage.getItem('cbs_driver_routes');
    return saved ? JSON.parse(saved) : {};
  });

  const [driverProgress, setDriverProgress] = useState<{ [driverId: string]: number }>({});
  const [showSplash, setShowSplash] = useState<boolean>(true);

  // --- PERSISTENCE EFFECT ---
  useEffect(() => {
    localStorage.setItem('cbs_cash', cash.toString());
    localStorage.setItem('cbs_stats', JSON.stringify(stats));
    localStorage.setItem('cbs_fleet', JSON.stringify(fleet));
    localStorage.setItem('cbs_drivers', JSON.stringify(drivers));
    localStorage.setItem('cbs_routes', JSON.stringify(routes));
    localStorage.setItem('cbs_activeBusId', activeBusId);
    localStorage.setItem('cbs_logs', JSON.stringify(driverLogs));
    localStorage.setItem('cbs_driver_routes', JSON.stringify(activeDriverRouteAssignments));
  }, [cash, stats, fleet, drivers, routes, activeBusId, driverLogs, activeDriverRouteAssignments]);

  // --- ROUTE AUTOMATION / BACKGROUND EARNINGS THREAD ---
  useEffect(() => {
    const timer = setInterval(() => {
      // Skip updates if driving active canvas
      if (activeDrivingRoute) return;

      setDrivers(prevDrivers => {
        if (prevDrivers.length === 0) return prevDrivers;

        const nextProgress = { ...driverProgress };
        let cashEarnedBatch = 0;
        let logsPushed: string[] = [];
        let statsPassengers = 0;
        let statsEarnings = 0;

        const updatedDrivers = prevDrivers.map(drv => {
          const routeId = activeDriverRouteAssignments[drv.id];
          if (!routeId || !drv.assignedBusId) {
            // clear progress if unassigned
            nextProgress[drv.id] = 0;
            return drv;
          }

          // Active route being driven passively
          const route = routes.find(r => r.id === routeId);
          const bus = fleet.find(b => b.id === drv.assignedBusId);
          if (!route || !bus) return drv;

          // Increment progress based on driver skill (higher skill = faster route completion)
          const baseSpeed = 4; // 4% per tick (25 seconds total run)
          const skillMultiplier = 1 + (drv.skillLevel - 1) * 0.15;
          const currentProgress = (driverProgress[drv.id] || 0) + (baseSpeed * skillMultiplier);

          if (currentProgress >= 100) {
            // Completed route!
            nextProgress[drv.id] = 0;

            // Earnings math
            const basePayout = route.baseReward;
            const passengerCount = Math.floor(bus.capacity * (0.6 + Math.random() * 0.3));
            const ticketEarnings = passengerCount * 8; // $8 per ticket
            const grossEarnings = basePayout + ticketEarnings;
            const salaryExpense = drv.salary;
            const netEarnings = grossEarnings - salaryExpense;

            cashEarnedBatch += netEarnings;
            statsPassengers += passengerCount;
            statsEarnings += grossEarnings;

            const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            logsPushed.push(
              `[${timeString}] ${drv.name} completed "${route.name}" with "${bus.name}". Ticket sales: $${ticketEarnings}. Base pay: $${basePayout}. Employee salary: -$${salaryExpense}. Net profit: +$${netEarnings.toFixed(2)}.`
            );

            // Play clean passive cash effect chime
            sfx.playBoarding();

            return {
              ...drv,
              status: 'idle' as const
            };
          } else {
            nextProgress[drv.id] = currentProgress;
            return {
              ...drv,
              status: 'driving' as const
            };
          }
        });

        // Batch cash changes & logs to avoid render loop crashes
        if (cashEarnedBatch !== 0) {
          setCash(c => Math.max(0, c + cashEarnedBatch));
          setStats(s => ({
            ...s,
            totalPassengersDelivered: s.totalPassengersDelivered + statsPassengers,
            totalEarnings: s.totalEarnings + statsEarnings,
          }));
        }

        if (logsPushed.length > 0) {
          setDriverLogs(prev => [
            ...logsPushed,
            ...prev.slice(0, 40) // cap logs size
          ]);
        }

        setDriverProgress(nextProgress);
        return updatedDrivers;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeDrivingRoute, activeDriverRouteAssignments, routes, fleet, driverProgress]);

  // --- ACTIONS HANDLERS ---
  const handleEarnCash = (amount: number) => {
    setCash(c => Math.max(0, c + amount));
  };

  const handleUpdateBusCondition = (condition: number, fuel: number) => {
    setFleet(prev =>
      prev.map(b => (b.id === activeBusId ? { ...b, condition, fuel } : b))
    );
  };

  const handleRecordStats = (passengers: number, earnings: number, fuelSpent: number, distance: number) => {
    setStats(prev => ({
      ...prev,
      totalPassengersDelivered: prev.totalPassengersDelivered + passengers,
      totalEarnings: prev.totalEarnings + earnings,
      totalFuelSpent: prev.totalFuelSpent + fuelSpent,
      totalDistanceDriven: prev.totalDistanceDriven + distance,
    }));
  };

  const handleBuyBus = (busId: string, price: number) => {
    if (cash >= price) {
      setCash(c => c - price);
      setFleet(prev =>
        prev.map(b => (b.id === busId ? { ...b, unlocked: true } : b))
      );
      sfx.playCoin();
    }
  };

  const handleSelectBus = (busId: string) => {
    setActiveBusId(busId);
    sfx.playDoor();
  };

  const handleQuickRepair = (busId: string) => {
    const bus = fleet.find(b => b.id === busId);
    if (bus && cash >= bus.repairCost) {
      setCash(c => c - bus.repairCost);
      setFleet(prev =>
        prev.map(b => (b.id === busId ? { ...b, condition: 100 } : b))
      );
      sfx.playRefuel();
    }
  };

  const handleQuickRefuel = (busId: string) => {
    const bus = fleet.find(b => b.id === busId);
    if (bus && cash >= 30) {
      setCash(c => c - 30);
      setFleet(prev =>
        prev.map(b => (b.id === busId ? { ...b, fuel: 100 } : b))
      );
      sfx.playRefuel();
    }
  };

  const handlePaintBus = (busId: string, color: string) => {
    setFleet(prev =>
      prev.map(b => (b.id === busId ? { ...b, color } : b))
    );
    sfx.playDoor();
  };

  const handleHireDriver = (driverId: string) => {
    setDrivers(prev => {
      // Avoid duplicates
      if (prev.some(d => d.id === driverId)) return prev;
      
      const newDriver: Driver = {
        id: driverId,
        name: driverId.replace('driver_', '').split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        skillLevel: driverId === 'driver_rookie_ryan' ? 1 : driverId === 'driver_steady_sarah' ? 3 : driverId === 'driver_speedy_sam' ? 4 : 5,
        salary: driverId === 'driver_rookie_ryan' ? 60 : driverId === 'driver_steady_sarah' ? 120 : driverId === 'driver_speedy_sam' ? 180 : 220,
        assignedBusId: null,
        status: 'idle',
        avatar: driverId.includes('ryan') || driverId.includes('sam') ? '👨‍✈️' : '👩‍✈️',
      };
      
      sfx.playCoin();
      return [...prev, newDriver];
    });
  };

  const handleAssignBus = (driverId: string, busId: string | null) => {
    setDrivers(prev =>
      prev.map(d => (d.id === driverId ? { ...d, assignedBusId: busId } : d))
    );
    sfx.playDoor();
  };

  const handleAssignRoute = (driverId: string, routeId: string | null) => {
    setActiveDriverRouteAssignments(prev => ({
      ...prev,
      [driverId]: routeId,
    }));
    sfx.playDoor();
  };

  const handleUnlockRoute = (routeId: string, cost: number) => {
    if (cash >= cost) {
      setCash(c => c - cost);
      setRoutes(prev =>
        prev.map(r => (r.id === routeId ? { ...r, unlocked: true } : r))
      );
      sfx.playCoin();
    }
  };

  const handleClearProgress = () => {
    localStorage.clear();
    setCash(2500);
    setStats({
      totalPassengersDelivered: 0,
      totalEarnings: 2500,
      totalFines: 0,
      totalFuelSpent: 0,
      totalDistanceDriven: 0,
    });
    setFleet(DEFAULT_BUSES);
    setDrivers([]);
    setRoutes(DEFAULT_ROUTES);
    setActiveBusId('bus_standard');
    setDriverLogs([]);
    setActiveDriverRouteAssignments({});
    setDriverProgress({});
    setActiveDrivingRoute(null);
    setActiveTab('office');
  };

  // --- CONDITIONAL RENDERING ---
  const activeBus = fleet.find(b => b.id === activeBusId) || fleet[0];

  if (activeDrivingRoute) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
        {/* Driving view header */}
        <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center text-lg shadow">🚍</span>
            <div>
              <h1 className="text-lg font-black tracking-tight text-white uppercase font-sans">Active Pilot Cabin</h1>
              <p className="text-xs text-slate-400">Controls: ARROWS / WASD steering | SPACE doors & refueling</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[10px] font-semibold text-slate-500 font-mono">PILOT VEHICLE</div>
              <div className="text-sm font-bold text-sky-400">{activeBus.name}</div>
            </div>
          </div>
        </header>

        {/* Driving view body */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
          <BusCanvas
            activeBus={activeBus}
            activeRoute={activeDrivingRoute}
            onEarnCash={handleEarnCash}
            onUpdateBusCondition={handleUpdateBusCondition}
            onRecordStats={handleRecordStats}
            onExitDriving={() => setActiveDrivingRoute(null)}
          />
        </main>

        <footer className="bg-slate-900 border-t border-slate-800 py-3 text-center text-xs text-slate-500 font-mono">
          City Bus Driving Simulator 2.0 • Metropolis Transit Authority
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased pb-12">
      {/* Visual Splash Page */}
      {showSplash && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.08)_0,transparent_100%)]" />
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-xl flex flex-col items-center z-10"
          >
            <div className="text-7xl mb-6 filter drop-shadow">🚌</div>
            <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-none uppercase">
              City Bus <span className="text-amber-500">Simulator</span>
            </h1>
            <p className="text-sm text-slate-400 mt-4 max-w-md leading-relaxed font-sans">
              Take the driver seat of giant city cruisers, establish routes, customize paint, hire driver crews, and automate an extensive transport tycoon company.
            </p>

            <button
              onClick={() => {
                setShowSplash(false);
                sfx.playDoor();
              }}
              className="mt-8 px-8 py-4 bg-sky-600 hover:bg-sky-500 text-white font-extrabold tracking-wider rounded-2xl cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-lg shadow-sky-500/20 text-sm uppercase font-mono"
            >
              Enter Corporate Office
            </button>
          </motion.div>
        </div>
      )}

      {/* Main Dashboard UI Header */}
      <header className="sticky top-0 z-20 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3 self-start md:self-auto">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-2xl shadow shadow-amber-500/10">
            🚌
          </div>
          <div>
            <h1 className="text-base font-black tracking-tight text-white uppercase font-sans">City Bus Simulator</h1>
            <p className="text-[10px] font-mono text-slate-500 tracking-wider">MTA TYCOON COMMAND PORTAL</p>
          </div>
        </div>

        {/* Header telemetry bento */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
          {/* Cash */}
          <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-850 flex items-center gap-2">
            <span className="text-slate-500 uppercase text-[9px] font-bold">BALANCE</span>
            <span className="text-green-400 font-bold">${cash.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>

          {/* Active Bus */}
          <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-850 flex items-center gap-2">
            <span className="text-slate-500 uppercase text-[9px] font-bold">ACTIVE BUS</span>
            <span className="text-white font-bold">{activeBus.name}</span>
          </div>

          {/* Passengers */}
          <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-850 flex items-center gap-2">
            <span className="text-slate-500 uppercase text-[9px] font-bold">DELIVERED</span>
            <span className="text-sky-400 font-bold">{stats.totalPassengersDelivered} riders</span>
          </div>
        </div>
      </header>

      {/* Central Content Panel */}
      <main className="max-w-7xl w-full mx-auto px-4 md:px-6 mt-8 flex flex-col gap-6">
        
        {/* Dashboard Tabs Selector */}
        <div className="flex flex-wrap gap-2.5 bg-slate-900/60 p-2 rounded-2xl border border-slate-850 self-start">
          <button
            onClick={() => { setActiveTab('office'); sfx.playBoarding(); }}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold font-sans transition select-none cursor-pointer flex items-center gap-2 ${
              activeTab === 'office'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            🏢 Executive HQ
          </button>
          <button
            onClick={() => { setActiveTab('routes'); sfx.playBoarding(); }}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold font-sans transition select-none cursor-pointer flex items-center gap-2 ${
              activeTab === 'routes'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            🧭 Dispatch Boards
          </button>
          <button
            onClick={() => { setActiveTab('garage'); sfx.playBoarding(); }}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold font-sans transition select-none cursor-pointer flex items-center gap-2 ${
              activeTab === 'garage'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            🔧 Repair Garage
          </button>
          <button
            onClick={() => { setActiveTab('drivers'); sfx.playBoarding(); }}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold font-sans transition select-none cursor-pointer flex items-center gap-2 ${
              activeTab === 'drivers'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            👨‍✈️ Driver Crews
          </button>
        </div>

        {/* Active Tab rendering */}
        <div className="min-h-[450px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === 'office' && (
                <Office
                  cash={cash}
                  stats={stats}
                  drivers={drivers}
                  fleet={fleet}
                  driverLogs={driverLogs}
                  onClearProgress={handleClearProgress}
                />
              )}

              {activeTab === 'garage' && (
                <Garage
                  fleet={fleet}
                  activeBusId={activeBusId}
                  cash={cash}
                  onBuyBus={handleBuyBus}
                  onSelectBus={handleSelectBus}
                  onQuickRepair={handleQuickRepair}
                  onQuickRefuel={handleQuickRefuel}
                  onPaintBus={handlePaintBus}
                />
              )}

              {activeTab === 'drivers' && (
                <DriverSquad
                  drivers={drivers}
                  fleet={fleet}
                  unlockedRoutes={routes.filter(r => r.unlocked)}
                  cash={cash}
                  onHireDriver={handleHireDriver}
                  onAssignBus={handleAssignBus}
                  onAssignRoute={handleAssignRoute}
                  activeDriverRouteAssignments={activeDriverRouteAssignments}
                  driverProgress={driverProgress}
                />
              )}

              {activeTab === 'routes' && (
                <RoutesSelector
                  routes={routes}
                  cash={cash}
                  onUnlockRoute={handleUnlockRoute}
                  onSelectRouteToDrive={setActiveDrivingRoute}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

      </main>
    </div>
  );
}

import React from 'react';
import { Driver, Bus, BusRoute } from '../types';
import { CANDIDATE_DRIVERS } from '../utils/gameData';
import { Users, Bus as BusIcon, Route as RouteIcon, Briefcase, Zap, ShieldAlert } from 'lucide-react';

interface DriverSquadProps {
  drivers: Driver[];
  fleet: Bus[];
  unlockedRoutes: BusRoute[];
  cash: number;
  onHireDriver: (driverId: string) => void;
  onAssignBus: (driverId: string, busId: string | null) => void;
  onAssignRoute: (driverId: string, routeId: string | null) => void;
  activeDriverRouteAssignments: { [driverId: string]: string | null };
  driverProgress: { [driverId: string]: number }; // percentage of completion
}

export default function DriverSquad({
  drivers,
  fleet,
  unlockedRoutes,
  cash,
  onHireDriver,
  onAssignBus,
  onAssignRoute,
  activeDriverRouteAssignments,
  driverProgress,
}: DriverSquadProps) {

  // Filter out buses that are unlocked and currently available (not the active player bus, but we can allow assigning any owned bus)
  const ownedBuses = fleet.filter(b => b.unlocked);

  return (
    <div className="space-y-6">
      {/* Upper header summary banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">Employee Roster & Route Automation</h2>
          <p className="text-xs text-slate-400 mt-1">
            Hire skilled transit conductors, provide them with owned buses from your fleet, and assign them to automatic background routes.
          </p>
        </div>
        <div className="flex gap-4">
          <div className="px-4 py-2 rounded-xl bg-slate-950/60 text-xs border border-slate-850 font-mono text-center text-slate-400">
            Hired Staff: <strong className="text-white font-bold">{drivers.length} / {CANDIDATE_DRIVERS.length}</strong>
          </div>
        </div>
      </div>

      {/* Grid of drivers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CANDIDATE_DRIVERS.map(driverTemplate => {
          // Check if we actually hired this driver
          const hiredDriverRecord = drivers.find(d => d.id === driverTemplate.id);
          const isHired = !!hiredDriverRecord;
          const currentDriver = hiredDriverRecord || driverTemplate;
          
          const assignedRouteId = activeDriverRouteAssignments[currentDriver.id] || null;
          const assignedRoute = unlockedRoutes.find(r => r.id === assignedRouteId);
          const progress = driverProgress[currentDriver.id] || 0;
          const isDriving = !!assignedRouteId && !!currentDriver.assignedBusId;

          // Find which buses are already assigned to other drivers
          const isBusAssignedElsewhere = (busId: string) => {
            return drivers.some(d => d.id !== currentDriver.id && d.assignedBusId === busId);
          };

          return (
            <div
              key={currentDriver.id}
              className={`rounded-2xl border p-5 transition flex flex-col justify-between ${
                isHired
                  ? isDriving
                    ? 'bg-slate-900/80 border-green-500 shadow-emerald-500/5 shadow-md animate-pulse-slow'
                    : 'bg-slate-900 border-sky-500/60 shadow-sky-500/5 shadow'
                  : 'bg-slate-900 border-slate-800/80 filter saturate-75 opacity-90'
              }`}
            >
              <div>
                {/* Header: Avatar, Name, Hiring status pill */}
                <div className="flex items-center justify-between border-b border-slate-800/50 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-4xl filter drop-shadow">{currentDriver.avatar}</span>
                    <div>
                      <h4 className="font-extrabold text-white text-base">{currentDriver.name}</h4>
                      <div className="flex items-center gap-1.5 mt-0.5 font-mono text-[10px] text-slate-400 uppercase">
                        <span>Staff Skill:</span>
                        <div className="flex text-amber-500 font-bold">
                          {'★'.repeat(currentDriver.skillLevel)}
                          {'☆'.repeat(5 - currentDriver.skillLevel)}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div>
                    {isHired ? (
                      <span className="px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-400 font-mono text-[10px] font-bold">
                        HIRED CONTRACT
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-slate-950 text-slate-500 font-mono text-[10px] border border-slate-850">
                        AVAILABLE FOR CONTRACT
                      </span>
                    )}
                  </div>
                </div>

                {/* Salary details and Specs */}
                <div className="grid grid-cols-2 gap-4 my-4 font-mono text-xs text-slate-400">
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-900">
                    <div className="text-[10px] text-slate-500">SALARY (PER RUN)</div>
                    <span className="text-emerald-400 font-bold text-sm">${currentDriver.salary}</span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-900">
                    <div className="text-[10px] text-slate-500">EFFICIENCY SPEED</div>
                    <span className="text-white font-bold text-sm">+{currentDriver.skillLevel * 15}% bonus</span>
                  </div>
                </div>

                {/* Automation assignment interface (If hired) */}
                {isHired ? (
                  <div className="space-y-3.5 pt-1.5">
                    {/* Vehicle Assignment Dropdown */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold font-mono text-slate-500 uppercase flex items-center gap-1">
                        <BusIcon className="w-3.5 h-3.5" /> Assign Fleet Vehicle
                      </label>
                      <select
                        value={currentDriver.assignedBusId || ''}
                        onChange={(e) => onAssignBus(currentDriver.id, e.target.value || null)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono cursor-pointer outline-none focus:border-sky-500"
                      >
                        <option value="">-- No Bus Assigned --</option>
                        {ownedBuses.map(bus => {
                          const assigned = isBusAssignedElsewhere(bus.id);
                          return (
                            <option
                              key={bus.id}
                              value={bus.id}
                              disabled={assigned}
                            >
                              {bus.name} {assigned ? '(Assigned elsewhere)' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {/* Route Assignment Dropdown */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold font-mono text-slate-500 uppercase flex items-center gap-1">
                        <RouteIcon className="w-3.5 h-3.5" /> Assign Transit Route
                      </label>
                      <select
                        value={assignedRouteId || ''}
                        onChange={(e) => onAssignRoute(currentDriver.id, e.target.value || null)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono cursor-pointer outline-none focus:border-sky-500"
                      >
                        <option value="">-- No Route Assigned (Passive) --</option>
                        {unlockedRoutes.map(route => (
                          <option key={route.id} value={route.id}>
                            {route.name} (Base Reward: +${route.baseReward})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Live Progress Bar (if automated driving is active) */}
                    {isDriving ? (
                      <div className="bg-slate-950 border border-slate-850 p-3 rounded-xl">
                        <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-green-500 animate-ping shrink-0" />
                            Driving {assignedRoute?.name}
                          </span>
                          <span className="text-green-400 font-bold">{Math.round(progress)}%</span>
                        </div>
                        <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-green-500 h-full rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3 text-[11px] text-amber-500 font-mono flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4" />
                        <span>Assign both a bus and an active route to automate driving.</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-4 text-center">
                    <p className="text-slate-500 font-sans text-xs max-w-[280px] mx-auto mb-4">
                      Hire {currentDriver.name} to expand operations and collect passive ticket sales revenue.
                    </p>
                    <button
                      onClick={() => onHireDriver(currentDriver.id)}
                      className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold font-mono text-xs transition shadow cursor-pointer select-none"
                    >
                      Hire Contract & Retain Employee
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

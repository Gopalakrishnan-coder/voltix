import React, { useEffect, useRef, useState } from 'react';
import { Bus, BusRoute, BusStop, Passenger, GameStats } from '../types';
import { BUS_STOPS, CITY_ROADS, MAP_BUILDINGS, CANVAS_WIDTH, CANVAS_HEIGHT, RANDOM_NAMES } from '../utils/gameData';
import { sfx } from '../utils/audio';
import { Play, RotateCcw, AlertTriangle, ShieldCheck, Fuel, Eye, Compass, Gauge, Users, ArrowLeft, Volume2, VolumeX, Flame } from 'lucide-react';

interface BusCanvasProps {
  activeBus: Bus;
  activeRoute: BusRoute;
  onEarnCash: (amount: number) => void;
  onUpdateBusCondition: (condition: number, fuel: number) => void;
  onRecordStats: (passengers: number, earnings: number, fuelSpent: number, distance: number) => void;
  onExitDriving: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface TrafficCar {
  id: string;
  x: number;
  y: number;
  speed: number;
  direction: 'H' | 'V'; // Horizontal or Vertical
  axisValue: number; // Y for H-car, X for V-car
  color: string;
  length: number;
  width: number;
  targetSpeed: number;
}

export default function BusCanvas({
  activeBus,
  activeRoute,
  onEarnCash,
  onUpdateBusCondition,
  onRecordStats,
  onExitDriving,
}: BusCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Driving states
  const [x, setX] = useState<number>(600);
  const [y, setY] = useState<number>(130); // Place on the top central road
  const [angle, setAngle] = useState<number>(0); // 0 = pointing right (East)
  const [speed, setSpeed] = useState<number>(0);
  const [fuel, setFuel] = useState<number>(activeBus.fuel);
  const [condition, setCondition] = useState<number>(activeBus.condition);
  const [doorsOpen, setDoorsOpen] = useState<boolean>(false);
  const [isRefueling, setIsRefueling] = useState<boolean>(false);
  const [isRepairing, setIsRepairing] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(sfx.getMuteState());

  // Passenger state
  const [boardedPassengers, setBoardedPassengers] = useState<Passenger[]>([]);
  const [waitingPassengers, setWaitingPassengers] = useState<Passenger[]>([]);
  const [currentRouteStopIndex, setCurrentRouteStopIndex] = useState<number>(0);
  const [routeCompleted, setRouteCompleted] = useState<boolean>(false);

  // FX state
  const [particles, setParticles] = useState<Particle[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [trafficCars, setTrafficCars] = useState<TrafficCar[]>([]);

  // Controller state for touch screen / clicking
  const [keys, setKeys] = useState<{ [key: string]: boolean }>({});
  const [isNearServiceStation, setIsNearServiceStation] = useState<boolean>(false);
  const [isNearBusStop, setIsNearBusStop] = useState<BusStop | null>(null);

  // Store variables in refs to access in requestAnimationFrame without closures issues
  const stateRef = useRef({
    x: 600,
    y: 130,
    angle: 0,
    speed: 0,
    fuel: activeBus.fuel,
    condition: activeBus.condition,
    doorsOpen: false,
    particles: [] as Particle[],
    floatingTexts: [] as FloatingText[],
    trafficCars: [] as TrafficCar[],
    keys: {} as { [key: string]: boolean },
    boardedPassengers: [] as Passenger[],
    waitingPassengers: [] as Passenger[],
    currentRouteStopIndex: 0,
    isRefueling: false,
    isRepairing: false,
  });

  // Synchronize state with stateRef
  useEffect(() => {
    stateRef.current.x = x;
    stateRef.current.y = y;
    stateRef.current.angle = angle;
    stateRef.current.speed = speed;
    stateRef.current.fuel = fuel;
    stateRef.current.condition = condition;
    stateRef.current.doorsOpen = doorsOpen;
    stateRef.current.particles = particles;
    stateRef.current.floatingTexts = floatingTexts;
    stateRef.current.trafficCars = trafficCars;
    stateRef.current.boardedPassengers = boardedPassengers;
    stateRef.current.waitingPassengers = waitingPassengers;
    stateRef.current.currentRouteStopIndex = currentRouteStopIndex;
    stateRef.current.isRefueling = isRefueling;
    stateRef.current.isRepairing = isRepairing;
  }, [x, y, angle, speed, fuel, condition, doorsOpen, particles, floatingTexts, trafficCars, boardedPassengers, waitingPassengers, currentRouteStopIndex, isRefueling, isRepairing]);

  // Synchronize keys
  useEffect(() => {
    stateRef.current.keys = keys;
  }, [keys]);

  // Initialize passengers and traffic
  useEffect(() => {
    // Generate initial passengers standing at stops
    const initialPassengers: Passenger[] = [];
    BUS_STOPS.forEach(stop => {
      // Pick random number of passengers (2 to 5 per stop)
      const count = Math.floor(Math.random() * 4) + 2;
      for (let i = 0; i < count; i++) {
        // Find a random target stop different from the current one
        const potentialTargets = BUS_STOPS.filter(s => s.id !== stop.id);
        const targetStop = potentialTargets[Math.floor(Math.random() * potentialTargets.length)];
        
        initialPassengers.push({
          id: `psg_${Math.random().toString(36).substr(2, 9)}`,
          name: RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)],
          sourceStopId: stop.id,
          targetStopId: targetStop.id,
          satisfaction: 100,
          farePaid: 0,
          state: 'waiting',
          // Random offset for visual grouping at stop
          x: (Math.random() - 0.5) * 35,
          y: (Math.random() - 0.5) * 35,
        });
      }
    });
    setWaitingPassengers(initialPassengers);

    // Generate traffic cars
    const initialTraffic: TrafficCar[] = [
      { id: 'tf_1', x: 100, y: 130, speed: 2, direction: 'H', axisValue: 130, color: '#38BDF8', length: 32, width: 18, targetSpeed: 2.2 },
      { id: 'tf_2', x: 800, y: 430, speed: -2, direction: 'H', axisValue: 430, color: '#A855F7', length: 32, width: 18, targetSpeed: -1.8 },
      { id: 'tf_3', x: 150, y: 300, speed: 1.5, direction: 'V', axisValue: 150, color: '#F43F5E', length: 18, width: 32, targetSpeed: 1.6 },
      { id: 'tf_4', x: 1050, y: 500, speed: -1.8, direction: 'V', axisValue: 1050, color: '#06B6D4', length: 18, width: 32, targetSpeed: -2.0 },
    ];
    setTrafficCars(initialTraffic);

    // Initialize bus position to starting stop of active route
    const firstStopId = activeRoute.stopIds[0];
    const startingStop = BUS_STOPS.find(s => s.id === firstStopId);
    if (startingStop) {
      setX(startingStop.x);
      setY(startingStop.y + 40); // slightly offset off the stop
      setAngle(0);
    }

    // Start engine sounds
    sfx.startEngine();
    
    return () => {
      sfx.stopEngine();
    };
  }, [activeRoute]);

  // Key handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 's', 'a', 'd', 'e'].includes(e.key) || ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 's', 'a', 'd', 'e'].includes(k)) {
        e.preventDefault();
      }
      setKeys(prev => ({ ...prev, [e.key]: true, [k]: true }));
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      setKeys(prev => ({ ...prev, [e.key]: false, [k]: false }));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Check proximity to service center and stops
  const checkProximity = (bx: number, by: number) => {
    // 1. Gas Station is at (600, 400)
    const distToService = Math.hypot(bx - 600, by - 400);
    const nearService = distToService < 70;
    
    // 2. Nearest Bus Stop
    let nearStop: BusStop | null = null;
    for (const stop of BUS_STOPS) {
      const dist = Math.hypot(bx - stop.x, by - stop.y);
      if (dist < 65) {
        nearStop = stop;
        break;
      }
    }

    return { nearService, nearStop };
  };

  // Passenger boarding and deboarding operation
  const handleDoorToggle = () => {
    const ref = stateRef.current;
    if (ref.speed > 0.3) {
      addFloatingText(ref.x, ref.y - 20, "Stop bus first!", "#EF4444");
      return;
    }

    const nextDoorsOpen = !ref.doorsOpen;
    setDoorsOpen(nextDoorsOpen);
    sfx.playDoor();

    if (nextDoorsOpen) {
      const { nearStop } = checkProximity(ref.x, ref.y);
      if (nearStop) {
        // Is this stop part of our route?
        const currentTargetStopId = activeRoute.stopIds[ref.currentRouteStopIndex];
        const isTargetStop = nearStop.id === currentTargetStopId;

        // Check if we are at the correct route stop
        if (!isTargetStop) {
          addFloatingText(ref.x, ref.y - 30, `Wrong stop! Next is ${BUS_STOPS.find(s => s.id === currentTargetStopId)?.name}`, "#F59E0B");
        }

        // 1. Deboard passengers whose target is this stop
        const departing = ref.boardedPassengers.filter(p => p.targetStopId === nearStop!.id);
        const remaining = ref.boardedPassengers.filter(p => p.targetStopId !== nearStop!.id);

        let earned = 0;
        let deliveredCount = 0;
        
        departing.forEach(p => {
          // Calculate fare based on stop distance + satisfaction bonus
          const baseFare = 20;
          const ratingBonus = Math.floor(p.satisfaction / 5); // up to $20 bonus
          const totalFare = baseFare + ratingBonus;
          earned += totalFare;
          deliveredCount++;

          addFloatingText(ref.x + (Math.random() - 0.5) * 40, ref.y - 40, `+$${totalFare} 😊`, "#22C55E");
          sfx.playCoin();
        });

        if (deliveredCount > 0) {
          onEarnCash(earned);
          onRecordStats(deliveredCount, earned, 0, 0);
          setBoardedPassengers(remaining);
        }

        // 2. Board passengers waiting at this stop who want to ride on this route
        // A passenger wants to ride if their destination is on the remaining stops of the route
        const remainingStopsInRoute = activeRoute.stopIds.slice(ref.currentRouteStopIndex);
        
        const boardingCandidates = ref.waitingPassengers.filter(
          p => p.sourceStopId === nearStop!.id && remainingStopsInRoute.includes(p.targetStopId)
        );

        if (boardingCandidates.length === 0 && departing.length === 0) {
          addFloatingText(ref.x, ref.y - 30, "No passengers for this route", "#94A3B8");
        }

        const newBoarded = [...remaining];
        let boardedCount = 0;
        const stillWaiting = [...ref.waitingPassengers];

        boardingCandidates.forEach(p => {
          if (newBoarded.length < activeBus.capacity) {
            // Remove from waiting list
            const idx = stillWaiting.findIndex(w => w.id === p.id);
            if (idx > -1) {
              stillWaiting.splice(idx, 1);
            }
            // Add to boarded
            p.state = 'riding';
            newBoarded.push(p);
            boardedCount++;
            
            // Stagger boarding visual effect
            setTimeout(() => {
              sfx.playBoarding();
            }, boardedCount * 120);
          } else {
            addFloatingText(ref.x, ref.y - 40, "Bus Full! ⚠️", "#EF4444");
          }
        });

        if (boardedCount > 0) {
          setBoardedPassengers(newBoarded);
          setWaitingPassengers(stillWaiting);
          addFloatingText(ref.x, ref.y - 30, `Boarded ${boardedCount} passengers`, "#3B82F6");
        }

        // 3. Update route progress if we visited the correct designated stop
        if (isTargetStop) {
          const nextStopIndex = ref.currentRouteStopIndex + 1;
          if (nextStopIndex < activeRoute.stopIds.length) {
            setCurrentRouteStopIndex(nextStopIndex);
            addFloatingText(ref.x, ref.y - 50, `Route updated! Head to ${BUS_STOPS.find(s => s.id === activeRoute.stopIds[nextStopIndex])?.name}`, "#10B981");
          } else {
            // Entire route finished!
            setRouteCompleted(true);
            const routeBonus = activeRoute.baseReward;
            onEarnCash(routeBonus);
            onRecordStats(0, routeBonus, 0, 0);
            addFloatingText(ref.x, ref.y - 50, `🏆 Route Completed! Bonus +$${routeBonus}`, "#EAB308");
            sfx.playCoin();
          }
        }
      } else {
        addFloatingText(ref.x, ref.y - 30, "No bus stop nearby!", "#EF4444");
      }
    }
  };

  // Floating text utility
  const addFloatingText = (fx: number, fy: number, text: string, color: string) => {
    const id = `txt_${Math.random().toString(36).substr(2, 9)}`;
    setFloatingTexts(prev => [...prev, { id, x: fx, y: fy, text, color, life: 60 }]);
  };

  // Spark effects
  const addSparks = (sx: number, sy: number, color: string = '#F59E0B') => {
    const count = 12;
    const newParticles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3 + 1;
      newParticles.push({
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 3 + 1.5,
        color,
        alpha: 1.0,
        life: 0,
        maxLife: Math.random() * 20 + 15
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  };

  // Core Game Loop
  useEffect(() => {
    let animationFrameId: number;

    const updatePhysics = () => {
      const ref = stateRef.current;
      
      // Don't update if route finished
      if (routeCompleted) return;

      let nextX = ref.x;
      let nextY = ref.y;
      let nextAngle = ref.angle;
      let nextSpeed = ref.speed;
      let nextFuel = ref.fuel;
      let nextCondition = ref.condition;

      // Fuel and repair state
      let currentlyRefueling = false;
      let currentlyRepairing = false;

      // 1. Check if on road or off road
      let onRoad = false;
      const roadBuffer = 35; // bus width buffer
      for (const road of CITY_ROADS) {
        if (
          nextX >= road.x - roadBuffer &&
          nextX <= road.x + road.width + roadBuffer &&
          nextY >= road.y - roadBuffer &&
          nextY <= road.y + road.height + roadBuffer
        ) {
          onRoad = true;
          break;
        }
      }

      // Max Speed capped off road
      const maxSpeedMultiplier = onRoad ? 1.0 : 0.35;
      const maxSpeed = activeBus.speed * maxSpeedMultiplier;

      // Deduct passenger satisfaction slowly if driving off road
      if (!onRoad && ref.boardedPassengers.length > 0) {
        setBoardedPassengers(prev =>
          prev.map(p => ({
            ...p,
            satisfaction: Math.max(10, p.satisfaction - 0.05),
          }))
        );
      }

      // 2. Handle Inputs & Movement
      // If doors are open, cannot move
      if (ref.doorsOpen) {
        nextSpeed = Math.max(0, nextSpeed - 0.2); // brake quickly
      } else {
        // Accelerate
        if (ref.keys['arrowup'] || ref.keys['w']) {
          if (nextFuel > 0) {
            nextSpeed += 0.08;
            if (nextSpeed > maxSpeed) nextSpeed = maxSpeed;
            // Fuel cost
            nextFuel = Math.max(0, nextFuel - activeBus.efficiency * 0.04);
            
            // Add grey exhaust smoke particles from the rear of the bus
            if (Math.random() < 0.25) {
              const exhaustAngle = nextAngle + Math.PI; // behind the bus
              const exX = nextX + Math.cos(exhaustAngle) * 30;
              const exY = nextY + Math.sin(exhaustAngle) * 12;
              setParticles(prev => [
                ...prev,
                {
                  x: exX,
                  y: exY,
                  vx: Math.cos(exhaustAngle) * 0.5 + (Math.random() - 0.5) * 0.3,
                  vy: Math.sin(exhaustAngle) * 0.5 + (Math.random() - 0.5) * 0.3,
                  size: Math.random() * 4 + 3,
                  color: '#64748B', // slate smoke
                  alpha: 0.6,
                  life: 0,
                  maxLife: 30,
                },
              ]);
            }
          } else {
            addFloatingText(nextX, nextY - 30, "OUT OF FUEL! ⚠️", "#EF4444");
          }
        }
        // Reverse/Brake
        else if (ref.keys['arrowdown'] || ref.keys['s']) {
          if (nextSpeed > 0) {
            nextSpeed -= 0.15; // heavy brakes
          } else if (nextFuel > 0) {
            nextSpeed -= 0.04; // slow reverse
            if (nextSpeed < -1.5) nextSpeed = -1.5;
            nextFuel = Math.max(0, nextFuel - activeBus.efficiency * 0.02);
          }
        }
        // Coasting friction
        else {
          if (nextSpeed > 0) nextSpeed = Math.max(0, nextSpeed - 0.03);
          else if (nextSpeed < 0) nextSpeed = Math.min(0, nextSpeed + 0.03);
        }

        // Steering (can only steer when moving!)
        if (Math.abs(nextSpeed) > 0.1) {
          const steerSpeed = activeBus.handling * (nextSpeed > 0 ? 1 : -0.7);
          if (ref.keys['arrowleft'] || ref.keys['a']) {
            nextAngle -= steerSpeed;
          }
          if (ref.keys['arrowright'] || ref.keys['d']) {
            nextAngle += steerAngleCorrection(nextAngle, steerSpeed);
          }
        }
      }

      function steerAngleCorrection(currAngle: number, steerSpeed: number) {
        return steerSpeed;
      }

      // Update positions
      nextX += Math.cos(nextAngle) * nextSpeed;
      nextY += Math.sin(nextAngle) * nextSpeed;

      // Map boundary checks
      if (nextX < 20 || nextX > CANVAS_WIDTH - 20 || nextY < 20 || nextY > CANVAS_HEIGHT - 20) {
        // Bounce back!
        nextSpeed = -nextSpeed * 0.4;
        nextX = Math.max(20, Math.min(CANVAS_WIDTH - 20, nextX));
        nextY = Math.max(20, Math.min(CANVAS_HEIGHT - 20, nextY));
        nextCondition = Math.max(0, nextCondition - 4);
        sfx.playCrash();
        addSparks(nextX, nextY, '#EF4444');
        addFloatingText(nextX, nextY - 30, "-4% Durability 💥", "#EF4444");
      }

      // 3. Proximity Tasks: Refueling and Repairing
      const { nearService } = checkProximity(nextX, nextY);
      if (nearService && Math.abs(nextSpeed) < 0.2) {
        // Gas station refueling & repairing station
        if (ref.keys[' '] || ref.keys['e']) {
          // Refuel
          if (nextFuel < 100) {
            currentlyRefueling = true;
            nextFuel = Math.min(100, nextFuel + 0.8);
            sfx.playRefuel();
            onEarnCash(-0.4); // refuel cost ($0.4 per battery/gas tick)
            
            if (Math.random() < 0.1) {
              addFloatingText(nextX, nextY - 30, "Refueling... ⛽", "#F59E0B");
            }
          }
          // Repair
          if (nextCondition < 100) {
            currentlyRepairing = true;
            nextCondition = Math.min(100, nextCondition + 0.6);
            onEarnCash(-0.6); // repair cost
            
            if (Math.random() < 0.1) {
              addFloatingText(nextX, nextY - 30, "Repairing... 🔧", "#10B981");
            }
          }
        }
      }

      // 4. Collision checking with Buildings
      for (const building of MAP_BUILDINGS) {
        if (
          nextX >= building.x - 12 &&
          nextX <= building.x + building.width + 12 &&
          nextY >= building.y - 12 &&
          nextY <= building.y + building.height + 12
        ) {
          // Crash! Push away from building center
          const bCenterX = building.x + building.width / 2;
          const bCenterY = building.y + building.height / 2;
          const angleToBus = Math.atan2(nextY - bCenterY, nextX - bCenterX);
          
          nextX += Math.cos(angleToBus) * 15;
          nextY += Math.sin(angleToBus) * 15;
          nextSpeed = -nextSpeed * 0.3;
          
          nextCondition = Math.max(0, nextCondition - 6);
          sfx.playCrash();
          addSparks(nextX, nextY, '#EF4444');
          addFloatingText(nextX, nextY - 30, "Crash! -6% 💥", "#EF4444");

          // Lower passenger satisfaction on impact
          if (ref.boardedPassengers.length > 0) {
            setBoardedPassengers(prev =>
              prev.map(p => ({
                ...p,
                satisfaction: Math.max(10, p.satisfaction - 12),
              }))
            );
          }
          break;
        }
      }

      // 5. Update Traffic Cars & Traffic Collisions
      const updatedTraffic = ref.trafficCars.map(car => {
        let cx = car.x;
        let cy = car.y;
        
        if (car.direction === 'H') {
          cx += car.speed;
          if (cx < -40) cx = CANVAS_WIDTH + 40;
          if (cx > CANVAS_WIDTH + 40) cx = -40;
        } else {
          cy += car.speed;
          if (cy < -40) cy = CANVAS_HEIGHT + 40;
          if (cy > CANVAS_HEIGHT + 40) cy = -40;
        }

        // Check collision with our Bus
        const distToBus = Math.hypot(cx - nextX, cy - nextY);
        if (distToBus < 35) {
          // Traffic collision!
          nextSpeed = -nextSpeed * 0.5;
          nextCondition = Math.max(0, nextCondition - 8);
          sfx.playCrash();
          addSparks(cx, cy, '#EF4444');
          addFloatingText(nextX, nextY - 30, "Traffic Collision! -8% 💥", "#EF4444");

          if (ref.boardedPassengers.length > 0) {
            setBoardedPassengers(prev =>
              prev.map(p => ({
                ...p,
                satisfaction: Math.max(10, p.satisfaction - 15),
              }))
            );
          }

          // bounce traffic car back slightly
          if (car.direction === 'H') {
            cx -= car.speed * 4;
          } else {
            cy -= car.speed * 4;
          }
        }

        return {
          ...car,
          x: cx,
          y: cy,
        };
      });

      // 6. Bus breakdown check
      if (nextCondition <= 0) {
        addFloatingText(nextX, nextY - 30, "ENGINE FAILURE! Roadside assistance required (-$400) 🚨", "#EF4444");
        onEarnCash(-400);
        nextCondition = 100; // Resurrect bus
        nextSpeed = 0;
        // Teleport to garage/service center
        nextX = 600;
        nextY = 400;
        sfx.playCrash();
      }

      // Record Distance statistics
      const distDriven = Math.abs(nextSpeed) * 0.05; // speed scaled
      onRecordStats(0, 0, activeBus.efficiency * 0.005, distDriven);

      // Sound update: pitch based on speed
      const speedRatio = Math.min(1.0, Math.abs(nextSpeed) / activeBus.speed);
      sfx.updateEnginePitch(speedRatio);

      // Propagate changes to states
      setX(nextX);
      setY(nextY);
      setAngle(nextAngle);
      setSpeed(nextSpeed);
      setFuel(nextFuel);
      setCondition(nextCondition);
      setTrafficCars(updatedTraffic);
      setIsRefueling(currentlyRefueling);
      setIsRepairing(currentlyRepairing);

      // Trigger update back to parent
      onUpdateBusCondition(nextCondition, nextFuel);
    };

    const updateParticlesAndTexts = () => {
      const ref = stateRef.current;
      
      // Update particles
      const updatedParticles = ref.particles
        .map(p => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          alpha: Math.max(0, 1 - (p.life / p.maxLife)),
          life: p.life + 1,
        }))
        .filter(p => p.life < p.maxLife);
      setParticles(updatedParticles);

      // Update floating texts
      const updatedTexts = ref.floatingTexts
        .map(t => ({
          ...t,
          y: t.y - 0.7, // float up
          life: t.life - 1,
        }))
        .filter(t => t.life > 0);
      setFloatingTexts(updatedTexts);
    };

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const ref = stateRef.current;

      // --- DRAW BACKGROUND & GREEN AREAS ---
      ctx.fillStyle = '#1e293b'; // Slate 800 overall outer ring
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      // City Grass blocks (filling in the grid quadrants)
      ctx.fillStyle = '#064e3b'; // Deep emerald forest grass
      ctx.fillRect(30, 30, CANVAS_WIDTH - 60, CANVAS_HEIGHT - 60);

      // Grass blocks details
      ctx.fillStyle = '#0f766e'; // Subtle park/teal color inside quadrants
      // Block 1: Top Left
      ctx.fillRect(150 + 30, 100 + 30, 600 - 150 - 60, 400 - 100 - 60);
      // Block 2: Top Right
      ctx.fillRect(600 + 30, 100 + 30, 1050 - 600 - 60, 400 - 100 - 60);
      // Block 3: Bottom Left
      ctx.fillRect(150 + 30, 400 + 30, 600 - 150 - 60, 700 - 400 - 60);
      // Block 4: Bottom Right
      ctx.fillRect(600 + 30, 400 + 30, 1050 - 600 - 60, 700 - 400 - 60);

      // Sunset Beach Area (Far Left yellow sand overlay)
      ctx.fillStyle = '#FEF08A'; // Sand yellow
      ctx.fillRect(0, 0, 120, CANVAS_HEIGHT);
      // Beach ocean waves
      ctx.fillStyle = '#0284C7'; // Blue waves
      ctx.fillRect(0, 0, 30, CANVAS_HEIGHT);

      // --- DRAW ROADS ---
      CITY_ROADS.forEach(road => {
        ctx.fillStyle = '#334155'; // Slate 700
        ctx.fillRect(road.x, road.y, road.width, road.height);

        // Center lines (dashed)
        ctx.strokeStyle = '#FCD34D'; // Yellow dashed line
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 18]);
        ctx.beginPath();
        if (road.width > road.height) {
          // Horizontal road center line
          ctx.moveTo(road.x, road.y + road.height / 2);
          ctx.lineTo(road.x + road.width, road.y + road.height / 2);
        } else {
          // Vertical road center line
          ctx.moveTo(road.x + road.width / 2, road.y);
          ctx.lineTo(road.x + road.width / 2, road.y + road.height);
        }
        ctx.stroke();
        ctx.setLineDash([]); // Reset
      });

      // --- DRAW SERVICE CENTER & REFUELING STATION ---
      // Draw in the middle (600, 400) intersection
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(600, 400, 45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Draw a big charging bolt symbol inside
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 24px Inter';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⛽', 600, 400);

      const isNear = Math.hypot(ref.x - 600, ref.y - 400) < 70;
      if (isNear) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(600, 400, 70, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // --- DRAW BUILDINGS ---
      MAP_BUILDINGS.forEach(b => {
        // Draw 3D side shadow
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(b.x + 6, b.y + 6, b.width, b.height);

        // Main building
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.width, b.height);
        
        // Roof borders
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x, b.y, b.width, b.height);

        // Windows drawing
        ctx.fillStyle = '#FFFDE7'; // lighted windows
        const windowWidth = 8;
        const windowHeight = 12;
        const rows = b.floors || 3;
        const cols = Math.floor(b.width / 20);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            // Draw window if not a park or simple block
            if (b.type !== 'park' && (r + c) % 3 !== 0) {
              ctx.fillRect(b.x + 12 + c * 18, b.y + 12 + r * 22, windowWidth, windowHeight);
            }
          }
        }

        // Building Label
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '10px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(b.name, b.x + b.width / 2, b.y + b.height - 8);
      });

      // --- DRAW BUS STOPS ---
      BUS_STOPS.forEach(stop => {
        const isRouteStop = activeRoute.stopIds.includes(stop.id);
        const isNextTarget = stop.id === activeRoute.stopIds[ref.currentRouteStopIndex];

        // Draw stop bay on road
        ctx.fillStyle = isNextTarget ? 'rgba(16, 185, 129, 0.25)' : 'rgba(51, 65, 85, 0.4)';
        ctx.strokeStyle = isNextTarget ? '#10B981' : (isRouteStop ? '#3B82F6' : '#94A3B8');
        ctx.lineWidth = isNextTarget ? 3 : 1.5;
        
        // Draw bus stop docking bay box
        ctx.fillRect(stop.x - 30, stop.y - 30, 60, 60);
        ctx.strokeRect(stop.x - 30, stop.y - 30, 60, 60);

        // Flashing animation for target
        if (isNextTarget && Math.floor(Date.now() / 250) % 2 === 0) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.strokeRect(stop.x - 34, stop.y - 34, 68, 68);
        }

        // Draw Stop shelter sign
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(stop.x - 22, stop.y - 45, 44, 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px font-mono';
        ctx.textAlign = 'center';
        ctx.fillText('BUS STOP', stop.x, stop.y - 37);

        // Passenger circle pins waiting at stop
        const stopPassengers = ref.waitingPassengers.filter(p => p.sourceStopId === stop.id);
        stopPassengers.forEach((p, idx) => {
          const px = stop.x + (p.x || 0);
          const py = stop.y + (p.y || 0);

          // Head circle
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fill();

          // Body/Shirt (different colors)
          ctx.fillStyle = p.targetStopId === 'stop_sunset_beach' ? '#EF4444' : '#3B82F6';
          ctx.beginPath();
          ctx.arc(px, py + 5, 3.5, 0, Math.PI, true);
          ctx.fill();
        });

        // Passenger count badge
        if (stopPassengers.length > 0) {
          ctx.fillStyle = '#1E293B';
          ctx.beginPath();
          ctx.arc(stop.x + 25, stop.y - 25, 10, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 10px Inter';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(stopPassengers.length.toString(), stop.x + 25, stop.y - 25);
        }

        // Label stop name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(stop.name, stop.x, stop.y + 40);
      });

      // --- DRAW PARTICLES ---
      ref.particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // --- DRAW TRAFFIC CARS ---
      ref.trafficCars.forEach(car => {
        ctx.save();
        ctx.translate(car.x, car.y);
        ctx.fillStyle = car.color;
        
        // Body
        ctx.fillRect(-car.length / 2, -car.width / 2, car.length, car.width);
        
        // Windshield (glass)
        ctx.fillStyle = '#334155';
        if (car.direction === 'H') {
          const isGoingRight = car.speed > 0;
          ctx.fillRect(isGoingRight ? 4 : -12, -car.width / 2 + 2, 8, car.width - 4);
        } else {
          const isGoingDown = car.speed > 0;
          ctx.fillRect(-car.width / 2 + 2, isGoingDown ? 4 : -12, car.width - 4, 8);
        }

        // Headlights
        ctx.fillStyle = '#FEF08A';
        if (car.direction === 'H') {
          const isGoingRight = car.speed > 0;
          ctx.fillRect(isGoingRight ? car.length / 2 - 2 : -car.length / 2, -car.width / 2 + 2, 2, 3);
          ctx.fillRect(isGoingRight ? car.length / 2 - 2 : -car.length / 2, car.width / 2 - 5, 2, 3);
        } else {
          const isGoingDown = car.speed > 0;
          ctx.fillRect(-car.width / 2 + 2, isGoingDown ? car.length / 2 - 2 : -car.length / 2, 3, 2);
          ctx.fillRect(car.width / 2 - 5, isGoingDown ? car.length / 2 - 2 : -car.length / 2, 3, 2);
        }

        ctx.restore();
      });

      // --- DRAW THE PLAYER BUS ---
      ctx.save();
      ctx.translate(ref.x, ref.y);
      ctx.rotate(ref.angle);

      // Shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.fillRect(-38, -14, 76, 28);

      // Bus Main Body
      ctx.fillStyle = activeBus.color;
      ctx.fillRect(-35, -12, 70, 24);

      // Wheels
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-24, -14, 10, 3); // top front
      ctx.fillRect(-24, 11, 10, 3); // bottom front
      ctx.fillRect(16, -14, 12, 3); // top rear
      ctx.fillRect(16, 11, 12, 3); // bottom rear

      // White/Yellow trim borders
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-35, -12, 70, 24);

      // Windshield & Glass windows
      ctx.fillStyle = '#0F172A';
      // Front windshield
      ctx.fillRect(23, -10, 8, 20);
      // Side windows
      ctx.fillRect(-28, -10, 12, 4);
      ctx.fillRect(-12, -10, 12, 4);
      ctx.fillRect(4, -10, 12, 4);

      ctx.fillRect(-28, 6, 12, 4);
      ctx.fillRect(-12, 6, 12, 4);
      ctx.fillRect(4, 6, 12, 4);

      // Headlights projection
      ctx.fillStyle = 'rgba(253, 224, 71, 0.2)';
      ctx.beginPath();
      ctx.moveTo(33, -8);
      ctx.lineTo(130, -45);
      ctx.lineTo(130, 45);
      ctx.lineTo(33, 8);
      ctx.closePath();
      ctx.fill();

      // Bright Headlights dots
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(32, -9, 3, 4);
      ctx.fillRect(32, 5, 3, 4);

      // Tail brake lights
      ctx.fillStyle = ref.keys['arrowdown'] || ref.keys['s'] ? '#EF4444' : '#991B1B';
      ctx.fillRect(-35, -10, 2, 4);
      ctx.fillRect(-35, 6, 2, 4);

      // Animated Doors (if open)
      if (ref.doorsOpen) {
        ctx.fillStyle = '#38BDF8'; // cyan open doors
        ctx.fillRect(8, -13, 10, 2);
        ctx.fillRect(8, 11, 10, 2);
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(8, -13, 10, 1.5);
        ctx.fillRect(8, 11, 10, 1.5);
      }

      // Roof details (Double Decker / AC Units)
      if (activeBus.type === 'double_decker') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fillRect(-20, -6, 40, 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px Inter';
        ctx.fillText('SKYLINE 2D', -15, 3);
      } else if (activeBus.type === 'electric') {
        ctx.fillStyle = '#22C55E'; // green solar roof
        ctx.fillRect(-22, -8, 30, 16);
        ctx.fillStyle = '#000000';
        ctx.fillRect(12, -5, 10, 10); // battery pack
      }

      ctx.restore();

      // --- DRAW FLOATING REWARD TEXTS ---
      ref.floatingTexts.forEach(t => {
        ctx.fillStyle = t.color;
        ctx.font = 'bold 13px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(t.text, t.x, t.y);
      });

      // --- DRAW DOCKING / BOARDING STATUS OVERLAYS ---
      const { nearService, nearStop } = checkProximity(ref.x, ref.y);
      if (nearService) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(CANVAS_WIDTH / 2 - 200, 30, 400, 40);
        ctx.strokeStyle = '#F59E0B';
        ctx.strokeRect(CANVAS_WIDTH / 2 - 200, 30, 400, 40);
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '13px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('Hold [SPACE] or [E] to Refuel and Repair Bus', CANVAS_WIDTH / 2, 55);
      } else if (nearStop) {
        const isRouteStop = activeRoute.stopIds.includes(nearStop.id);
        const isTarget = nearStop.id === activeRoute.stopIds[ref.currentRouteStopIndex];
        
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(CANVAS_WIDTH / 2 - 220, 30, 440, 45);
        ctx.strokeStyle = isTarget ? '#10B981' : '#3B82F6';
        ctx.strokeRect(CANVAS_WIDTH / 2 - 220, 30, 440, 45);
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '13px Inter';
        ctx.textAlign = 'center';
        
        if (isTarget) {
          ctx.fillText(`Arrived at ${nearStop.name}. Press [SPACE] or click "OPEN DOORS"`, CANVAS_WIDTH / 2, 48);
          ctx.font = '10px Inter';
          ctx.fillStyle = '#A7F3D0';
          ctx.fillText('Passengers will board and pay fares!', CANVAS_WIDTH / 2, 63);
        } else if (isRouteStop) {
          ctx.fillText(`Arrived at ${nearStop.name}. (Optional route stop)`, CANVAS_WIDTH / 2, 48);
          ctx.font = '10px Inter';
          ctx.fillStyle = '#93C5FD';
          ctx.fillText('Press [SPACE] to drop off passengers early.', CANVAS_WIDTH / 2, 63);
        } else {
          ctx.fillText(`Arrived at ${nearStop.name}. (Not on active route)`, CANVAS_WIDTH / 2, 55);
        }
      }

      // --- HIGH TECH MINIMAP (BOTTOM RIGHT) ---
      const mmWidth = 140;
      const mmHeight = 100;
      const mmX = CANVAS_WIDTH - mmWidth - 15;
      const mmY = CANVAS_HEIGHT - mmHeight - 15;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(mmX, mmY, mmWidth, mmHeight);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mmX, mmY, mmWidth, mmHeight);

      // Draw mini roads
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.6)';
      ctx.lineWidth = 4;
      CITY_ROADS.forEach(road => {
        const rx = mmX + (road.x / CANVAS_WIDTH) * mmWidth;
        const ry = mmY + (road.y / CANVAS_HEIGHT) * mmHeight;
        const rw = (road.width / CANVAS_WIDTH) * mmWidth;
        const rh = (road.height / CANVAS_HEIGHT) * mmHeight;
        ctx.strokeRect(rx, ry, rw, rh);
      });

      // Draw mini stops
      BUS_STOPS.forEach(stop => {
        const isTarget = stop.id === activeRoute.stopIds[ref.currentRouteStopIndex];
        ctx.fillStyle = isTarget ? '#10B981' : '#3B82F6';
        const sx = mmX + (stop.x / CANVAS_WIDTH) * mmWidth;
        const sy = mmY + (stop.y / CANVAS_HEIGHT) * mmHeight;
        ctx.beginPath();
        ctx.arc(sx, sy, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw mini player bus
      const pBusX = mmX + (ref.x / CANVAS_WIDTH) * mmWidth;
      const pBusY = mmY + (ref.y / CANVAS_HEIGHT) * mmHeight;
      ctx.fillStyle = '#F59E0B'; // Gold dot
      ctx.beginPath();
      ctx.arc(pBusX, pBusY, 4, 0, Math.PI * 2);
      ctx.fill();
      
      // Flash player dot
      if (Math.floor(Date.now() / 200) % 2 === 0) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(pBusX, pBusY, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const loop = () => {
      updatePhysics();
      updateParticlesAndTexts();
      render();
      animationFrameId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [activeBus, activeRoute, routeCompleted]);

  // Hook space/E key to door toggle
  useEffect(() => {
    if (keys[' '] || keys['e']) {
      // Space toggles doors if near stop and not refueling
      const { nearStop, nearService } = checkProximity(x, y);
      if (nearStop && !nearService && speed < 0.2 && !doorsOpen) {
        handleDoorToggle();
        setKeys(prev => ({ ...prev, ' ': false, 'e': false })); // prevent multi-firing
      }
    }
  }, [keys, x, y, speed, doorsOpen]);

  // Custom on-screen controllers
  const triggerVirtualKey = (key: string, isDown: boolean) => {
    setKeys(prev => ({ ...prev, [key]: isDown }));
  };

  const nextStop = BUS_STOPS.find(s => s.id === activeRoute.stopIds[currentRouteStopIndex]);

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-1">
      {/* Simulation Screen */}
      <div className="flex-1 flex flex-col gap-4">
        {/* Driving Screen Canvas */}
        <div className="relative rounded-2xl overflow-hidden border-4 border-slate-700 shadow-2xl bg-slate-900">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full h-auto block max-w-full aspect-[3/2]"
          />
          
          {/* Mute Button */}
          <button
            onClick={() => {
              const muted = sfx.toggleMute();
              setIsMuted(muted);
            }}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-slate-950/80 hover:bg-slate-950 text-white border border-slate-700 transition"
            title={isMuted ? "Unmute sounds" : "Mute sounds"}
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-green-400" />}
          </button>

          {/* Quick HUD Overlay */}
          <div className="absolute top-4 left-4 p-3 rounded-xl bg-slate-950/85 border border-slate-800 text-white font-mono text-xs flex flex-col gap-1.5 shadow-md">
            <div className="flex items-center gap-2 font-bold text-sky-400 text-sm">
              <Compass className="w-4 h-4 animate-spin-slow" /> ROUTE: {activeRoute.name}
            </div>
            {nextStop ? (
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
                <span>Next Stop: <strong className="text-yellow-400">{nextStop.name}</strong></span>
              </div>
            ) : (
              <span className="text-emerald-400 font-bold flex items-center gap-1">🏆 Route Finished!</span>
            )}
            <div className="text-slate-400">
              Stops: {currentRouteStopIndex} / {activeRoute.stopIds.length} Visited
            </div>
          </div>

          {/* Completion Splash */}
          {routeCompleted && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 transition-all duration-300">
              <div className="w-20 h-20 rounded-full bg-amber-500 flex items-center justify-center text-5xl mb-4 shadow-lg animate-bounce">
                🏆
              </div>
              <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Route Successfully Completed!</h2>
              <p className="text-slate-300 max-w-md mb-6 font-sans">
                Excellent work! You navigated the streets, served your passengers with care, and completed the entire route schedule.
              </p>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-8 grid grid-cols-2 gap-4 text-left font-mono text-sm">
                <div>
                  <div className="text-slate-500">Route Bonus</div>
                  <div className="text-lg font-bold text-green-400">+${activeRoute.baseReward}</div>
                </div>
                <div>
                  <div className="text-slate-500">Passengers Handled</div>
                  <div className="text-lg font-bold text-sky-400">{boardedPassengers.length + 5} Passengers</div>
                </div>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={onExitDriving}
                  className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium transition shadow-md"
                >
                  Return to Office
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Virtual Controller Driving Pads for Accessibility */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
          {/* Steering controls */}
          <div className="flex items-center gap-2">
            <button
              onMouseDown={() => triggerVirtualKey('arrowleft', true)}
              onMouseUp={() => triggerVirtualKey('arrowleft', false)}
              onTouchStart={() => triggerVirtualKey('arrowleft', true)}
              onTouchEnd={() => triggerVirtualKey('arrowleft', false)}
              className="w-16 h-16 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-2xl font-bold hover:bg-slate-700 active:bg-sky-600 active:border-sky-500 text-slate-200 select-none cursor-pointer transition"
            >
              ◀
            </button>
            <div className="flex flex-col items-center">
              <span className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-1">STEER</span>
              <div className="w-12 h-12 rounded-full border-2 border-dashed border-slate-700 flex items-center justify-center text-slate-500 font-mono text-[10px]">
                {Math.round(angle * 57.3) % 360}°
              </div>
            </div>
            <button
              onMouseDown={() => triggerVirtualKey('arrowright', true)}
              onMouseUp={() => triggerVirtualKey('arrowright', false)}
              onTouchStart={() => triggerVirtualKey('arrowright', true)}
              onTouchEnd={() => triggerVirtualKey('arrowright', false)}
              className="w-16 h-16 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-2xl font-bold hover:bg-slate-700 active:bg-sky-600 active:border-sky-500 text-slate-200 select-none cursor-pointer transition"
            >
              ▶
            </button>
          </div>

          {/* Action doors controls */}
          <div className="flex gap-3">
            <button
              onClick={handleDoorToggle}
              className={`px-5 py-3.5 rounded-xl border font-bold text-sm select-none cursor-pointer transition-all flex items-center gap-2 shadow ${
                doorsOpen
                  ? 'bg-red-500/20 border-red-500 text-red-300'
                  : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/20'
              }`}
            >
              🚪 {doorsOpen ? "Close Doors" : "Open Doors"}
            </button>

            <button
              onMouseDown={() => {
                triggerVirtualKey(' ', true);
                triggerVirtualKey('e', true);
              }}
              onMouseUp={() => {
                triggerVirtualKey(' ', false);
                triggerVirtualKey('e', false);
              }}
              onTouchStart={() => {
                triggerVirtualKey(' ', true);
                triggerVirtualKey('e', true);
              }}
              onTouchEnd={() => {
                triggerVirtualKey(' ', false);
                triggerVirtualKey('e', false);
              }}
              className="px-5 py-3.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/40 text-amber-400 font-bold text-sm select-none cursor-pointer transition-all flex items-center gap-1.5 shadow"
            >
              <Fuel className="w-4 h-4" /> Service Bay
            </button>
          </div>

          {/* Speed / Fuel controls */}
          <div className="flex items-center gap-2">
            <button
              onMouseDown={() => triggerVirtualKey('arrowdown', true)}
              onMouseUp={() => triggerVirtualKey('arrowdown', false)}
              onTouchStart={() => triggerVirtualKey('arrowdown', true)}
              onTouchEnd={() => triggerVirtualKey('arrowdown', false)}
              className="w-16 h-16 rounded-xl bg-slate-800 border border-slate-700 flex flex-col items-center justify-center hover:bg-slate-700 active:bg-rose-900 active:border-rose-700 text-slate-200 select-none cursor-pointer transition"
            >
              <span className="text-sm font-bold">REVERSE</span>
              <span className="text-xs text-rose-400">S</span>
            </button>
            <button
              onMouseDown={() => triggerVirtualKey('arrowup', true)}
              onMouseUp={() => triggerVirtualKey('arrowup', false)}
              onTouchStart={() => triggerVirtualKey('arrowup', true)}
              onTouchEnd={() => triggerVirtualKey('arrowup', false)}
              className="w-20 h-20 rounded-xl bg-sky-600 border border-sky-500 flex flex-col items-center justify-center hover:bg-sky-500 active:bg-sky-700 text-white font-black select-none cursor-pointer transition shadow-md"
            >
              <span className="text-base uppercase tracking-wider">DRIVE</span>
              <span className="text-xs text-sky-200">W</span>
            </button>
          </div>
        </div>
      </div>

      {/* Side Status and Stats Dashboard */}
      <div className="w-full lg:w-80 flex flex-col gap-6">
        {/* Main Exit Header */}
        <button
          onClick={onExitDriving}
          className="w-full p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition flex items-center justify-center gap-2 text-sm border border-slate-700 shadow"
        >
          <ArrowLeft className="w-4 h-4" /> Quit Driving & Return
        </button>

        {/* Speedometer & Fuel Gauge */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col gap-4">
          <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-slate-400 border-b border-slate-800 pb-2 flex items-center gap-1.5">
            <Gauge className="w-4 h-4 text-sky-400" /> Bus Dash telemetry
          </h3>

          {/* Speedometer */}
          <div className="flex items-end justify-between">
            <span className="text-sm text-slate-400 font-sans">Speedometer</span>
            <div className="text-right">
              <span className="text-3xl font-black font-mono text-white tracking-tight">
                {Math.round(Math.abs(speed) * 15)}
              </span>
              <span className="text-xs text-slate-500 ml-1">MPH</span>
            </div>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden">
            <div
              className="bg-sky-500 h-full rounded-full transition-all duration-100"
              style={{ width: `${Math.min(100, (Math.abs(speed) / activeBus.speed) * 100)}%` }}
            />
          </div>

          {/* Fuel Meter */}
          <div className="mt-2">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400 flex items-center gap-1">
                <Fuel className="w-3.5 h-3.5 text-amber-400" /> Fuel / battery Charge
              </span>
              <span className={`font-mono font-bold ${fuel < 20 ? 'text-red-400 animate-pulse' : 'text-slate-200'}`}>
                {Math.round(fuel)}%
              </span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-3 p-0.5 border border-slate-800">
              <div
                className={`h-full rounded-full transition-all ${
                  fuel < 20 ? 'bg-red-500' : fuel < 50 ? 'bg-amber-500' : 'bg-green-500'
                }`}
                style={{ width: `${fuel}%` }}
              />
            </div>
          </div>

          {/* Condition / Hull Integrity */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Body integrity
              </span>
              <span className={`font-mono font-bold ${condition < 30 ? 'text-red-400 animate-pulse' : 'text-slate-200'}`}>
                {Math.round(condition)}%
              </span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-3 p-0.5 border border-slate-800">
              <div
                className={`h-full rounded-full transition-all ${
                  condition < 30 ? 'bg-red-500 animate-pulse' : condition < 70 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${condition}%` }}
              />
            </div>
          </div>
        </div>

        {/* On Board Passengers List */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex-1 flex flex-col min-h-[250px]">
          <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-slate-400 border-b border-slate-800 pb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-400" /> Riders onboard
            </span>
            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-sky-400 font-mono">
              {boardedPassengers.length} / {activeBus.capacity}
            </span>
          </h3>

          <div className="mt-3 flex-1 overflow-y-auto max-h-[280px] space-y-2 pr-1">
            {boardedPassengers.length === 0 ? (
              <div className="h-32 flex flex-col items-center justify-center text-center text-slate-500 text-xs">
                <span>🚍 Bus Empty</span>
                <span className="text-[10px] text-slate-600 mt-1">Open doors near bus stops highlighted in green to pick up riders!</span>
              </div>
            ) : (
              boardedPassengers.map(p => {
                const targetStop = BUS_STOPS.find(s => s.id === p.targetStopId);
                return (
                  <div key={p.id} className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-slate-200">{p.name}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Bound for: <span className="text-sky-400 font-medium">{targetStop?.name || "Terminal"}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400">Satisfaction</div>
                      <div className={`font-mono font-bold ${
                        p.satisfaction < 50 ? 'text-red-400' : p.satisfaction < 80 ? 'text-amber-400' : 'text-green-400'
                      }`}>
                        {Math.round(p.satisfaction)}%
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Driver controls tip card */}
        <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 text-xs text-slate-500 font-mono flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1">
            <span className="text-slate-300 font-bold font-sans">Driving Tips:</span>
            <p>1. Follow the green indicators on your minimap to find the next scheduled route stop.</p>
            <p className="mt-1">2. Keep speed under 5 MPH and stay inside the docking bay to trigger passenger boarding.</p>
            <p className="mt-1">3. Driving off-road slows you down and annoys passengers.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

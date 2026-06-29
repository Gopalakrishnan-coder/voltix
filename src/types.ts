export type BusType = 'standard' | 'double_decker' | 'electric' | 'articulated';

export interface Bus {
  id: string;
  name: string;
  type: BusType;
  capacity: number;
  currentPassengers: number;
  speed: number; // Max speed multiplier
  handling: number; // Steering speed
  fuel: number; // Current fuel % (0 - 100)
  maxFuel: number; // Max fuel capacity
  efficiency: number; // Rate of fuel consumption (lower is better)
  price: number;
  color: string;
  unlocked: boolean;
  condition: number; // Bus condition % (0 - 100)
  repairCost: number;
}

export interface BusStop {
  id: string;
  name: string;
  x: number; // X coordinate on canvas (e.g. 0 to 1200)
  y: number; // Y coordinate on canvas (e.g. 0 to 800)
  color: string;
  iconType: 'station' | 'park' | 'shop' | 'subway' | 'beach';
}

export interface Passenger {
  id: string;
  name: string;
  sourceStopId: string;
  targetStopId: string;
  satisfaction: number; // 0 to 100
  farePaid: number;
  state: 'waiting' | 'riding' | 'completed';
  x?: number; // relative pos at stop
  y?: number;
}

export interface Driver {
  id: string;
  name: string;
  skillLevel: number; // 1 to 5
  salary: number; // per completed run
  assignedBusId: string | null;
  status: 'idle' | 'driving';
  avatar: string;
}

export interface BusRoute {
  id: string;
  name: string;
  description: string;
  stopIds: string[];
  baseReward: number;
  unlocked: boolean;
  unlockCost: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface GameStats {
  totalPassengersDelivered: number;
  totalEarnings: number;
  totalFines: number;
  totalFuelSpent: number;
  totalDistanceDriven: number;
}

export type GameTab = 'office' | 'garage' | 'drive' | 'drivers' | 'routes' | 'stats';

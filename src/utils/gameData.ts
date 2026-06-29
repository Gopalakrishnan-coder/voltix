import { Bus, BusStop, BusRoute, Driver } from '../types';

export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 800;

export const DEFAULT_BUSES: Bus[] = [
  {
    id: 'bus_standard',
    name: 'City Cruiser Standard',
    type: 'standard',
    capacity: 35,
    currentPassengers: 0,
    speed: 3.5, // movement speed scale
    handling: 0.05, // turning angle speed
    fuel: 100,
    maxFuel: 100,
    efficiency: 0.12, // fuel consumed per tick
    price: 0,
    color: '#EAB308', // Tailwind Yellow 500
    unlocked: true,
    condition: 100,
    repairCost: 50,
  },
  {
    id: 'bus_electric',
    name: 'VoltStream Eco-Electric',
    type: 'electric',
    capacity: 28,
    currentPassengers: 0,
    speed: 3.8,
    handling: 0.06,
    fuel: 100,
    maxFuel: 100,
    efficiency: 0.08, // super efficient battery
    price: 12000,
    color: '#22C55E', // Tailwind Green 500
    unlocked: false,
    condition: 100,
    repairCost: 80,
  },
  {
    id: 'bus_articulated',
    name: 'MetroFlex Articulated',
    type: 'articulated',
    capacity: 65,
    currentPassengers: 0,
    speed: 3.0,
    handling: 0.035, // heavier turning
    fuel: 100,
    maxFuel: 150,
    efficiency: 0.18, // higher consumption
    price: 28000,
    color: '#EF4444', // Tailwind Red 500
    unlocked: false,
    condition: 100,
    repairCost: 150,
  },
  {
    id: 'bus_double_decker',
    name: 'SkyLine Double Decker',
    type: 'double_decker',
    capacity: 80,
    currentPassengers: 0,
    speed: 3.2,
    handling: 0.04,
    fuel: 100,
    maxFuel: 180,
    efficiency: 0.22,
    price: 45000,
    color: '#3B82F6', // Tailwind Blue 500
    unlocked: false,
    condition: 100,
    repairCost: 200,
  }
];

export const BUS_STOPS: BusStop[] = [
  {
    id: 'stop_sunset_beach',
    name: 'Sunset Beach',
    x: 150,
    y: 100,
    color: '#F59E0B',
    iconType: 'beach',
  },
  {
    id: 'stop_central_station',
    name: 'Central Station',
    x: 600,
    y: 100,
    color: '#3B82F6',
    iconType: 'station',
  },
  {
    id: 'stop_grand_park',
    name: 'Grand Park',
    x: 150,
    y: 400,
    color: '#10B981',
    iconType: 'park',
  },
  {
    id: 'stop_shopping_mall',
    name: 'Shopping Mall',
    x: 1050,
    y: 400,
    color: '#EC4899',
    iconType: 'shop',
  },
  {
    id: 'stop_subway_link',
    name: 'Subway Link Terminal',
    x: 600,
    y: 700,
    color: '#8B5CF6',
    iconType: 'subway',
  },
  {
    id: 'stop_business_district',
    name: 'Business District',
    x: 1050,
    y: 700,
    color: '#6B7280',
    iconType: 'station',
  }
];

export const CITY_ROADS = [
  // Horizontal Roads
  { x: 0, y: 100, width: CANVAS_WIDTH, height: 60 },
  { x: 0, y: 400, width: CANVAS_WIDTH, height: 60 },
  { x: 0, y: 700, width: CANVAS_WIDTH, height: 60 },
  
  // Vertical Roads
  { x: 150 - 30, y: 0, width: 60, height: CANVAS_HEIGHT },
  { x: 600 - 30, y: 0, width: 60, height: CANVAS_HEIGHT },
  { x: 1050 - 30, y: 0, width: 60, height: CANVAS_HEIGHT },
];

export const MAP_BUILDINGS = [
  // Top Left block: between X (150 to 600) and Y (100 to 400)
  { x: 230, y: 180, width: 100, height: 140, type: 'residential', color: '#CBD5E1', floors: 4, name: 'Eco Condos' },
  { x: 360, y: 180, width: 180, height: 160, type: 'park', color: '#A7F3D0', trees: 6, name: 'North Lake Garden' },
  
  // Top Right block: between X (600 to 1050) and Y (100 to 400)
  { x: 680, y: 180, width: 140, height: 150, type: 'skyscrapers', color: '#94A3B8', floors: 8, name: 'Tech Spire' },
  { x: 860, y: 180, width: 130, height: 150, type: 'commercial', color: '#FBCFE8', floors: 3, name: 'Fashion Plaza' },
  
  // Bottom Left block: between X (150 to 600) and Y (400 to 700)
  { x: 230, y: 490, width: 140, height: 150, type: 'residential', color: '#E2E8F0', floors: 3, name: 'Oak Apartments' },
  { x: 410, y: 490, width: 130, height: 140, type: 'industrial', color: '#F1F5F9', floors: 2, name: 'Bio-Tech Lab' },
  
  // Bottom Right block: between X (600 to 1050) and Y (400 to 700)
  { x: 680, y: 490, width: 150, height: 160, type: 'skyscrapers', color: '#64748B', floors: 10, name: 'Nexus Bank HQ' },
  { x: 870, y: 490, width: 120, height: 140, type: 'commercial', color: '#D8B4FE', floors: 4, name: 'Cineplex Plaza' },
];

export const DEFAULT_ROUTES: BusRoute[] = [
  {
    id: 'route_downtown_loop',
    name: 'Downtown Beach Loop',
    description: 'A relaxed route connecting Sunset Beach, Central Station, and Grand Park.',
    stopIds: ['stop_sunset_beach', 'stop_central_station', 'stop_grand_park'],
    baseReward: 150,
    unlocked: true,
    unlockCost: 0,
    difficulty: 'Easy',
  },
  {
    id: 'route_metro_express',
    name: 'Metro Cross-City Express',
    description: 'A medium-length route connecting Grand Park, the Shopping Mall, and Subway Link.',
    stopIds: ['stop_grand_park', 'stop_shopping_mall', 'stop_subway_link'],
    baseReward: 350,
    unlocked: false,
    unlockCost: 1500,
    difficulty: 'Medium',
  },
  {
    id: 'route_grand_tour',
    name: 'Grand Metropolis Tour',
    description: 'A premium route touching all corners of the city, requiring excellent steering skills.',
    stopIds: ['stop_sunset_beach', 'stop_central_station', 'stop_shopping_mall', 'stop_business_district', 'stop_subway_link', 'stop_grand_park'],
    baseReward: 800,
    unlocked: false,
    unlockCost: 4000,
    difficulty: 'Hard',
  }
];

export const CANDIDATE_DRIVERS: Driver[] = [
  {
    id: 'driver_rookie_ryan',
    name: 'Ryan Swift',
    skillLevel: 1,
    salary: 60,
    assignedBusId: null,
    status: 'idle',
    avatar: '👨‍✈️',
  },
  {
    id: 'driver_steady_sarah',
    name: 'Sarah Jenkins',
    skillLevel: 3,
    salary: 120,
    assignedBusId: null,
    status: 'idle',
    avatar: '👩‍✈️',
  },
  {
    id: 'driver_careful_clara',
    name: 'Clara Oswald',
    skillLevel: 5,
    salary: 220,
    assignedBusId: null,
    status: 'idle',
    avatar: '👩‍✈️',
  },
  {
    id: 'driver_speedy_sam',
    name: 'Sam Cooper',
    skillLevel: 4,
    salary: 180,
    assignedBusId: null,
    status: 'idle',
    avatar: '👨‍✈️',
  }
];

export const RANDOM_NAMES = [
  'Emma Watson', 'James Miller', 'Sophia Taylor', 'Lucas Brown',
  'Mia Garcia', 'Alexander Jones', 'Charlotte Wilson', 'Ethan Davis',
  'Isabella Martinez', 'Benjamin Anderson', 'Amelia Thomas', 'Mason Taylor'
];

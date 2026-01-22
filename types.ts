
export enum GameView {
  MENU = 'MENU',
  GARAGE = 'GARAGE',
  RACING = 'RACING',
  RESULTS = 'RESULTS'
}

export enum TrackType {
  CITY = 'CITY',
  DESERT = 'DESERT',
  FOREST = 'FOREST',
  NIGHT = 'NIGHT'
}

export interface UpgradeStats {
  engine: number;
  tires: number;
  aero: number;
  brakes: number;
  boost: number;
  suspension: number;
  handling: number;
}

export interface Car {
  id: string;
  name: string;
  color: string;
  stats: UpgradeStats;
  price: number;
}

export interface Track {
  id: string;
  name: string;
  type: TrackType;
  length: number;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Extreme';
  description: string;
  colors: {
    road: string;
    grass: string;
    rumble: string;
    sky: string;
  };
}

export interface RaceState {
  distance: number;
  speed: number;
  maxSpeed: number;
  acceleration: number;
  grip: number;
  position: number;
  lap: number;
  time: number;
  isFinished: boolean;
  isTurboActive: boolean;
  turboCharge: number;
  steeringAngle: number;
  shake: number;
  rpm: number;
  gear: number;
  damage: number; // New: Damage percentage (0-100)
}

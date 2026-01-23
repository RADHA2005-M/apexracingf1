
import { TrackType, Track, Car } from './types';

export const TRACKS: Track[] = [
  {
    id: 'monaco-city',
    name: 'Neo City Circuit',
    type: TrackType.CITY,
    length: 12000,
    difficulty: 'Hard',
    description: 'A tight, technical street circuit through the heart of Neo City with glowing skyscrapers.',
    colors: {
      road: '#212121',
      grass: '#111111',
      rumble: '#FF0000',
      sky: '#0A0A1A'
    }
  },
  {
    id: 'dune-runner',
    name: 'Sahara Sprint',
    type: TrackType.DESERT,
    length: 15000,
    difficulty: 'Easy',
    description: 'Blistering straights across the shifting dunes under a scorching sun.',
    colors: {
      road: '#3E352A',
      grass: '#D2B48C',
      rumble: '#FFFFFF',
      sky: '#FFD700'
    }
  },
  {
    id: 'deep-forest',
    name: 'Emerald Highlands',
    type: TrackType.FOREST,
    length: 10000,
    difficulty: 'Medium',
    description: 'Ancient forest roads with sharp elevation changes and tight hairpins.',
    colors: {
      road: '#2A2A2A',
      grass: '#1B3022',
      rumble: '#EEDC00',
      sky: '#4682B4'
    }
  },
  {
    id: 'coastal-drive',
    name: 'Azure Coast',
    type: TrackType.CITY,
    length: 14000,
    difficulty: 'Medium',
    description: 'Breathtaking ocean views and sweeping curves along the cliffside.',
    colors: {
      road: '#2D2D2D',
      grass: '#006994',
      rumble: '#FFFFFF',
      sky: '#87CEEB'
    }
  },
  {
    id: 'midnight-drift',
    name: 'Tokyo Midnight',
    type: TrackType.NIGHT,
    length: 18000,
    difficulty: 'Extreme',
    description: 'High-speed urban racing under the electric glow of neon districts.',
    colors: {
      road: '#111111',
      grass: '#050505',
      rumble: '#00FFFF',
      sky: '#020202'
    }
  }
];

export const CARS: Car[] = [
  {
    id: 'apex-one',
    name: 'Apex Alpha',
    color: '#E10600',
    price: 0,
    stats: { engine: 2, tires: 3, aero: 2, brakes: 3, boost: 2, suspension: 3, handling: 3 }
  },
  {
    id: 'silver-arrow',
    name: 'Silver Arrow II',
    color: '#00D2BE',
    price: 15000,
    stats: { engine: 4, tires: 2, aero: 4, brakes: 3, boost: 1, suspension: 2, handling: 4 }
  },
  {
    id: 'bull-racer',
    name: 'Taurus Red',
    color: '#0600EF',
    price: 30000,
    stats: { engine: 3, tires: 5, aero: 5, brakes: 2, boost: 4, suspension: 4, handling: 2 }
  },
  {
    id: 'phantom-black',
    name: 'Noir Stealth',
    color: '#1A1A1A',
    price: 50000,
    stats: { engine: 5, tires: 4, aero: 3, brakes: 5, boost: 5, suspension: 5, handling: 5 }
  }
];

export const AI_DRIVERS = [
  { name: 'V. Hamilton', color: '#632DE9' },
  { name: 'M. Verstappen', color: '#102A83' },
  { name: 'C. Leclerc', color: '#DC0000' },
  { name: 'L. Norris', color: '#FF8700' },
  { name: 'G. Russell', color: '#00D2BE' },
  { name: 'F. Alonso', color: '#0090FF' },
  { name: 'O. Piastri', color: '#FFB800' },
  { name: 'K. Magnussen', color: '#FFFFFF' },
  { name: 'N. Hulkenberg', color: '#FF0000' },
  { name: 'A. Albon', color: '#005AFF' },
  { name: 'P. Gasly', color: '#FF66B2' },
  { name: 'E. Ocon', color: '#002D54' },
  { name: 'Y. Tsunoda', color: '#000080' },
  { name: 'L. Stroll', color: '#00352F' },
  { name: 'V. Bottas', color: '#900000' },
  { name: 'G. Zhou', color: '#005F5F' },
  { name: 'S. Perez', color: '#00194F' },
  { name: 'D. Ricciardo', color: '#FCE300' },
  { name: 'L. Lawson', color: '#000000' },
  { name: 'O. Bearman', color: '#E10600' }
];

export const GAME_CONSTANTS = {
  FPS: 60,
  STEP: 1 / 60,
  WIDTH: 1024,
  HEIGHT: 768,
  ROAD_WIDTH: 2000,
  SEGMENT_LENGTH: 200,
  RUMBLE_LENGTH: 3,
  LANES: 3,
  FIELD_OF_VIEW: 100,
  CAMERA_HEIGHT: 1000,
  CAMERA_DEPTH: 1 / Math.tan((100 / 2) * Math.PI / 180),
  DRAW_DISTANCE: 300,
  MAX_SPEED: 12000,
  ACCEL: 4000,
  BRAKING: -8000,
  DECEL: -2000,
  OFF_ROAD_DECEL: -6000,
  CENTRIFUGAL: 0.3,
  SKY_SPEED: 0.001,
  HILL_SPEED: 0.002,
  TREE_SPEED: 0.003
};

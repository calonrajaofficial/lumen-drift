// Lumen Drift — tuning and the catalog of places.
// Every number the game balances on lives here, so the loop can be tuned
// without touching the physics, the renderer or the mission logic.
export const WORLD_WIDTH = 4400;
export const WORLD_HEIGHT = 3200;
export const SHIP_RADIUS = 14;
export const SHIP_THRUST = 260;
export const SHIP_DRAG = 0.35;
export const SHIP_MAX_SPEED = 340;
export const FUEL_MAX = 100;
export const FUEL_BURN_PER_SECOND = 7;
export const FUEL_IDLE_DRAIN = 0.35;
export const HULL_MAX = 100;
export const ASTEROID_HIT_DAMAGE = 9;
export const FLARE_HIT_DAMAGE = 14;
export const SCAN_RANGE = 420;
export const SCAN_COOLDOWN_SECONDS = 1.2;
export const HARVEST_RANGE = 96;
export const DOCK_RANGE = 130;
export const BEACON_COUNT = 7;
export const MISSION_DAYS_LIMIT = 12;
export const DAY_LENGTH_SECONDS = 45;

// Credits the station pays per unit of each resource.
export const PRICE_CRYSTAL = 12;
export const PRICE_ICE = 4;
export const PRICE_RELIC = 60;
// What a full tank of fuel costs at the station, in credits.
export const FUEL_PRICE_PER_UNIT = 2;

// Upgrades sold at the relay station. Each may be bought once per rank.
export const UPGRADES = [
  { id: 'tanks', name: 'Auxiliary Tanks', cost: 90, blurb: '+40 max fuel' },
  { id: 'plating', name: 'Hull Plating', cost: 120, blurb: '+40 max hull' },
  { id: 'thrusters', name: 'Ion Thrusters', cost: 150, blurb: 'Thrust +35%, fuel burn -25%' },
  { id: 'scanner', name: 'Long-Range Scanner', cost: 110, blurb: 'Scan range +60%' },
];

// The nine charted worlds of the Lumen Reach. Names, colours and stories
// are original to this game; no world is borrowed from another game.
export const PLANETS = [
  { name: 'Virelle', kind: 'Verdant world', color: '#4ecb71', radius: 74, resource: 'crystal', yield: 6, discovery: 'Terraced gardens grow in perfect spirals — someone tended this world.' },
  { name: 'Keth Minor', kind: 'Ash moon', color: '#9a938a', radius: 44, resource: 'ice', yield: 8, discovery: 'Glass dunes sing when the wind crosses them. The survey team recorded the tune.' },
  { name: 'Ondine', kind: 'Ocean world', color: '#3fa7e0', radius: 66, resource: 'ice', yield: 9, discovery: 'A warm current runs the wrong way around the planet. Something below is heating it.' },
  { name: 'Thessaly', kind: 'Crystal desert', color: '#e0a83f', radius: 58, resource: 'crystal', yield: 7, discovery: 'The dunes are one single crystal, fractured into a million facets.' },
  { name: 'Morrow', kind: 'Dead station world', color: '#b06a8a', radius: 50, resource: 'relic', yield: 2, discovery: 'An abandoned relay still blinks its call sign. No one answers, but it keeps asking.' },
  { name: 'Pell', kind: 'Ringed giant', color: '#d8c27a', radius: 92, resource: 'ice', yield: 10, discovery: 'Its rings are not rock at all — they are frozen light, bent into orbit.' },
  { name: 'Sable', kind: 'Volcanic world', color: '#e05a3f', radius: 54, resource: 'crystal', yield: 8, discovery: 'Lava writes new coastline every night. The map is already out of date.' },
  { name: 'Ilyra', kind: 'Cloud world', color: '#c9b8f0', radius: 62, resource: 'relic', yield: 2, discovery: 'Cloud cities drift here, empty, their lights still on for crews that never came home.' },
  { name: 'Nadir', kind: 'Dark world', color: '#5a6a8a', radius: 48, resource: 'crystal', yield: 6, discovery: 'The far side never sees its sun. Something down there glows back at the stars.' },
];

export const STATION_NAME = 'Relay Halcyon';
export const SHIP_NAME = 'SS Lumen Drift';

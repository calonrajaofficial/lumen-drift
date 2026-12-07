// Lumen Drift — the ship: Newtonian thrust and drift, fuel, hull and cargo.
// The ship never stops dead: cut the engines and it keeps its velocity,
// which is the whole feel of flying it.
import {
  FUEL_BURN_PER_SECOND, FUEL_IDLE_DRAIN, FUEL_MAX, HULL_MAX,
  SHIP_DRAG, SHIP_MAX_SPEED, SHIP_RADIUS, SHIP_THRUST,
} from './config.js';

export function createShip(startX, startY) {
  const ship = {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: SHIP_RADIUS,
    fuel: FUEL_MAX,
    fuelMax: FUEL_MAX,
    hull: HULL_MAX,
    hullMax: HULL_MAX,
    thrust: SHIP_THRUST,
    cargo: { crystal: 0, ice: 0, relic: 0 },
    credits: 40,
    upgrades: new Set(),
    thrusting: false,
    dead: false,
  };

  function applyThrust(directionX, directionY, seconds, efficient) {
    if (ship.dead || ship.fuel <= 0) {
      ship.thrusting = false;
      return;
    }
    const length = Math.hypot(directionX, directionY);
    if (length < 0.01) {
      ship.thrusting = false;
      return;
    }
    const burn = FUEL_BURN_PER_SECOND * (efficient ? 0.75 : 1);
    ship.fuel = Math.max(0, ship.fuel - burn * seconds);
    ship.vx += (directionX / length) * ship.thrust * seconds;
    ship.vy += (directionY / length) * ship.thrust * seconds;
    ship.angle = Math.atan2(directionY, directionX);
    ship.thrusting = true;
  }

  function step(seconds) {
    ship.fuel = Math.max(0, ship.fuel - FUEL_IDLE_DRAIN * seconds);
    const drag = Math.exp(-SHIP_DRAG * seconds);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP_MAX_SPEED) {
      ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
      ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
    }
    ship.x += ship.vx * seconds;
    ship.y += ship.vy * seconds;
    if (ship.hull <= 0 || ship.fuel <= 0) ship.dead = true;
  }

  function damage(amount) {
    if (ship.dead) return;
    ship.hull = Math.max(0, ship.hull - amount);
    if (ship.hull <= 0) ship.dead = true;
  }

  function repair(amount) {
    ship.hull = Math.min(ship.hullMax, ship.hull + amount);
    if (ship.hull > 0) ship.dead = false;
  }

  function refuel(amount) {
    ship.fuel = Math.min(ship.fuelMax, ship.fuel + amount);
    if (ship.fuel > 0 && ship.hull > 0) ship.dead = false;
  }

  function cargoTotal() {
    return ship.cargo.crystal + ship.cargo.ice + ship.cargo.relic;
  }

  return { ship, applyThrust, step, damage, repair, refuel, cargoTotal };
}

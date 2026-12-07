// Lumen Drift — the galaxy: one star map, built once from a seed.
// Planets keep fixed orbits around the map's heart, beacons hide near
// them, asteroids drift in two belts, and flare storms wander the dark.
import {
  BEACON_COUNT, PLANETS, STATION_NAME, WORLD_HEIGHT, WORLD_WIDTH,
} from './config.js';

export function createGalaxy(random) {
  const centerX = WORLD_WIDTH / 2;
  const centerY = WORLD_HEIGHT / 2;
  const star = { x: centerX, y: centerY, radius: 130 };

  const planets = PLANETS.map((catalog, index) => {
    const angle = (index / PLANETS.length) * Math.PI * 2 + random.range(-0.22, 0.22);
    const orbit = 340 + index * 165 + random.range(-40, 40);
    const x = centerX + Math.cos(angle) * orbit;
    const y = centerY + Math.sin(angle) * orbit * 0.72;
    return {
      ...catalog,
      x, y,
      angle,
      orbit,
      orbitSpeed: random.range(0.008, 0.02) * (index % 2 === 0 ? 1 : -1),
      harvested: 0,
      visited: false,
      discovered: false,
      seed: random.int(1, 9999),
    };
  });

  const station = {
    name: STATION_NAME,
    x: centerX + 620,
    y: centerY - 540,
    radius: 46,
  };

  const beacons = [];
  for (let i = 0; i < BEACON_COUNT; i++) {
    const anchor = planets[(i * 2 + 1) % planets.length];
    const a = random.range(0, Math.PI * 2);
    const d = anchor.radius + random.range(150, 260);
    beacons.push({
      id: i + 1,
      x: anchor.x + Math.cos(a) * d,
      y: anchor.y + Math.sin(a) * d,
      found: false,
      pulse: random.range(0, Math.PI * 2),
    });
  }

  const asteroids = [];
  for (let i = 0; i < 90; i++) {
    const belt = i % 2 === 0 ? 0 : 1;
    const a = random.range(0, Math.PI * 2);
    const r = belt === 0 ? random.range(700, 900) : random.range(1250, 1450);
    asteroids.push({
      x: centerX + Math.cos(a) * r,
      y: centerY + Math.sin(a) * r * 0.72,
      radius: random.range(10, 26),
      angle: a,
      orbit: r,
      speed: random.range(0.01, 0.035),
      spin: random.range(-1.2, 1.2),
      rotation: random.range(0, Math.PI * 2),
      seed: random.int(1, 9999),
    });
  }

  const storms = [];
  for (let i = 0; i < 3; i++) {
    storms.push({
      x: random.range(500, WORLD_WIDTH - 500),
      y: random.range(400, WORLD_HEIGHT - 400),
      radius: random.range(150, 210),
      vx: random.range(-14, 14),
      vy: random.range(-10, 10),
      phase: random.range(0, Math.PI * 2),
    });
  }

  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: random.range(0, WORLD_WIDTH),
      y: random.range(0, WORLD_HEIGHT),
      size: random.range(0.6, 2.2),
      twinkle: random.range(0, Math.PI * 2),
    });
  }

  function step(seconds) {
    for (const planet of planets) {
      planet.angle += planet.orbitSpeed * seconds;
      planet.x = centerX + Math.cos(planet.angle) * (planet.orbit ?? 0);
      planet.y = centerY + Math.sin(planet.angle) * (planet.orbit ?? 0) * 0.72;
    }
    for (const rock of asteroids) {
      rock.angle += rock.speed * seconds;
      rock.x = centerX + Math.cos(rock.angle) * rock.orbit;
      rock.y = centerY + Math.sin(rock.angle) * rock.orbit * 0.72;
      rock.rotation += rock.spin * seconds;
    }
    for (const storm of storms) {
      storm.x += storm.vx * seconds;
      storm.y += storm.vy * seconds;
      storm.phase += seconds;
      if (storm.x < 200 || storm.x > WORLD_WIDTH - 200) storm.vx *= -1;
      if (storm.y < 200 || storm.y > WORLD_HEIGHT - 200) storm.vy *= -1;
    }
  }

  return { star, planets, station, beacons, asteroids, storms, stars, step };
}

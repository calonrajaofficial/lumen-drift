// Lumen Drift — boot and the one loop: input every frame, the galaxy and
// the ship advance in fixed 1/60 s steps, and the renderer paints the
// Reach. The mission moves between title, flight, station, paused, won
// and lost. ?seed=N fixes the map; ?shot=start|play|end stages that scene
// for a screenshot and sets window.__shotReady when it is painted.
import {
  ASTEROID_HIT_DAMAGE, BEACON_COUNT, DAY_LENGTH_SECONDS, DOCK_RANGE,
  FLARE_HIT_DAMAGE, FUEL_PRICE_PER_UNIT, HARVEST_RANGE, MISSION_DAYS_LIMIT,
  PRICE_CRYSTAL, PRICE_ICE, PRICE_RELIC, SCAN_COOLDOWN_SECONDS, SCAN_RANGE,
  UPGRADES, WORLD_HEIGHT, WORLD_WIDTH,
} from './config.js';
import { createRandom } from './random.js';
import { createGalaxy } from './galaxy.js';
import { createShip } from './ship.js';
import { ACTION_CONFIRM, ACTION_INTERACT, ACTION_MUTE, ACTION_PAUSE, ACTION_SCAN, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createJournal } from './journal.js';
import { createRenderer } from './render.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const BEST_KEY = 'lumen-drift-best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const hud = document.getElementById('hud');
const titleScreen = document.getElementById('title-screen');
const pauseScreen = document.getElementById('pause-screen');
const stationScreen = document.getElementById('station-screen');
const endScreen = document.getElementById('end-screen');

const random = createRandom(seed);
const galaxy = createGalaxy(random);
const shipApi = createShip(galaxy.station.x, galaxy.station.y + 170);
const ship = shipApi.ship;
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
const journal = createJournal();

let screen = 'title';
let missionTime = 0;
let totalEarned = 0;
let discoveries = 0;
let beaconsFound = 0;
let scanCooldown = 0;
let scanPulse = null;
let hitCooldown = 0;
let best = readBest();
let camera = { x: ship.x, y: ship.y, zoom: 0.85 };
let autopilot = null;
let won = false;
let endReason = '';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private windows refuse storage; the best score then lasts one visit.
  }
}

function announce(message) {
  status.textContent = message;
}

function currentScore() {
  return totalEarned + discoveries * 500 + beaconsFound * 400;
}

function currentDay() {
  return Math.min(MISSION_DAYS_LIMIT, Math.floor(missionTime / DAY_LENGTH_SECONDS) + 1);
}

function log(text, kind) {
  journal.add(text, kind);
  renderLog();
}

function $(id) {
  return document.getElementById(id);
}

function renderLog() {
  const list = $('log-list');
  list.innerHTML = '';
  for (const entry of journal.recent(6)) {
    const item = document.createElement('li');
    item.className = entry.kind;
    item.textContent = entry.text;
    list.appendChild(item);
  }
}

function renderHud() {
  $('stat-day').textContent = `Day ${currentDay()} / ${MISSION_DAYS_LIMIT}`;
  $('stat-score').textContent = `Score ${currentScore()}`;
  $('stat-beacons').textContent = `Beacons ${beaconsFound}/${BEACON_COUNT}`;
  const fuelBar = $('fuel-bar');
  fuelBar.style.width = `${(ship.fuel / ship.fuelMax) * 100}%`;
  fuelBar.classList.toggle('low', ship.fuel < ship.fuelMax * 0.25);
  $('fuel-text').textContent = Math.ceil(ship.fuel);
  const hullBar = $('hull-bar');
  hullBar.style.width = `${(ship.hull / ship.hullMax) * 100}%`;
  hullBar.classList.toggle('low', ship.hull < ship.hullMax * 0.3);
  $('hull-text').textContent = Math.ceil(ship.hull);
  $('cargo-crystal').textContent = ship.cargo.crystal;
  $('cargo-ice').textContent = ship.cargo.ice;
  $('cargo-relic').textContent = ship.cargo.relic;
  $('cargo-credits').textContent = ship.credits;
  $('btn-scan').disabled = scanCooldown > 0;
}

function showOnly(visible) {
  hud.classList.toggle('hidden', visible !== 'play');
  titleScreen.classList.toggle('hidden', visible !== 'title');
  pauseScreen.classList.toggle('hidden', visible !== 'pause');
  stationScreen.classList.toggle('hidden', visible !== 'station');
  endScreen.classList.toggle('hidden', visible !== 'end');
}

function distanceTo(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function nearestPlanet(maxDistance) {
  let nearest = null;
  let nearestDistance = maxDistance;
  for (const planet of galaxy.planets) {
    const d = distanceTo(ship, planet) - planet.radius;
    if (d < nearestDistance) {
      nearest = planet;
      nearestDistance = d;
    }
  }
  return nearest;
}

function doScan() {
  if (scanCooldown > 0 || screen !== 'play') return;
  scanCooldown = SCAN_COOLDOWN_SECONDS;
  const range = SCAN_RANGE * (ship.upgrades.has('scanner') ? 1.6 : 1);
  scanPulse = { x: ship.x, y: ship.y, at: performance.now() / 1000 };
  audio.ping();
  const planet = nearestPlanet(range);
  const beacon = galaxy.beacons.find((b) => !b.found && distanceTo(ship, b) < range);
  if (beacon) {
    beacon.found = true;
    beaconsFound += 1;
    discoveries += 1;
    audio.discovery();
    log(`Beacon ${beacon.id} charted — ${beaconsFound} of ${BEACON_COUNT}. Its signal joins the map.`, 'discovery');
    if (beaconsFound === BEACON_COUNT) {
      log('All beacons charted! Return to Relay Halcyon to bring the map home.', 'discovery');
      announce('All beacons charted. Return to the station.');
    }
    return;
  }
  if (planet) {
    if (!planet.discovered) {
      planet.discovered = true;
      discoveries += 1;
      audio.discovery();
      log(`${planet.name} — ${planet.kind}. ${planet.discovery}`, 'discovery');
    } else {
      $('scan-readout').textContent = `${planet.name}: ${planet.kind}. Holds ${planet.resource} — harvest with E when close.`;
      log(`${planet.name} scanned again. Its ${planet.resource} beds are mapped.`, 'info');
    }
    return;
  }
  $('scan-readout').textContent = 'Scan answers only starlight. Fly closer to a world or a beacon.';
  log('Scan swept empty space. Nothing but starlight out here.', 'info');
}

function doInteract() {
  if (screen !== 'play') return;
  if (distanceTo(ship, galaxy.station) < DOCK_RANGE) {
    openStation();
    return;
  }
  const planet = nearestPlanet(HARVEST_RANGE);
  if (!planet) {
    $('scan-readout').textContent = 'Nothing in reach. Fly closer to a planet to harvest, or to the station to dock.';
    return;
  }
  const diminishing = Math.max(1, planet.yield - planet.harvested);
  planet.harvested += 1;
  planet.visited = true;
  ship.cargo[planet.resource] += diminishing;
  audio.pickup();
  log(`Harvested ${diminishing} ${planet.resource} from ${planet.name}. Cargo holds ${ship.cargo[planet.resource]}.`, 'info');
  $('scan-readout').textContent = `${planet.name} gave ${diminishing} ${planet.resource}. Its beds thin with each pass.`;
}

function openStation() {
  screen = 'station';
  audio.dock();
  showOnly('station');
  const actions = $('station-actions');
  actions.innerHTML = '';
  const cargoValue = ship.cargo.crystal * PRICE_CRYSTAL + ship.cargo.ice * PRICE_ICE + ship.cargo.relic * PRICE_RELIC;
  const sell = document.createElement('button');
  sell.type = 'button';
  sell.innerHTML = `Sell all cargo <span>+${cargoValue} credits</span>`;
  sell.disabled = cargoValue === 0;
  sell.addEventListener('click', () => {
    ship.credits += cargoValue;
    totalEarned += cargoValue;
    ship.cargo.crystal = 0;
    ship.cargo.ice = 0;
    ship.cargo.relic = 0;
    audio.pickup();
    log(`Sold the cargo for ${cargoValue} credits.`, 'info');
    openStation();
    renderHud();
  });
  actions.appendChild(sell);
  const fuelMissing = Math.ceil(ship.fuelMax - ship.fuel);
  const fuelCost = fuelMissing * FUEL_PRICE_PER_UNIT;
  const fuelButton = document.createElement('button');
  fuelButton.type = 'button';
  fuelButton.innerHTML = `Refuel (${fuelMissing} units) <span>${fuelCost} credits</span>`;
  fuelButton.disabled = fuelMissing <= 0 || ship.credits < fuelCost;
  fuelButton.addEventListener('click', () => {
    ship.credits -= fuelCost;
    shipApi.refuel(fuelMissing);
    audio.dock();
    log(`Tanks filled at Relay Halcyon for ${fuelCost} credits.`, 'info');
    openStation();
    renderHud();
  });
  actions.appendChild(fuelButton);
  const hullMissing = Math.ceil(ship.hullMax - ship.hull);
  const repairCost = hullMissing * 2;
  const repairButton = document.createElement('button');
  repairButton.type = 'button';
  repairButton.innerHTML = `Repair hull (${hullMissing} points) <span>${repairCost} credits</span>`;
  repairButton.disabled = hullMissing <= 0 || ship.credits < repairCost;
  repairButton.addEventListener('click', () => {
    ship.credits -= repairCost;
    shipApi.repair(hullMissing);
    audio.dock();
    log(`Hull patched at the station for ${repairCost} credits.`, 'info');
    openStation();
    renderHud();
  });
  actions.appendChild(repairButton);
  for (const upgrade of UPGRADES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = `${upgrade.name} — ${upgrade.blurb} <span>${upgrade.cost} credits</span>`;
    button.disabled = ship.upgrades.has(upgrade.id) || ship.credits < upgrade.cost;
    button.addEventListener('click', () => {
      ship.credits -= upgrade.cost;
      ship.upgrades.add(upgrade.id);
      applyUpgrade(upgrade.id);
      audio.discovery();
      log(`Installed: ${upgrade.name}.`, 'discovery');
      openStation();
      renderHud();
    });
    actions.appendChild(button);
  }
  $('station-info').textContent = `Docked at ${galaxy.station.name}. Credits: ${ship.credits}. Cargo value: ${cargoValue}.`;
  if (beaconsFound === BEACON_COUNT) {
    const finish = document.createElement('button');
    finish.type = 'button';
    finish.innerHTML = `Deliver the completed map <span>Finish mission</span>`;
    finish.addEventListener('click', () => endGame(true, 'The completed map is in the station archive.'));
    actions.appendChild(finish);
  }
  announce('Docked at Relay Halcyon.');
}

function applyUpgrade(id) {
  if (id === 'tanks') {
    ship.fuelMax += 40;
    ship.fuel += 40;
  } else if (id === 'plating') {
    ship.hullMax += 40;
    ship.hull += 40;
  } else if (id === 'thrusters') {
    ship.thrust *= 1.35;
  }
}

function endGame(didWin, reason) {
  won = didWin;
  endReason = reason;
  screen = 'end';
  audio.stopHum();
  const score = currentScore();
  if (score > best) {
    best = score;
    saveBest(best);
  }
  $('end-title').textContent = didWin ? 'Mission Complete' : 'Mission Lost';
  $('end-story').textContent = reason;
  $('end-stats').innerHTML = '';
  const rows = [
    ['Score', score],
    ['Best score', best],
    ['Beacons charted', `${beaconsFound} / ${BEACON_COUNT}`],
    ['Discoveries logged', discoveries],
    ['Credits earned', totalEarned],
    ['Days flown', currentDay()],
  ];
  for (const [label, value] of rows) {
    const row = document.createElement('div');
    const left = document.createElement('span');
    left.textContent = label;
    const right = document.createElement('b');
    right.textContent = value;
    row.append(left, right);
    $('end-stats').appendChild(row);
  }
  showOnly('end');
  announce(`${didWin ? 'Mission complete' : 'Mission lost'}. Score ${score}.`);
}

function startGame() {
  audio.unlock();
  missionTime = 0;
  totalEarned = 0;
  discoveries = 0;
  beaconsFound = 0;
  scanCooldown = 0;
  scanPulse = null;
  ship.x = galaxy.station.x;
  ship.y = galaxy.station.y + 170;
  ship.vx = 0;
  ship.vy = 0;
  ship.fuel = ship.fuelMax;
  ship.hull = ship.hullMax;
  ship.cargo = { crystal: 0, ice: 0, relic: 0 };
  ship.credits = 40;
  ship.upgrades = new Set();
  ship.thrust = 260;
  ship.dead = false;
  for (const planet of galaxy.planets) {
    planet.harvested = 0;
    planet.visited = false;
    planet.discovered = false;
  }
  for (const beacon of galaxy.beacons) beacon.found = false;
  journal.entries.length = 0;
  log('Day 1 — Departed Relay Halcyon. Seven beacons wait somewhere in the Reach.', 'info');
  log('The star chart is blank past the station. Fly out and scan.', 'info');
  $('best-line').textContent = `Best score: ${best}`;
  $('scan-readout').textContent = 'Scan ready — press F near a world.';
  screen = 'play';
  showOnly('play');
  announce('Playing. Chart all seven beacons and return to the station.');
}

function stepWorld(seconds) {
  missionTime += seconds;
  scanCooldown = Math.max(0, scanCooldown - seconds);
  hitCooldown = Math.max(0, hitCooldown - seconds);
  galaxy.step(seconds);
  const direction = input.direction();
  let dx = direction.x;
  let dy = direction.y;
  if (direction.autopilot && autopilot) {
    dx = autopilot.x - ship.x;
    dy = autopilot.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 46) {
      autopilot = null;
      input.clearAutopilot();
    } else {
      dx /= dist;
      dy /= dist;
    }
  }
  shipApi.applyThrust(dx, dy, seconds, ship.upgrades.has('thrusters'));
  shipApi.step(seconds);
  if (ship.thrusting) audio.startHum();
  else audio.stopHum();
  ship.x = Math.max(40, Math.min(WORLD_WIDTH - 40, ship.x));
  ship.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, ship.y));
  // Asteroid collisions: a glancing hit hurts, pushes the ship clear.
  for (const rock of galaxy.asteroids) {
    const d = distanceTo(ship, rock);
    if (d < ship.radius + rock.radius && hitCooldown <= 0) {
      hitCooldown = 0.9;
      shipApi.damage(ASTEROID_HIT_DAMAGE);
      audio.alarm();
      const push = Math.max(1, d);
      ship.vx += ((ship.x - rock.x) / push) * 190;
      ship.vy += ((ship.y - rock.y) / push) * 190;
      log(`Asteroid strike! Hull ${Math.ceil(ship.hull)}. Steer clear of the belts.`, 'warning');
    }
  }
  // Flare storms scorch anything caught inside them.
  for (const storm of galaxy.storms) {
    if (distanceTo(ship, storm) < storm.radius && hitCooldown <= 0) {
      hitCooldown = 1.2;
      shipApi.damage(FLARE_HIT_DAMAGE);
      audio.alarm();
      log('Flare storm! The hull is taking heat — get clear.', 'warning');
    }
  }
  // Beacons are found by flying close, no button needed.
  for (const beacon of galaxy.beacons) {
    if (!beacon.found && distanceTo(ship, beacon) < 62) {
      beacon.found = true;
      beaconsFound += 1;
      discoveries += 1;
      audio.discovery();
      log(`Beacon ${beacon.id} charted by proximity — ${beaconsFound} of ${BEACON_COUNT}.`, 'discovery');
      if (beaconsFound === BEACON_COUNT) {
        log('All beacons charted! Return to Relay Halcyon to bring the map home.', 'discovery');
      }
    }
  }
  if (ship.hull <= 0) {
    endGame(false, 'The hull gave way in the dark between worlds. The map is lost with the ship.');
  } else if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 6) {
    endGame(false, 'Out of fuel, adrift far from any station. The Reach keeps its silence.');
  } else if (missionTime >= MISSION_DAYS_LIMIT * DAY_LENGTH_SECONDS) {
    endGame(false, 'The 12-day survey window closed with beacons still uncharted.');
  }
}

function updateCamera() {
  const size = renderer.size();
  const zoom = Math.max(0.55, Math.min(1.05, Math.min(size.width / 1500, size.height / 950)));
  camera.zoom = zoom;
  camera.x += (ship.x - camera.x) * 0.08;
  camera.y += (ship.y - camera.y) * 0.08;
}

function handleActions() {
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) {
    const muted = audio.toggleMute();
    $('btn-mute').textContent = muted ? 'Sound: Off [M]' : 'Sound: On [M]';
  }
  if (screen === 'title' && (actions & ACTION_CONFIRM)) startGame();
  else if (screen === 'end' && (actions & ACTION_CONFIRM)) startGame();
  else if (screen === 'play' && (actions & ACTION_PAUSE)) {
    screen = 'pause';
    audio.stopHum();
    showOnly('pause');
    announce('Paused.');
  } else if (screen === 'pause' && (actions & (ACTION_PAUSE | ACTION_CONFIRM))) {
    screen = 'play';
    showOnly('play');
    announce('Playing.');
  } else if (screen === 'station' && (actions & ACTION_PAUSE)) {
    screen = 'play';
    showOnly('play');
  }
  if (screen === 'play' && (actions & ACTION_SCAN)) doScan();
  if (screen === 'play' && (actions & ACTION_INTERACT)) doInteract();
  const click = input.takeClick();
  if (click && screen === 'play') {
    const size = renderer.size();
    const worldX = camera.x + (click.x - size.width / 2) / camera.zoom;
    const worldY = camera.y + (click.y - size.height / 2) / camera.zoom;
    autopilot = { x: worldX, y: worldY };
    input.setAutopilot(autopilot);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const seconds = Math.min((now - lastTime) / 1000, MAX_FRAME);
  lastTime = now;
  handleActions();
  if (screen === 'play') {
    let accumulator = seconds;
    while (accumulator >= STEP) {
      stepWorld(STEP);
      accumulator -= STEP;
      if (screen !== 'play') break;
    }
  } else if (screen === 'title') {
    galaxy.step(seconds * 0.4);
    camera.x = galaxy.star.x + Math.cos(now / 9000) * 500;
    camera.y = galaxy.star.y + Math.sin(now / 9000) * 360;
  }
  updateCamera();
  renderHud();
  renderer.draw({
    galaxy,
    ship,
    camera,
    time: now / 1000,
    scan: scanPulse && now / 1000 - scanPulse.at < 1.2 ? scanPulse : null,
    autopilot,
  });
}

let lastTime = performance.now();

function bindButtons() {
  $('btn-start').addEventListener('click', () => {
    audio.unlock();
    startGame();
  });
  $('btn-again').addEventListener('click', () => startGame());
  $('btn-resume').addEventListener('click', () => {
    screen = 'play';
    showOnly('play');
  });
  $('btn-undock').addEventListener('click', () => {
    screen = 'play';
    showOnly('play');
    announce('Undocked. Flying.');
  });
  $('btn-scan').addEventListener('click', () => doScan());
  $('btn-interact').addEventListener('click', () => doInteract());
  $('btn-pause').addEventListener('click', () => {
    if (screen === 'play') {
      screen = 'pause';
      showOnly('pause');
    } else if (screen === 'pause') {
      screen = 'play';
      showOnly('play');
    }
  });
  $('btn-mute').addEventListener('click', () => {
    const muted = audio.toggleMute();
    $('btn-mute').textContent = muted ? 'Sound: Off [M]' : 'Sound: On [M]';
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') {
      screen = 'pause';
      showOnly('pause');
      announce('Paused.');
    }
  });
}

// ---- screenshot staging: deterministic scenes for the three shots ----
function stageShot(name) {
  if (name === 'start') {
    screen = 'title';
    showOnly('title');
    $('best-line').textContent = `Best score: ${best}`;
    camera.x = galaxy.star.x;
    camera.y = galaxy.star.y;
  } else if (name === 'play') {
    startGame();
    // Fly the ship into the thick of it: near Virelle, mid-harvest, with
    // a scan ringing out and discoveries already in the log.
    const virelle = galaxy.planets[0];
    ship.x = virelle.x + 210;
    ship.y = virelle.y + 90;
    ship.vx = 60;
    ship.vy = -30;
    ship.cargo.crystal = 14;
    ship.cargo.ice = 9;
    ship.cargo.relic = 1;
    ship.credits = 210;
    totalEarned = 180;
    virelle.discovered = true;
    galaxy.planets[3].discovered = true;
    discoveries = 3;
    galaxy.beacons[0].found = true;
    galaxy.beacons[1].found = true;
    beaconsFound = 2;
    missionTime = 3 * DAY_LENGTH_SECONDS + 12;
    scanPulse = { x: ship.x, y: ship.y, at: performance.now() / 1000 - 0.35 };
    log('Beacon 2 charted — its signal joins the map.', 'discovery');
    log('Thessaly — Crystal desert. The dunes are one single crystal.', 'discovery');
    log('Virelle — Verdant world. Terraced gardens grow in perfect spirals.', 'discovery');
    log('Harvested 6 crystal from Virelle. Cargo holds 14.', 'info');
    log('Day 4 — Departed Relay Halcyon. Seven beacons wait in the Reach.', 'info');
    $('scan-readout').textContent = 'Virelle: Verdant world. Holds crystal — harvest with E when close.';
    screen = 'play';
    showOnly('play');
  } else if (name === 'end') {
    startGame();
    missionTime = 6 * DAY_LENGTH_SECONDS + 20;
    totalEarned = 640;
    discoveries = 9;
    beaconsFound = BEACON_COUNT;
    for (const beacon of galaxy.beacons) beacon.found = true;
    endGame(true, 'All seven beacons charted and the map delivered to Relay Halcyon. The Reach is no longer blank.');
  }
  renderHud();
  let painted = 0;
  const time = performance.now();
  function paint() {
    updateCamera();
    renderer.draw({
      galaxy,
      ship,
      camera,
      time: time / 1000,
      scan: scanPulse,
      autopilot,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

bindButtons();
$('best-line').textContent = `Best score: ${best}`;
announce('Lumen Drift. Press Space or click Begin the Survey.');
if (shot) stageShot(shot);
else requestAnimationFrame(frame);

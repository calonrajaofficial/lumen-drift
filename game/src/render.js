// Lumen Drift — the renderer: one canvas, procedural art only.
// Planets, the ship, the station and the storms are all drawn from code,
// so the game ships no image files and every frame is the game's own art.
import { WORLD_HEIGHT, WORLD_WIDTH } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;
  const trail = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function worldToScreen(x, y, camera) {
    return { x: (x - camera.x) * camera.zoom + width / 2, y: (y - camera.y) * camera.zoom + height / 2 };
  }

  function drawStarfield(camera, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#050914');
    gradient.addColorStop(0.6, '#0a1026');
    gradient.addColorStop(1, '#120a24');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    return gradient;
  }

  function drawPlanet(planet, camera, time) {
    const p = worldToScreen(planet.x, planet.y, camera);
    const r = Math.max(6, planet.radius * camera.zoom);
    if (p.x < -r - 80 || p.x > width + r + 80 || p.y < -r - 80 || p.y > height + r + 80) return;
    const glow = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r * 1.6);
    glow.addColorStop(0, planet.color + '55');
    glow.addColorStop(1, planet.color + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 1.6, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, planet.color);
    body.addColorStop(1, '#0a0f1e');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    // Surface speckles, fixed by the planet's own seed.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 7; i++) {
      const a = (planet.seed * (i + 3) * 1.7) % (Math.PI * 2);
      const d = r * (0.25 + ((planet.seed + i * 37) % 60) / 100);
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, Math.max(1.5, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
    if (planet.name === 'Pell') {
      ctx.strokeStyle = 'rgba(216,194,122,0.7)';
      ctx.lineWidth = Math.max(1.5, r * 0.08);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * 1.7, r * 0.5, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (planet.discovered) {
      ctx.strokeStyle = '#7dffb0';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (camera.zoom > 0.45) {
      ctx.fillStyle = '#e8ecff';
      ctx.font = `600 ${Math.max(11, Math.floor(13 * camera.zoom))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(planet.name, p.x, p.y - r - 10);
      ctx.fillStyle = '#9fb2ff';
      ctx.font = `${Math.max(10, Math.floor(11 * camera.zoom))}px system-ui, sans-serif`;
      ctx.fillText(planet.kind, p.x, p.y - r + 5);
    }
  }

  function drawShip(ship, camera, time) {
    const p = worldToScreen(ship.x, ship.y, camera);
    trail.push({ x: p.x, y: p.y, age: 0 });
    if (trail.length > 26) trail.shift();
    for (const point of trail) {
      point.age += 1;
      ctx.fillStyle = `rgba(120,200,255,${Math.max(0, 0.25 - point.age * 0.01)})`;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (ship.thrusting) {
      const flicker = 14 + Math.sin(time * 40) * 5;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(0, 12 + flicker + 10);
      ctx.lineTo(6, 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(10, 10);
    ctx.lineTo(4, 6);
    ctx.lineTo(-4, 6);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#57c8ff';
    ctx.beginPath();
    ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMinimap(galaxy, ship, camera) {
    const mw = 190;
    const mh = 132;
    const mx = width - mw - 16;
    const my = height - mh - 16;
    ctx.fillStyle = 'rgba(5,10,24,0.72)';
    ctx.strokeStyle = 'rgba(140,170,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 8);
    ctx.fill();
    ctx.stroke();
    const sx = mw / WORLD_WIDTH;
    const sy = mh / WORLD_HEIGHT;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(mx + galaxy.star.x * sx, my + galaxy.star.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const planet of galaxy.planets) {
      ctx.fillStyle = planet.discovered ? '#7dffb0' : planet.color;
      ctx.beginPath();
      ctx.arc(mx + planet.x * sx, my + planet.y * sy, planet.discovered ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7dffb0';
    for (const beacon of galaxy.beacons) {
      if (beacon.found) continue;
      ctx.fillRect(mx + beacon.x * sx - 2, my + beacon.y * sy - 2, 4, 4);
    }
    ctx.fillStyle = '#ff8a7a';
    ctx.beginPath();
    ctx.arc(mx + ship.x * sx, my + ship.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.strokeRect(mx + (camera.x - width / 2 / camera.zoom) * sx, my + (camera.y - height / 2 / camera.zoom) * sy, (width / camera.zoom) * sx, (height / camera.zoom) * sy);
    ctx.fillStyle = '#9fb2ff';
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STAR CHART', mx + 6, my + 13);
  }

  function draw(view) {
    const { galaxy, ship, camera, time } = view;
    drawStarfield(camera, time);
    // Background stars, parallaxed against the camera.
    for (const star of galaxy.stars) {
      const p = worldToScreen(star.x, star.y, camera);
      if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) continue;
      const twinkle = 0.45 + 0.4 * Math.sin(time * 1.4 + star.twinkle);
      ctx.fillStyle = `rgba(230,238,255,${twinkle})`;
      ctx.fillRect(p.x, p.y, star.size, star.size);
    }
    // The heart of the Reach.
    const sun = worldToScreen(galaxy.star.x, galaxy.star.y, camera);
    const sunR = Math.max(20, galaxy.star.radius * camera.zoom);
    const sunGlow = ctx.createRadialGradient(sun.x, sun.y, sunR * 0.2, sun.x, sun.y, sunR * 2.6);
    sunGlow.addColorStop(0, 'rgba(255,214,106,0.85)');
    sunGlow.addColorStop(0.4, 'rgba(255,150,60,0.25)');
    sunGlow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sunR * 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sunR, 0, Math.PI * 2);
    ctx.fill();
    // Orbit rings.
    ctx.strokeStyle = 'rgba(160,180,255,0.14)';
    ctx.lineWidth = 1;
    for (const planet of galaxy.planets) {
      const c = worldToScreen(galaxy.star.x, galaxy.star.y, camera);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, planet.orbit * camera.zoom, planet.orbit * 0.72 * camera.zoom, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const planet of galaxy.planets) drawPlanet(planet, camera, time);
    // Relay station.
    const st = worldToScreen(galaxy.station.x, galaxy.station.y, camera);
    ctx.strokeStyle = '#8ef0c0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(st.x, st.y, 26 * camera.zoom, time * 0.6, time * 0.6 + Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(st.x, st.y, 12 * camera.zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a1026';
    ctx.font = `600 ${Math.max(11, Math.floor(12 * camera.zoom))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(galaxy.station.name, st.x, st.y - 34 * camera.zoom);
    // Survey beacons.
    for (const beacon of galaxy.beacons) {
      const b = worldToScreen(beacon.x, beacon.y, camera);
      const pulse = 0.6 + 0.4 * Math.sin(time * 3 + beacon.pulse);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = beacon.found ? '#7dffb0' : `rgba(255,215,106,${pulse})`;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
      if (!beacon.found) {
        ctx.strokeStyle = `rgba(255,215,106,${0.35 * pulse})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 16 + 8 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Asteroids.
    ctx.fillStyle = '#8a8fa3';
    for (const rock of galaxy.asteroids) {
      const r = worldToScreen(rock.x, rock.y, camera);
      const rad = Math.max(3, rock.radius * camera.zoom);
      if (r.x < -rad || r.x > width + rad || r.y < -rad || r.y > height + rad) continue;
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(rock.rotation);
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const d = rad * (0.75 + ((rock.seed + i * 13) % 40) / 100);
        if (i === 0) ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
        else ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Flare storms.
    for (const storm of galaxy.storms) {
      const s = worldToScreen(storm.x, storm.y, camera);
      const rad = storm.radius * camera.zoom;
      const grad = ctx.createRadialGradient(s.x, s.y, rad * 0.1, s.x, s.y, rad);
      grad.addColorStop(0, 'rgba(255,90,60,0.28)');
      grad.addColorStop(1, 'rgba(255,90,60,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,140,90,0.5)';
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, rad * 0.7, storm.phase, storm.phase + Math.PI * 1.4);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Scan pulse.
    if (view.scan) {
      const age = Math.max(0, time - view.scan.at);
      const radius = age * 420 * camera.zoom;
      const s = worldToScreen(view.scan.x, view.scan.y, camera);
      ctx.strokeStyle = `rgba(120,220,255,${Math.max(0, 0.8 - age * 0.7)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Autopilot marker.
    if (view.autopilot) {
      const a = worldToScreen(view.autopilot.x, view.autopilot.y, camera);
      ctx.strokeStyle = '#7dffb0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(a.x, a.y, 12, 0, Math.PI * 2);
      ctx.moveTo(a.x - 18, a.y);
      ctx.lineTo(a.x + 18, a.y);
      ctx.moveTo(a.x, a.y - 18);
      ctx.lineTo(a.x, a.y + 18);
      ctx.stroke();
    }
    drawShip(ship, camera, time);
    drawMinimap(galaxy, ship, camera);
  }

  return { draw, resize, size: () => ({ width, height }) };
}

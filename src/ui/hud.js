// The readout in the corner: a film timecode and a line of telemetry from the simulation.
import { LAYERS } from '../content.js';
import { clamp, pad2 } from '../engine/math.js';
import { $ } from './dom.js';

const SECONDS_PER_SHOT = 48;
const FPS = 24;

export function createHud(app, { world, tutorial }) {
  const tc = $('#hud-tc'), tele = $('#hud-tele');
  let last = '';

  function telemetry(shot) {
    if (shot === 0) return `Shot 01 · Seed · growth ${Math.round(clamp(app.F / 0.94) * 100)}%`;
    if (shot === 1) {
      const time = world.speed > 0.05 ? `time ×${world.speed.toFixed(1)}` : 'time held still';
      return `5 example agents · ${world.packets.length} in flight · ${world.returned} home · ${time}`;
    }
    if (shot === 2) return world.ring.active >= 0 ? `Layer ${pad2(world.ring.active + 1)} / 05 · ${LAYERS[world.ring.active]}` : 'Cross-section · 5 layers';
    if (shot === 3) return { none: 'Tutorial · video not added yet', ready: 'Tutorial · ready', playing: 'Tutorial · playing' }[tutorial.state];
    return `1 root · 5 agents · ${world.returned} results home`;
  }

  function update(shot) {
    const secs = app.F * SECONDS_PER_SHOT;
    tc.textContent = `TC 00:${pad2(Math.floor(secs / 60))}:${pad2(Math.floor(secs) % 60)}:${pad2(Math.floor((secs % 1) * FPS))}`;
    const t = telemetry(shot);
    if (t !== last) { last = t; tele.textContent = t; }
  }

  return { update };
}

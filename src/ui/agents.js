// Shot 02, Flow: send work to the example agents (from the buttons or by tapping a crown) and label the
// five crowns while the tree is the subject.
import { AGENTS, agentCss } from '../content.js';
import { band, toScreen } from '../engine/math.js';
import { $, $$, announce, setOpacity } from './dom.js';

export function createAgents(app, { world, copy, card }) {
  const buttons = $$('[data-agent]');
  buttons.forEach((b) => b.style.setProperty('--c', agentCss(+b.dataset.agent)));

  const tagsEl = $('#tags');
  const tags = AGENTS.map((a, k) => {
    const el = document.createElement('div');
    el.className = 'tag';
    el.innerHTML = `<b>${a.name}</b><span>${a.tasks[0]}</span>`;
    el.style.setProperty('--c', agentCss(k));
    tagsEl.appendChild(el);
    return { el, sub: el.querySelector('span'), o: -1, flash: 0, dy: 0 };
  });

  const sentAt = new Map(); // agent → when the visitor last sent it a task, to word the announcement
  function send(k) {
    world.dispatch(k, 1, true);
    app.pulse = Math.max(app.pulse, 0.45);
    sentAt.set(k, app.clock);
    announce(`Task sent to the ${AGENTS[k].name} agent.`);
  }
  buttons.forEach((b) => b.addEventListener('click', () => send(+b.dataset.agent)));

  world.onEvent = (type, pk) => {
    const t = tags[pk.k];
    if (type === 'top') {
      const list = AGENTS[pk.k].tasks;
      t.sub.textContent = list[Math.floor(Math.random() * list.length)];
      t.flash = 1;
    } else if (type === 'return' && pk.user && app.clock - (sentAt.get(pk.k) ?? -99) < 12) {
      announce(`The ${AGENTS[pk.k].name} agent's result came home to the root.`);
    }
  };

  /** A tap on the film during Flow sends a task to the crown under it (or to a random agent). */
  function tap(ndc) {
    const k = world.pick(ndc);
    send(k >= 0 ? k : Math.floor(Math.random() * AGENTS.length));
  }

  // Two crowns can land close together on screen (and a label grows a line when its agent is busy):
  // labels that share columns are nudged apart vertically. The nudge glides, so a pair that swaps order
  // slides past instead of jumping.
  function spread(list, dt) {
    const GAP = 4, PAD = 8;
    list.sort((a, b) => a.y - b.y);
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j];
          if (a.x1 + PAD < b.x0 || b.x1 + PAD < a.x0) continue;
          const over = a.y + a.off + a.h + GAP - (b.y + b.off);
          if (over > 0) { a.off -= over / 2; b.off += over / 2; }
        }
      }
    }
    const k = 1 - Math.exp(-dt * 10);
    for (const q of list) q.t.dy = q.snap ? q.off : q.t.dy + (q.off - q.t.dy) * k;
  }

  const sp = {}, sc = {};
  function update(dt) {
    const w = innerWidth, h = innerHeight;
    const { free } = copy;
    const tagO = band(app.F, 1.04, 1.88, 0.05) * (1 - card.shown());
    const c0 = tagO > 0.004 ? toScreen(world.camera, world.focus, w, h, sc) : null;
    // read every size before writing anything, so the page lays out once per frame
    const sizes = c0 ? tags.map((t) => [t.el.offsetWidth, t.el.offsetHeight]) : null;
    const placed = [];
    for (let k = 0; k < tags.length; k++) {
      const t = tags[k];
      t.flash = Math.max(0, t.flash - dt * 0.7);
      const p = tagO > 0.004 ? toScreen(world.camera, world.anchors[k], w, h, sp) : null;
      if (p && c0) {
        // labels sit outside their crown, but never over the copy column or the chapter rail
        const dx = p.x - c0.x, [tw, th] = sizes[k];
        let left = dx < 0;
        let x = p.x + dx * 0.18 + (left ? -18 : 18);
        if (left && x - tw < free.l) { left = false; x = Math.max(p.x + 18, free.l); }
        if (!left) x = Math.max(free.l, Math.min(x, free.r - tw));
        placed.push({ t, x, y: p.y - 6, left, x0: left ? x - tw : x, x1: left ? x : x + tw, h: th, off: 0, snap: t.o <= 0.004 });
      }
      t.o = setOpacity(t.el, p ? tagO : 0, t.o);
      t.el.classList.toggle('is-hot', world.hover === k || t.flash > 0.4);
    }
    spread(placed, dt);
    for (const q of placed) {
      q.t.el.classList.toggle('is-left', q.left);
      q.t.el.style.transform = `translate3d(${q.x.toFixed(1)}px, ${(q.y + q.t.dy).toFixed(1)}px, 0)${q.left ? ' translateX(-100%)' : ''}`;
    }
    const busy = new Set(world.packets.filter((p) => p.user).map((p) => p.k));
    buttons.forEach((b, k) => b.classList.toggle('is-busy', busy.has(k)));
  }

  return { send, tap, update };
}

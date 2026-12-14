// ?debug → window.__ortres: render exact states into a contact sheet, time a frame, trace the fish school.
import { gl, cv, PCX } from './webgl/context.js';
import { S } from '../state.js';
import { useProg, prog, programStatus } from './webgl/programs.js';
import { SCR, VIEWS, vOcean, vFoot, sizeCv, useView } from './webgl/views.js';
import { T } from '../features/intro/scene.js';
import { par, cliffScene } from '../features/cliff/scene.js';
import { vid, lv, trk } from '../features/ocean/video.js';
import { torch, schoolTrace } from '../features/ocean/school.js';
import { oceanScene } from '../features/ocean/index.js';

export function initDebug({ setupView, endIntro, playIntro }) {
  // A state: {intro: t} · {ocean: school time, sty?, split?, ba?} · {hero: wave time, cam?: [x, y]}
  const pick = (it) => (it.intro !== undefined ? SCR : it.hero !== undefined ? vFoot : vOcean);
  const opt = (it) => ({ t: it.intro, ht: it.hero, st: it.ocean, sty: it.sty, split: it.split, ba: it.ba ?? 99, rt: it.rt });
  const roomFor = (v) => {
    if (cv.width < v.pw || cv.height < v.ph) { cv.width = Math.max(cv.width, v.pw); cv.height = Math.max(cv.height, v.ph); }
  };

  window.__ortres = {
    T,
    /** Renders each state and tiles them `cols` wide at scale k into an overlay image. Returns its size. */
    sheet(list, cols = 3, k = 0.5) {
      list.forEach((it) => roomFor(pick(it)));
      const v0 = pick(list[0]), cw = Math.round(v0.pw * k), ch = Math.round(v0.ph * k);
      const out = document.createElement('canvas');
      out.width = cols * cw; out.height = Math.ceil(list.length / cols) * ch;
      const ox = out.getContext('2d');
      list.forEach((it, i) => {
        const v = pick(it);
        if (it.cam) { par.x = it.cam[0]; par.y = it.cam[1]; }
        if (!setupView(v, opt(it))) return;
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        ox.drawImage(cv, 0, cv.height - v.ph, v.pw, v.ph, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch);
      });
      sizeCv();
      let ov = document.getElementById('dbgsheet');
      if (!ov) {
        ov = document.createElement('img'); ov.id = 'dbgsheet';
        Object.assign(ov.style, { position: 'fixed', left: 0, top: 0, maxWidth: '100%', maxHeight: '100%', zIndex: 99, background: '#222' });
        document.body.appendChild(ov);
      }
      ov.src = out.toDataURL('image/jpeg', 0.9);
      return [out.width, out.height];
    },
    clear() { document.getElementById('dbgsheet')?.remove(); },
    /** Milliseconds per frame (waiting for the GPU) for one state. */
    bench(it, n = 12) {
      const v = pick(it), o = opt(it), px = new Uint8Array(4);
      roomFor(v);
      const go = () => { setupView(v, o); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      go();
      const t0 = performance.now();
      for (let i = 0; i < n; i++) go();
      const r = +((performance.now() - t0) / n).toFixed(1);
      sizeCv(); return r;
    },
    glErr: () => gl.getError(),
    school(t1 = 30, dt = 1) {
      if (!useProg(2)) return 'ocean shader still compiling';
      useView(vOcean);
      return schoolTrace(prog.u, t1, dt);
    },
    vid: () => (oceanScene.start(), vid.el),
    end: () => endIntro(),
    intro: () => playIntro(),
    state: () => ({
      introOn: S.introOn, paused: S.paused, heroT: +cliffScene.t.toFixed(2), schT: +oceanScene.t.toFixed(2), cv: [cv.width, cv.height],
      progs: programStatus(), pcx: !!PCX,
      views: VIEWS.map((v) => ({ id: v.id, w: v.w, h: v.h, pw: v.pw, ph: v.ph, vis: v.vis, cell: +v.cell.toFixed(2) })),
      heroTex: !!cliffScene.textures, vidA: vid.a, trk: [trk.ok, +trk.x.toFixed(3), +trk.y.toFixed(3)], torch: +torch.a.toFixed(2),
      lv: [+lv.B.toFixed(3), +lv.W.toFixed(3)], sun: S.SUN,
      vids: vid.el ? [[vid.el.readyState, +vid.el.currentTime.toFixed(2), vid.el.paused]] : undefined,
    }),
  };
}

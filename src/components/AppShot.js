// The Ortres desktop app, rebuilt in HTML from a screenshot of the new-thread screen: icon rail, project sidebar,
// the composer under the wordmark, and the source-control panel. The machine name and the thread are examples.
const I = (d, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  bot: '<rect x="4" y="9" width="16" height="10" rx="2"/><path d="M12 5v4M9 14h.01M15 14h.01"/>',
  store: '<path d="M4 9l1.5-4h13L20 9M4 9v10h16V9M4 9h16M9 19v-5h6v5"/>',
  git: '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="12" r="2"/><path d="M6 8v8M8 6h4a4 4 0 0 1 4 4"/>',
  list: '<path d="M4 6h2M4 12h2M4 18h2M10 6h10M10 12h10M10 18h10"/>',
  chart: '<path d="M6 20V10M12 20V4M18 20v-7"/>',
  puzzle: '<path d="M9 4h4v3a2 2 0 1 0 4 0V4h3v6h-3a2 2 0 1 0 0 4h3v6h-6v-3a2 2 0 1 0-4 0v3H4v-6h3a2 2 0 1 0 0-4H4V4z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', fwd: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', folder: '<path d="M3 6h6l2 2h10v11H3z"/>', fplus: '<path d="M3 6h6l2 2h10v11H3zM12 11v5M9.5 13.5h5"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>', down: '<path d="M6 9l6 6 6-6"/>', refresh: '<path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/>',
  wrench: '<path d="M15 4a5 5 0 0 0-5 6L4 16l4 4 6-6a5 5 0 0 0 6-5l-3 3-3-1-1-3z"/>',
  branch: '<circle cx="6" cy="18" r="2"/><circle cx="6" cy="6" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 8v8M18 10a6 6 0 0 1-6 6H8"/>',
  pr: '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M6 8v8M18 16V9a3 3 0 0 0-3-3h-3M14 4l-2 2 2 2"/>',
  commit: '<circle cx="12" cy="12" r="3"/><path d="M3 12h6M15 12h6"/>', diff: '<path d="M6 3h9l4 4v14H6zM12 9v6M9 12h6M9 18h6"/>',
  clip: '<path d="M20 11l-8 8a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8"/>', mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', checkout: '<path d="M3 6h6l2 2h10v11H3z"/>', shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM4 4l16 16"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', layout1: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  layout2: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 14h16"/>', layout3: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M14 4v16"/>',
  vsc: '<path d="M17 3l4 2v14l-4 2-10-9zM3 9l4 3-4 3z"/>',
};
const MARK = '<img src="./brand/ortres-mark-flat.svg" alt="" width="22" height="22">';

export const AppShot = () => `<section class="block shot" id="app" aria-labelledby="app-h">
      <p class="lbl"><span class="num">01</span>The app</p>
      <h2 id="app-h">Every agent, <span class="dim">one window.</span></h2>
      <figure class="win" aria-label="The Ortres desktop app on a new thread: projects on the left, a message box under the Ortres name, and the branch and pull request panel on the right">
       <div class="wapp" aria-hidden="true">
        <div class="wbar">
          ${MARK}
          <span class="menu"><b>File</b><b>Edit</b><b>View</b><b>Terminal</b><b>Help</b></span>
          <span class="wsearch">${I(IC.search)}Search<kbd>Ctrl+K</kbd></span>
          <span class="wtools">${I(IC.layout1, 'on')}${I(IC.layout2)}${I(IC.layout3)}<i class="wc">–</i><i class="wc">▢</i><i class="wc">✕</i></span>
        </div>
        <div class="wbody">
          <nav class="rail">${I(IC.chat, 'on')}<span class="rfill"></span>${I(IC.puzzle)}${I(IC.gear)}</nav>
          <aside class="side">
            <div class="shead">${I(IC.panel)}<img class="swm" src="./brand/ortres-wordmark.svg" alt="" width="118" height="17">${I(IC.back)}${I(IC.fwd)}</div>
            <div class="sbtn on">${I(IC.edit)}New thread</div>
            <div class="sbtn">${I(IC.fplus)}New project</div>
            <div class="ssearch">${I(IC.search)}Search<span>${I(IC.folder)}${I(IC.edit)}</span></div>
            <div class="sproj">${I(IC.folder)}Nexus${I(IC.down, 'chev')}</div>
            <div class="sthread"><span class="stt">Use a git worktree for the fix</span><span class="sage">4d ···</span>
              <span class="smeta"><i class="g">${I(IC.branch)}+10</i><i>${I(IC.clock)}54</i><i>Kilo Code</i></span></div>
            <span class="sfoot">${I(IC.refresh)}</span>
          </aside>
          <div class="main">
            <div class="crumb">${I(IC.folder)}<span>Ortres</span><span class="sep">/</span><b>New thread</b></div>
            <div class="hello">
              <img class="hwm" src="./brand/ortres-wordmark.svg" alt="" width="420" height="61">
              <p>What should we build in <b>Ortres</b> ?</p>
              <p>or start without a project</p>
              <div class="comp">
                <span class="ph">Ask anything. @ files, $ skills, / commands</span>
                <span class="crow">${I(IC.clip)}<span class="cr"><span class="mdl"><img src="./agents/opencode.svg" alt="" width="15" height="15">Big Pickle</span>${I(IC.bot)}${I(IC.down, 'sm')}${I(IC.mic)}<i class="send">${I(IC.up)}</i></span></span>
              </div>
              <div class="cfoot"><span>${I(IC.checkout)}Current checkout</span><span class="g">${I(IC.pr)}929</span><span>${I(IC.branch)}fix/detected-scan-button</span><span>${I(IC.shield)}Full access</span></div>
            </div>
          </div>
          <aside class="rp">
            <div class="rrow b">${I(IC.server)}my-desktop<span>${I(IC.folder)}${I(IC.down)}</span></div>
            <div class="rrow b">${I(IC.vsc, 'vsc')}Open in VS Code<span>${I(IC.down)}</span></div>
            <div class="rrow b">${I(IC.wrench)}Actions<span>${I(IC.down)}</span></div>
            <hr>
            <div class="rrow b">${I(IC.branch)}fix/detected-scan-button<span>${I(IC.down)}</span></div>
            <div class="rpr">${I(IC.pr, 'g')}<span><b>fix(web): make the first scan for installed agents easy to find</b><em>#929</em></span><i>Merge</i></div>
            <div class="rrow">${I(IC.commit)}Commit<span>${I(IC.down)}</span></div>
            <div class="rrow">${I(IC.diff)}Changes <em>vs origin/main</em><span class="nums"><b class="add">+19</b> <b class="del">-10</b></span></div>
          </aside>
        </div>
       </div>
      </figure>
    </section>`;

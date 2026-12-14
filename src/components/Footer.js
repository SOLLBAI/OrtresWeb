// Footer: call to action, links, and the cliff scene behind them (features/cliff). "Replay intro" is wired in App.js.
export const Footer = () => `<footer class="foot">
  <div class="wrap">
    <section class="sec fcta" id="get" aria-labelledby="cta-h">
      <p class="lbl"><span class="sq">■</span>Get started</p>
      <h2 id="cta-h">Try Ortres <span class="ac">today.</span></h2>
      <p class="csub">Free and open source. Sign in to the agents you already use and start working.</p>
      <div class="row">
        <a class="btn" href="#dl"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M8 2v9M4 7.5 8 11.5l4-4M3 14h10"/></svg>Download Ortres</a>
        <a class="btn ghost" href="#">Star on GitHub <span aria-hidden="true">↗</span></a>
      </div>
    </section>
  </div>
  <div class="fsky">
    <div class="view fscene" id="vFoot">
      <canvas class="vc" role="img" aria-label="A person on a cliff looking out at a rough sea at sunset, drawn in dots"></canvas>
      <canvas class="vg" aria-hidden="true"></canvas>
    </div>
    <div class="wrap fin">
      <div class="fgrid">
        <div class="fbrand">
          <a class="fword" href="#top" aria-label="Ortres, back to top"><svg class="mark" viewBox="0 0 15 15" aria-hidden="true"><g fill="currentColor"><circle cx="2.5" cy="2.5" r="2.3"/><circle cx="7.5" cy="2.5" r="1.8"/><circle cx="12.5" cy="2.5" r="1.2"/><circle cx="2.5" cy="7.5" r="1.8"/><circle cx="7.5" cy="7.5" r="1.2"/><circle cx="12.5" cy="7.5" r=".7"/><circle cx="2.5" cy="12.5" r="1.2"/><circle cx="7.5" cy="12.5" r=".7"/><circle cx="12.5" cy="12.5" r=".35"/></g></svg>Ortres</a>
          <p class="ftag">Open-source app for coding agents.</p>
          <div class="soc">
            <a href="#" aria-label="GitHub"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg></a>
            <a href="#" aria-label="X"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>
            <a href="#" aria-label="Discord"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.028C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.007.128 12.3 12.3 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.029 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.029zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg></a>
          </div>
        </div>
        <nav class="fcol" aria-label="Product"><h4>Product</h4><a href="#dl">Download</a><a href="#">Docs</a><a href="#">Changelog</a><a href="#">Roadmap</a></nav>
        <nav class="fcol" aria-label="Community"><h4>Community</h4><a href="#">GitHub</a><a href="#">Discord</a><a href="#">X</a><a href="#">Contributing</a></nav>
        <nav class="fcol" aria-label="Legal"><h4>Legal</h4><a href="#">MIT license</a><a href="#">Trademark</a><a href="#">Security</a><a href="#">Privacy</a></nav>
      </div>
      <div class="fmeta">
        <span>© 2026 Ortres · MIT</span>
        <span class="fhint">Touch the water</span>
        <span class="fact"><button id="replay" type="button">Replay intro</button><a href="#top">Back to top ↑</a></span>
      </div>
    </div>
    <div class="fspace" aria-hidden="true"></div>
  </div>
</footer>`;

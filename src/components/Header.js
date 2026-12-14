// Top bar: brand, section links, GitHub.
export const Header = () => `<header class="top">
  <div class="wrap nav">
    <a class="brand" href="#top" aria-label="Ortres, back to top"><svg class="mark" viewBox="0 0 15 15" aria-hidden="true"><g fill="currentColor"><circle cx="2.5" cy="2.5" r="2.3"/><circle cx="7.5" cy="2.5" r="1.8"/><circle cx="12.5" cy="2.5" r="1.2"/><circle cx="2.5" cy="7.5" r="1.8"/><circle cx="7.5" cy="7.5" r="1.2"/><circle cx="12.5" cy="7.5" r=".7"/><circle cx="2.5" cy="12.5" r="1.2"/><circle cx="7.5" cy="12.5" r=".7"/><circle cx="12.5" cy="12.5" r=".35"/></g></svg><b>ORTRES</b><span class="tagx">/ CODING AGENTS</span></a>
    <nav class="links" aria-label="Main"><a href="#how">How it works</a><a href="#agents">Agents</a><a href="#">Docs</a><a href="#">Changelog</a></nav>
    <div class="act"><a class="btn sm" href="#">GitHub <span aria-hidden="true">↗</span></a></div>
  </div>
</header>`;

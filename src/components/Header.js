// Floating top bar: brand on the left, a pill of section links in the middle (the section on screen is lit), GitHub
// and the download button on the right. It floats over every section, so each one can fill the screen.
const LINKS = [['top', 'Overview'], ['how', 'How it works'], ['agents', 'Agents'], ['get', 'Download']];

export const Header = () => `<header class="top">
  <a class="brand" href="#top" aria-label="Ortres, back to top"><svg class="mark" viewBox="0 0 15 15" aria-hidden="true"><g fill="currentColor"><circle cx="2.5" cy="2.5" r="2.3"/><circle cx="7.5" cy="2.5" r="1.8"/><circle cx="12.5" cy="2.5" r="1.2"/><circle cx="2.5" cy="7.5" r="1.8"/><circle cx="7.5" cy="7.5" r="1.2"/><circle cx="12.5" cy="7.5" r=".7"/><circle cx="2.5" cy="12.5" r="1.2"/><circle cx="7.5" cy="12.5" r=".7"/><circle cx="12.5" cy="12.5" r=".35"/></g></svg><b>ORTRES</b></a>
  <nav class="pill" aria-label="Main">${LINKS.map(([id, name]) => `<a href="#${id}" data-sec="${id}">${name}</a>`).join('')}</nav>
  <div class="act"><a class="ghb" href="#" aria-label="Ortres on GitHub"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg></a><a class="getb" href="#get">Get Ortres</a></div>
</header>`;

/** Lights the link of the section that fills the middle of the screen. */
export function initNav() {
  const links = [...document.querySelectorAll('.pill a')];
  const sec = new Map();
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => a.classList.toggle('on', a.dataset.sec === sec.get(e.target)));
  }), { rootMargin: '-50% 0px -50% 0px' });
  for (const a of links) {
    const el = document.getElementById(a.dataset.sec);
    const box = el?.closest('footer') ?? el;                // the whole footer, cliff scene included, counts as Download
    if (box) { sec.set(box, a.dataset.sec); io.observe(box); }
  }
}

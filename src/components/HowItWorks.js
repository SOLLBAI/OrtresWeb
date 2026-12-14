// 01 · How it works: a centred heading over three steps, with plenty of room around them.
const ICON = {
  install: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  agent: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
  anywhere: '<rect x="2" y="5" width="13" height="10" rx="1.5"/><path d="M1 19h15"/><rect x="18" y="8" width="5" height="12" rx="1.2"/>',
};

const STEPS = [
  ['install', 'Install', 'Download the app or paste one command.'],
  ['agent', 'Pick an agent', 'Use any agent CLI you already have.'],
  ['anywhere', 'Use it anywhere', 'Open your sessions from a browser or your phone.'],
];

const step = ([icon, title, text]) => `<article>
          <svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[icon]}</svg>
          <h3>${title}</h3><p>${text}</p>
        </article>`;

export const HowItWorks = () => `<section class="block how" id="how" aria-labelledby="how-h">
      <p class="lbl"><span class="num">01</span>How it works</p>
      <h2 id="how-h">Up and running <span class="dim">in a minute.</span></h2>
      <div class="steps">
        ${STEPS.map(step).join('\n        ')}
      </div>
    </section>`;

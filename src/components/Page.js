// The whole page, one component per section. vite.config.js renders it into index.html, so the HTML is static (no
// JavaScript needed to read it); components must not touch the DOM when imported.
import { IntroOverlay } from './IntroOverlay.js';
import { Header } from './Header.js';
import { Hero } from './Hero.js';
import { HowItWorks } from './HowItWorks.js';
import { Agents } from './Agents.js';
import { Footer } from './Footer.js';

export const Page = () => `${IntroOverlay()}

${Header()}

<main>
  ${Hero()}
  <div class="wrap">
    <div class="sec hatch" aria-hidden="true"></div>
    ${HowItWorks()}
    ${Agents()}
    <div class="sec hatch" aria-hidden="true"></div>
  </div>
</main>

${Footer()}
`;

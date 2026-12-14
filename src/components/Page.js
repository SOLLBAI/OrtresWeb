// The whole page, one component per section. vite.config.js renders it into index.html, so the HTML is static (no
// JavaScript needed to read it); components must not touch the DOM when imported.
import { IntroOverlay } from './IntroOverlay.js';
import { Header } from './Header.js';
import { Hero } from './Hero.js';
import { HowItWorks } from './HowItWorks.js';
import { Agents } from './Agents.js';
import { AppShot } from './AppShot.js';
import { Footer } from './Footer.js';

export const Page = () => `${IntroOverlay()}

${Header()}

<main>
  ${Hero()}
  <div class="wrap">
    ${AppShot()}
    ${HowItWorks()}
    ${Agents()}
  </div>
</main>

${Footer()}
`;

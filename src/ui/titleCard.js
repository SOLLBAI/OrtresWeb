// The slate between shots. Full motion: the name rises letter by letter out of soft focus, like a title
// pulled into focus on a lens. Calm: the slate fades in and out, nothing moves.
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { SHOTS } from '../content.js';
import { pad2 } from '../engine/math.js';
import { $ } from './dom.js';

gsap.registerPlugin(SplitText);
const OUT_AT = 1.3; // seconds into the timeline where the card starts to leave

export function createTitleCard(app) {
  const card = $('#card'), num = $('#card-num'), title = $('#card-title'), rule = $('#card-rule');
  let tl = null, split = null;

  function play(s) {
    tl?.kill();
    split?.revert();
    split = null;
    gsap.set([card, title], { clearProps: 'filter' });
    num.textContent = `Shot ${pad2(s + 1)} / ${pad2(SHOTS.length)}`;
    title.textContent = SHOTS[s].name;
    if (!app.full) {
      tl = gsap.timeline()
        .set([num, title], { y: 0, opacity: 1 }).set(rule, { scaleX: 1 })
        .fromTo(card, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'power1.out' })
        .fromTo(title, { filter: 'blur(6px)' }, { filter: 'blur(0px)', duration: 0.7, ease: 'power2.out' }, 0)
        .to(card, { autoAlpha: 0, duration: 0.4, ease: 'power1.in' }, 1.1);
      return;
    }
    split = SplitText.create(title, { type: 'chars' });
    tl = gsap.timeline()
      .set(card, { autoAlpha: 1 })
      .set(title, { y: 0, opacity: 1 })
      .fromTo(num, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'expo.out' }, 0)
      .fromTo(split.chars, { yPercent: 34, opacity: 0, filter: 'blur(12px)' },
        { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.95, ease: 'expo.out', stagger: 0.05 }, 0.05)
      .fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'expo.inOut' }, 0.08)
      .to(card, { autoAlpha: 0, filter: 'blur(6px)', duration: 0.45, ease: 'power2.in' }, OUT_AT);
  }

  return {
    play,
    /** How much of the card is showing, 0..1 (GSAP drives its inline opacity and visibility). */
    shown: () => (card.style.visibility === 'hidden' ? 0 : +(card.style.opacity || 0)),
    /** The card gives way as soon as the shot's copy arrives. */
    update(copyShown) {
      if (tl && tl.isActive() && copyShown > 0.3 && tl.time() < OUT_AT) tl.seek(OUT_AT);
    },
  };
}

// The SO-101 desktop arm in line art (Le Robot / so101 kit), shared across jobs.
// Two variants, both hardware-accurate enough to read as the real arm:
//   so101        the rigged arm from 2.1-robotics-as-de (g01b hook, g11b leader/
//                follower): draws its own <svg>, and the upper arm and forearm are
//                their own groups so they can be rotated with GSAP. Animate with
//                svgOrigin (never transformOrigin, graphics skill):
//                  #<id>-u  rotate about [91,188]   (shoulder)
//                  #<id>-f  rotate about [91,84]    (elbow)
//   so101Glyph   the compact fragment from 2.5-robotics-dq (g008 IDLE glyph): a
//                bare <g> you position/scale yourself, 140x112 nominal.
// Colours come in as F (the panel foreground) so a card flips ink/paper with its
// measured panel treatment; pass C.bg / C.ink from lib.mjs.
import { C } from "./lib.mjs";

export const so101 = (id, x, y, filled, F, sw = 4) => {
  const fill = filled ? F : C.bg, s = `stroke="${F}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  return `<svg style="position:absolute;left:${x}px;top:${y}px;overflow:visible" width="220" height="260" viewBox="0 0 220 260">
    <rect x="40" y="216" width="100" height="26" rx="6" fill="${fill}" ${s}/>
    <rect x="72" y="186" width="36" height="32" rx="6" fill="${fill}" ${s}/>
    <g id="${id}-u"><rect x="80" y="86" width="22" height="104" rx="8" fill="${fill}" ${s}/><circle cx="91" cy="188" r="10" fill="${C.bg}" ${s}/>
      <g id="${id}-f"><rect x="91" y="72" width="96" height="22" rx="8" fill="${fill}" ${s}/><circle cx="91" cy="84" r="10" fill="${C.bg}" ${s}/>
        <path d="M187,76 L206,66 M187,92 L206,100" fill="none" ${s}/></g></g></svg>`;
};

// A bare <g> fragment at (x,y); wrap in your own <svg> or <g transform>.
export const so101Glyph = (id, x, y, F, sw = 4) => {
  const s = `stroke="${F}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  return `<g id="${id}" transform="translate(${x},${y})">
    <rect x="20" y="96" width="60" height="16" rx="4" fill="none" ${s}/>
    <rect x="39" y="78" width="22" height="20" rx="4" fill="none" ${s}/>
    <g><rect x="44" y="26" width="13" height="62" rx="5" fill="none" ${s}/><circle cx="50" cy="86" r="6" fill="none" ${s}/>
      <g><rect x="50" y="17" width="58" height="13" rx="5" fill="none" ${s}/><circle cx="50" cy="24" r="6" fill="none" ${s}/>
        <path d="M108,19 L120,13 M108,29 L120,35" fill="none" ${s}/></g></g></g>`;
};

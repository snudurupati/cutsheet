// The FLATLAND world, one definition (f01-f04 takeovers). The recurring being
// from f01 returns in f02/f03/f04, the seal in x01, and a01/r01 use the arm kit.
// All strokes currentColor; paper colour comes from the wrapper.
// Paper-page takeover wrapper: caller sets position/left/top/width and the page
// class. ~1600x900 on the canvas per the standing rule.

export const paperPage = (id, w = 1600, h = 900, extra = "") =>
  `<div id="${id}-page" class="sheet" style="position:absolute;${extra}width:${w}px;height:${h}px;overflow:hidden">`+
  `<div id="${id}-ground" style="position:absolute;left:6%;right:6%;bottom:22%;height:0;border-top:5px solid currentColor"></div>`

// 2D folk, all standing on y=0 baseline in their own svg (caller positions the
// wrapper so the baseline sits on the ground line). viewBox includes only art.
export const folkTriangle = (id, s = 90) => `<svg id="${id}" viewBox="0 0 100 100" width="${s}" height="${s}"><path d="M50 12 L88 88 L12 88 Z" pathLength="1" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="58" r="3" fill="currentColor"/><circle cx="38" cy="70" r="3" fill="currentColor"/><circle cx="62" cy="70" r="3" fill="currentColor"/></svg>`;
export const folkSquare = (id, s = 90) => `<svg id="${id}" viewBox="0 0 100 100" width="${s}" height="${s}"><rect x="16" y="20" width="68" height="68" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><circle cx="38" cy="48" r="3" fill="currentColor"/><circle cx="62" cy="48" r="3" fill="currentColor"/><line x1="38" y1="68" x2="62" y2="68" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>`;
export const folkLine = (id, s = 90) => `<svg id="${id}" viewBox="0 0 100 100" width="${s}" height="${s}"><line x1="50" y1="12" x2="50" y2="88" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="34" r="3" fill="currentColor"/></svg>`;
export const houseSquare = (id, s = 120) => `<svg id="${id}" viewBox="0 0 120 110" width="${s}" height="${s * 110 / 120}"><rect x="18" y="44" width="84" height="60" fill="none" stroke="currentColor" stroke-width="5"/><path d="M10 46 L60 10 L110 46" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><rect x="50" y="70" width="20" height="34" fill="none" stroke="currentColor" stroke-width="4"/></svg>`;

// THE narrator: a modest stick 2D being (line with a head), slightly taller than
// the folk. id parts: -body (the line), -head, -armL/-armR, -eyes. Collapsing to
// a line = scaleX the whole svg to ~0.06 about its centre.
export const being2D = (id, h = 150) => `<svg id="${id}" viewBox="0 0 60 160" width="${h * 60 / 160}" height="${h}" style="overflow:visible">
  <g id="${id}-body">
    <line x1="30" y1="46" x2="30" y2="150" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
    <g id="${id}-armL"><line x1="30" y1="70" x2="10" y2="96" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g>
    <g id="${id}-armR"><line x1="30" y1="70" x2="50" y2="96" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g>
    <circle id="${id}-head" cx="30" cy="28" r="16" fill="none" stroke="currentColor" stroke-width="5"/>
    <circle id="${id}-eyeL" cx="24" cy="26" r="2.6" fill="currentColor"/>
    <circle id="${id}-eyeR" cx="36" cy="26" r="2.6" fill="currentColor"/>
  </g>
</svg>`;

// the sphere visitor: circle that grows from / shrinks to a point (crossing the
// plane). id parts: -sph (circle), -shadow (flattens as it lands).
export const sphere = (id, d = 260) => `<svg id="${id}" viewBox="-20 -20 ${d + 40} ${d + 60}" width="${d + 40}" height="${d + 80}" style="overflow:visible">
  <ellipse id="${id}-shadow" cx="${d / 2}" cy="${d + 16}" rx="${d * 0.42}" ry="9" fill="currentColor" opacity="0.18"/>
  <circle id="${id}-sph" cx="${d / 2}" cy="${d / 2}" r="${d / 2 - 8}" fill="none" stroke="currentColor" stroke-width="6"/>
  <path d="M ${d * 0.28} ${d * 0.36} a ${d * 0.22} ${d * 0.16} 0 0 1 ${d * 0.3} -${d * 0.05}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
</svg>`;

// confusion spiral over the being's head (f04)
export const spiral = (id, s = 84) => `<svg id="${id}" viewBox="0 0 100 100" width="${s}" height="${s}"><path d="M50 50 a6 6 0 0 1 10 4 a12 12 0 0 1 -20 6 a18 18 0 0 1 26 -14 a24 24 0 0 1 -30 24" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>`;

// wireframe cube cross-section frames: the flat being sees only what the slicing
// plane cuts: square -> triangle -> square. One svg, three polygons toggled.
export const crossSection = (id, s = 300) => `<svg id="${id}" viewBox="0 0 300 300" width="${s}" height="${s}">
  <g id="${id}-cube" fill="none" stroke="currentColor" stroke-width="4">
    <rect x="70" y="70" width="140" height="140"/>
    <rect x="110" y="30" width="140" height="140" stroke-dasharray="10 8"/>
    <line x1="70" y1="70" x2="110" y2="30"/><line x1="210" y1="70" x2="250" y2="30"/>
    <line x1="70" y1="210" x2="110" y2="170"/><line x1="210" y1="210" x2="250" y2="170"/>
  </g>
  <polygon id="${id}-sq" points="80,90 220,90 220,230 80,230" fill="currentColor" opacity="0"/>
  <polygon id="${id}-tri" points="150,80 230,230 70,230" fill="currentColor" opacity="0"/>
  <line id="${id}-plane" x1="20" y1="160" x2="280" y2="160" stroke="currentColor" stroke-width="6" stroke-dasharray="14 10"/>
</svg>`;

// the node-graph transformer block (f04 reveal): a chain of nodes with one node
// marked (the being becomes a node). id: -nodeA/B/C/D chain, -edge links, -me.
export const nodeGraph = (id, w = 900) => {
  const ys = [150, 150, 150, 150];
  const xs = [90, 330, 570, 810];
  let g = "";
  for (let i = 0; i < 3; i++)
    g += `<line class="dr" id="${id}-e${i}" x1="${xs[i] + 34}" y1="${ys[i]}" x2="${xs[i + 1] - 34}" y2="${ys[i + 1]}" stroke="currentColor" stroke-width="5" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`;
  for (let i = 0; i < 4; i++)
    g += `<circle id="${id}-n${i}" cx="${xs[i]}" cy="${ys[i]}" r="30" fill="none" stroke="currentColor" stroke-width="5"/>`;
  g += `<circle id="${id}-me" cx="${xs[2]}" cy="${ys[2]}" r="30" fill="currentColor" opacity="0"/>`;
  g += `<rect x="40" y="96" width="140" height="108" rx="10" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="8 8" opacity="0.6"/>`;
  g += `<rect x="520" y="96" width="140" height="108" rx="10" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="8 8" opacity="0.6"/>`;
  return `<svg id="${id}" viewBox="0 0 900 300" width="${w}" height="${w * 300 / 900}">${g}</svg>`;
};

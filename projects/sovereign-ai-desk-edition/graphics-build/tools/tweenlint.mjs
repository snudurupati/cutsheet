// tweenlint: catch the two mechanical failure classes the composition review
// kept finding on frames (2026-12-30): a tween writing strokeDashoffset on an id
// that does not exist (element stays hidden / never turns accent), and a .dr /
// .pl element no tween writes (the tail() safety net force-reveals it at t=0:
// an orphan dot, a dash that appears before its cue). Both are invisible to
// hyperframes check, which validates structure, not wiring.
//
// Static analysis only: selectors in the emitted js are JSON.stringify'd string
// literals in tl.to/fromTo/from/call position. Descendant selectors ("#cyl path")
// resolve against the nearest preceding id; we resolve one level, which covers
// every kit() helper output.
import { readFileSync, readdirSync, existsSync } from "node:fs";

const only = process.argv[2]; // comma list or all
const ids = readdirSync("parts").filter(d => /^g\d+$/.test(d))
  .filter(d => !only || ("," + only + ",").includes("," + d + ","));
let bad = 0;
for (const id of ids) {
  const f = `parts/${id}/index.html`;
  if (!existsSync(f)) { console.log(`${id}: MISSING`); bad++; continue; }
  const h = readFileSync(f, "utf8");
  const allIds = new Set([...h.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
  // selectors: every "..." first argument of tl.to/fromTo/from
  const sels = [...h.matchAll(/tl\.(?:to|fromTo|from)\("((?:[^"\\\n]|\\.)*)"/g)]
    .map(m => m[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\"));
  const written = new Set(); // ids a tween touches
  for (const s of sels) {
    if (typeof s !== "string") continue;
    for (const piece of s.split(",")) {
      const p = piece.trim();
      let m = p.match(/^#([A-Za-z0-9_-]+)/);
      if (m) { written.add(m[1]); continue; }
      // descendant or class selector under an id: "#cyl path", "#rows .r"
      m = p.match(/^#([A-Za-z0-9_-]+)\s/);
      if (m) { written.add(m[1]); continue; }
      // element selectors ("path", "rect") from kit draw on a group: attribute
      // form [id=x] too
      m = p.match(/^\[id=([^\]]+)\]/);
      if (m) { written.add(m[1]); continue; }
    }
  }
  // (a) tween targets that do not exist (only #id form can be checked)
  const ghosts = [...written].filter(i => !allIds.has(i));
  // (b) .dr/.pl elements never written: the net will force-reveal them
  const drawables = [...h.matchAll(/<(path|rect|circle)[^>]*class="[^"]*\b(dr|pl)\b[^"]*"[^>]*?(?:id="([^"]+)")?[^>]*>/g)];
  const orphanEls = [];
  for (const m of drawables) {
    const el = m[0];
    const idm = el.match(/id="([^"]+)"/);
    const eid = idm ? idm[1] : null;
    // inside a group whose id is drawn as a descendant selector? check svg wrapper ids
    const drawn = eid && [...sels].some(s => typeof s === "string" && s.includes(eid));
    const inGroup = [...sels].some(s => typeof s === "string" && /^#[A-Za-z0-9_-]+\s/.test(s));
    if (!drawn && !inGroup) orphanEls.push(eid || el.slice(0, 90));
  }
  if (ghosts.length || orphanEls.length) {
    bad++;
    if (ghosts.length) console.log(`${id}: GHOST tween targets: ${ghosts.join(", ")}`);
    if (orphanEls.length) console.log(`${id}: NET-FORCED .dr (no tween): ${orphanEls.slice(0, 8).join(" | ")}${orphanEls.length > 8 ? ` (+${orphanEls.length - 8} more)` : ""}`);
  }
}
console.log(bad ? `\n${bad}/${ids.length} parts flagged` : "\nall clean");

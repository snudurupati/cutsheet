// geomlint: degenerate geometry that the composition review kept flagging as
// "stray dot / stray dash / floating fragment" (2026-12-30). A path whose real
// length is ~0 draws only its round linecap: a dot. A rect with height 0 that
// is never tweened is a dash that never grows. A fill="null" circle is an
// authoring typo. All invisible to hyperframes check.
import { readFileSync, readdirSync } from "node:fs";
const ids = readdirSync("parts").filter(d => /^g\d+$/.test(d));
let bad = 0;
for (const id of ids) {
  const h = readFileSync(`parts/${id}/index.html`, "utf8");
  const hits = [];
  for (const m of h.matchAll(/<path[^>]*\bd="([^"]+)"[^>]*>/g)) {
    const d = m[1];
    // collect coordinate pairs in path order across command letters
    const nums = [...d.matchAll(/-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?/g)]
      .map(s => s[0].split(",").map(Number));
    let L = 0;
    for (let i = 1; i < nums.length; i++)
      L += Math.hypot(nums[i][0] - nums[i - 1][0], nums[i][1] - nums[i - 1][1]);
    // single pair = a lone point (never drawable); two identical = cap dot
    const dots = [...d.matchAll(/M(-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?)\s+L\1(?![\d.,-])/g)];
    if (nums.length < 2 || L < 2 || dots.length) hits.push(`ZERO-LEN path (${L.toFixed(1)}): ${d.slice(0, 70)}`);
  }
  for (const m of h.matchAll(/<(circle|rect)[^>]*>/g)) {
    const el = m[0];
    if (/fill="(null|undefined)"/.test(el)) hits.push("BAD fill: " + el.slice(0, 90));
    if (el.startsWith("<circle")) { const r = +(el.match(/r="([^"]+)"/) || [0, 1])[1]; if (r <= 0) hits.push("r<=0: " + el.slice(0, 90)); }
    else {
      const w = +(el.match(/width="([^"]+)"/) || [0, 1])[1], ht = +(el.match(/height="([^"]+)"/) || [0, 1])[1];
      const idm = el.match(/id="([^"]+)"/);
      // a zero w/h rect is legitimate IFF a tween grows it (bar/leader fills).
      // Un-grown, it is a hairline dash: the "stray -" the reviewers kept finding.
      if ((w <= 0 || ht <= 0) && idm && !h.includes(`#${idm[1]}`))
        hits.push(`STATIC zero rect (never tweened): ${el.slice(0, 90)} (id ${idm[1]})`);
      else if ((w <= 0 || ht <= 0) && !idm)
        hits.push(`zero rect, no id: ${el.slice(0, 90)}`);
    }
  }
  if (hits.length) { bad++; console.log(id + ":\n  " + hits.join("\n  ")); }
}
console.log(bad ? `\n${bad}/${ids.length} parts flagged` : "\nall clean");

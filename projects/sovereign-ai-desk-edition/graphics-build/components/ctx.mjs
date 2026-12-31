// The scene contract. Every scenes/bNN.mjs module imports its whole vocabulary
// from here and exports SCENES = { gNNN: (D) => ({ body, js, assets }) }.
// D is the part length in seconds (whole frames, from the cutsheet); all times
// in js are RELATIVE to the part start. q(id,k) pulls the kth validated cue.
import { readFileSync } from "node:fs";
import { C, struck, strikeIn, wipeUp, wipeDown, exitAt, GRAIN_HTML, grainJS, span as _libspan } from "./lib.mjs";
import { humanoid, humArm, humHand, humReach, humWalk, humWalkEnd, humIdle, HUM } from "./hum.mjs";
import * as K from "./kit.mjs";

export const CS = JSON.parse(readFileSync("cutsheet.json", "utf8"));
export const CAP = JSON.parse(readFileSync("capture/captures.json", "utf8"));
export const PART = Object.fromEntries(CS.parts.map(p => [p.id, p]));
const SCENE = CAP.scenes.reduce((m, s) => (m[s.id] = s, m), {});
export { C, K, struck, strikeIn, wipeUp, wipeDown, exitAt, GRAIN_HTML, grainJS,
         humanoid, humArm, humHand, humReach, humWalk, humWalkEnd, humIdle, HUM };
export const INK = K.INK, BG = K.BG, RULE = K.RULE, ACC = K.ACC, ACCS = K.ACCS, MUT = K.MUT;

export const q = (id, k) => { const p = PART[id]; return +(p.cues[Math.min(k, p.cues.length - 1)][0] - p.start).toFixed(3); };
export const qe = (id, k) => { const p = PART[id]; return +(p.cues[Math.min(k, p.cues.length - 1)][1] - p.start).toFixed(3); };
export const last = id => PART[id].cues.length - 1;
export const capture = sid => SCENE[sid];

// capture cmds -> terminal line objects for K.terminal
export const capLines = (sid, opts = {}) => (SCENE[sid]?.cmds || []).flatMap((c, i) => [
  { text: (opts.prompt ?? "virinchi@spark:~$ ") + c.cmd, t: (opts.t0 ?? 0.4) + i * (opts.step ?? 1.4), type: 0.7, ...(opts.map ? opts.map(c, i) : {}) },
  ...String(c.out).replace(/\n+$/, "").split("\n").slice(0, opts.maxOut ?? 24)
      .map((ln, j) => ({ text: ln, t: (opts.t0 ?? 0.4) + i * (opts.step ?? 1.4) + 0.8 + j * 0.05, dim: !opts.outHi }))
]);
// the same lines but keyed so a later tween can highlight one (returns [lines, idOf])
export const capLinesKeyed = (sid, opts = {}) => {
  let n = 0; const ids = {};
  const lines = [];
  (SCENE[sid]?.cmds || []).forEach((c, i) => {
    const cid = `${sid}-c${i}`.replace(/-/g, "_");
    lines.push({ text: (opts.prompt ?? "virinchi@spark:~$ ") + c.cmd, t: (opts.t0 ?? 0.4) + i * (opts.step ?? 1.4), type: 0.7, ...(opts.map ? opts.map(c, i) : {}) });
    String(c.out).replace(/\n+$/, "").split("\n").slice(0, opts.maxOut ?? 24).forEach((ln, j) => {
      lines.push({ text: ln, t: (opts.t0 ?? 0.4) + i * (opts.step ?? 1.4) + 0.8 + j * 0.05, dim: !opts.outHi });
      ids[i] = ids[i] || [];
      ids[i].push(lines.length - 1);
    });
  });
  return { lines, ids };   // ids[i] = line indices of output of cmd i (index by the -l<k> suffix K.terminal assigns)
};

// paper card shell (sheet treatment from lib CSS) as an empty positioned box
export const sheet = (id, x, y, w, h, extra = "") =>
  K.el(id, `left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}`, "");
// full-bleed paper + grain for takeovers
export const paper = () => `<div style="position:absolute;inset:0;background:${BG}"></div>` + GRAIN_HTML;
// the honest tag every rendered/replay surface carries (PLAN Rendered-UI rule)
export const renderedTag = (id, css) => K.tagChip(id, css, "rendered");
// (id, where, css): where names the captures.json source, css positions the chip.
// Callers throughout the job pass (id, where, css); this order is the contract.
// "real" is prefixed HERE, so call sites pass the source alone: four sites passed
// "real ufw status" and the chip rendered "REAL REAL UFW STATUS" (review 2026-12-30).
export const realTag = (id, where, css) => K.tagChip(id, css,
  where ? `real ${String(where).replace(/^real\s+/i, "")}` : "real capture");
// two-column contrast scaffolding: equal weight is structural, not a style note
export const contrastSplit = () => `<div style="position:absolute;left:958px;top:130px;width:4px;height:820px;background:${RULE}"></div>`;
// one stat row with a struck word (recurring strike vocabulary)
export const statLine = (id, css, text, fs = 34, col = INK) =>
  K.span(id, `font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:${fs}px;color:${col};white-space:nowrap;${css}`, text);
export { _libspan };

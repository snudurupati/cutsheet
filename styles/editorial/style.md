# editorial — creative direction

> **Authority.** `style.json` is authoritative for **whether** — every constraint, limit, allowed
> value and on/off decision is a key in that file. This file is authoritative for **how** — the
> mechanics, anatomy, geometry and pacing of the things `style.json` permits.
>
> Do not write a constraint in this file. No "never", "always", "only", "must" about *whether*
> something is allowed — those belong in `style.json` and nowhere else. Describing a mechanic
> ("the chip wipes up, never dissolves") is fine; that is how, not whether.
>
> **If the two files disagree, that is a bug in the style, not a decision to make.** Stop, report the
> contradiction, and ask. Resolving it silently — in either direction — is how a wrong edit gets
> made while claiming the style file called for it. This rule exists because exactly that happened
> on 2026-08-18: prose said long form "never reframes" while this same file specified long-form PiP
> geometry, and the prose line was used to strip a requested picture-in-picture out of an edit.
>
> `check_style.py` enforces the first half of this mechanically. Run it after editing either file.

The bar for this file: you should be able to make a new video in this style from this file alone,
without ever rewatching a reference. If it reads like a mood board full of adjectives, it is not done.

Colours are always tokens (`$bg`, `$rule`, `$accent`, `$accent-soft`, `$ink`, `$muted`) resolved from
`brand.md`. Never a hex value in this file.

## What this style is for

Talking-head explainer built out of a clean editorial grid: a lot of face, a little type, and
graphics that show rather than tell. Long form is the primary format (`primaryFormat`), authored on
a 1920×1080 canvas and delivered at whatever `delivery` says. It leans on full-frame takeovers,
lower thirds, and reframes expressed as named scenes — `panel` for content beside the face, `demo`
for a screen recording with the face inset. Short form runs the same scene vocabulary with the
reframe and caption behaviour `style.json` specifies for it, and is cut down from the long-form base
rather than edited separately.

Palette is light: paper `$bg` with near-black `$ink`, so graphics read as printed editorial rather
than as a dark dashboard. Type is one family, Satoshi, with weight doing all the work — 900 for
headlines, 700 for chips and captions, 500 for support.

## Scene vocabulary

Fifteen scene types in two groups. The first seven carry the video's layout: where the face sits and
what shares the frame with it. The last eight carry its ideas, and their anatomy is below the table.
Every beat in a cut sheet is one of these, by name.

| Name | What it is | When it runs |
|------|-----------|--------------|
| `head` | Full-frame face, no overlay. | Default. Connective tissue, asides, emotional delivery. |
| `chip` | Face full-frame with a small label under the chin. | Naming a thing, a section marker. |
| `panel` | Face reframed to picture-in-picture, content beside it. | Stats, lists, comparisons, screenshots that need the face for reaction. |
| `takeover` | Content fills the frame, face gone. | A screen recording or diagram that needs every pixel. |
| `push` | Face full-frame with a slow camera move on it. | Payoff lines, the hook, the last line before a turn. |
| `slot` | A shot B-roll clip fills the frame. Never AI-generated (2026-10-16). | A beat with no real footage. |
| `demo` | A screen recording fills the frame with the face inset in a corner. | A live demo or walkthrough that needs every pixel *and* the speaker's presence. |
| `analogy` | A drawn object built in movements, line art on the full frame. | The speaker reaches for a comparison: "imagine", "think of it as", "it's basically a". |
| `contrast` | Split frame, two states side by side, both still visible at the end. | "the difference between", "instead of", "it used to be, now it". |
| `loop` | A closed circuit or path, one node lit at a time, a dot travelling between. | A cycle, a chain of consequences, a fork, a route from A to B. |
| `strike-list` | Rows that land on their cues and get struck through as they are dismissed. | A counted list, or an absence: what a thing cannot see or is not given. |
| `self-demonstrating` | The graphic performs the thing being described. | The speaker points at the screen and refers to what is on it. |
| `map` | A node diagram of the video's territory, planted once and returned to with its state changed. | The speaker places the subject among its neighbours ("not the same as X, Y or Z"), or a journey across a field. |
| `lens` | One node of a `map` opens into a circle of detail while the map stays around it. | The speaker zooms into one part of something already on screen ("a single moment in a robot's life"). |
| `unit-dots` | A count drawn as a field of identical dots with a key; the small number lit as a cluster. | A number compared against another ("80,000, up from 1,100"). |

Rhythm: `head` is the floor and everything returns to it. Never more than two consecutive non-`head`
scenes without a `head` beat between them, except inside one continuous `panel` run (see below).

## Anatomy of the five drawn scenes

These five carry the video's ideas. The seven above carry its layout. A cut sheet built only from
the layout scenes is a video where every graphic is the words being spoken in a nicer font, which is
what job1 shipped: eighteen parts, eighteen type cards.

`styles/scan_concepts.py` reads the cut transcript and proposes which beats these belong on. It
finds the beat and names the shape. The object itself is a human choice, offered as two or three
candidates rather than assumed.

### `analogy`

The centrepiece scene, and the one worth the most. Full frame on `$bg` with the 1px `$rule` grid at
6% and the `$accent-soft` radial at 8%, so it reads as a page rather than a slide.

One object, drawn as line art, 2px `$ink` strokes. It builds in **movements**, each keyed to a
spoken cue, and the movements are the argument: the first establishes the thing, the second changes
it. Where the analogy is a comparison, both states hold on screen together at the end, so the
contrast is the frame rather than a memory of the previous shot.

Labels are display 700 at 34px in `$muted`, set beside the object, not on it. Exactly one `$accent`
element across the whole scene, usually the part being added in the current movement.

Between cues the connecting lines pulse slowly, so a sixty second scene keeps moving without
anything new arriving. This is the shape g008 took on 02-first-agent: a brain in a jar wired to a
terminal, then the same jar growing limbs, a spine and a document, side by side by the end.

The registry has the drawing mechanic ready: `whiteboard-ink` draws one measured stroke at a time
with a pen nib following the active tip and takes multi-stroke SVG paths, with `data-ink=accent`
riding the accent token. `svg-stroke-trace` and `hw-pipeline` cover the simpler cases.

### `contrast`

A vertical hairline `$rule` divides the frame. The old state occupies the left, the new state the
right, and the divider draws down first over 0.5s so the split exists before either side fills it.

The two sides use the **same** object at the same scale, changed rather than replaced. A before and
after built from two different pictures reads as two cards, and the viewer compares the layouts
instead of the content. Where the beat is temporal ("it used to be, now it is"), the object morphs
across the divider rather than cutting.

One `$accent` element, on the side being argued for.

### `loop`

Nodes on a closed circuit: a ring for a cycle, a line with a fork for a branch, a path for a
journey. The circuit draws in over about 1.2s on the cue that names it, then each node lifts to
`$accent` as it is narrated and drops back to `$muted` when the speaker moves on, so exactly one
node is accent at a time and the one-accent-per-scene rule holds without special-casing.

A dot travels the circuit continuously between highlights. That is what lets this scene sit under an
eighty second beat, as g009 did, without a frozen frame.

A `loop` introduced early and paid off later is worth more than two unrelated diagrams: g003 set up
the copy-paste circuit with a human in it, and g009 returned to the same shape with the human gone.
Reuse the geometry deliberately when the script makes the same move.

### `strike-list`

Rows in the left column, each clip-mask wiping up 0.35s `power3.out` **on its own spoken cue**,
accumulating rather than replacing. Row label display 700 at 34px `$ink`, optional sub-line caption
500 at 24px `$muted`.

For an absence beat, a 2px `$muted` strike draws across each row 0.3s after it lands. The strike is
the content: the beat is about what is missing, so the rows arrive in order to be crossed out.

One `$accent` element for the whole stack, on the header rule, not one per row.

### `self-demonstrating`

The graphic does the thing the line describes. It earns its place when the speaker refers to the
screen directly, and it fails badly when forced, so it stays rare.

Anchor it to a measured point in the real frame, not to a zone: g005 measured the fingertip at
x415 y775 and started an `$accent` dot there before travelling it up into the card. The travelling
element and the final accent rule are one element throughout, which keeps a flourish inside the
one-accent budget.

## Anatomy of `map`, `lens` and `unit-dots` (2026-10-25)

Taken from a reference explainer and proven on motion-techniques-poc, a re-graphicking of the first
5:27 of 01-robotics-as-de. All three live in a card in the left column (700x540 at x 48, y 96 on the
01 framing) over live face, so the lightReinforced panel and card edge apply as for any card. Worked
code: `projects/motion-techniques-poc/graphics-build/build.mjs`.

### `map`

Four or five nodes, each a 15px-radius circle with a 3.5px `$muted` ring, joined by 3px `$rule`
edges. The subject's node is the one `$accent`; the others fill `$ink` when lit. Labels are display
700 at 22px, tracked caps 0.14em, on a `$bg` backing (3px 12px padding, 8px radius) so an edge or a
travelling dot passes behind the letters rather than across them. Each label sits on the side of
its node that no edge enters: on 01, ENTERPRISE left of its node, WEB TEXT above, the other two below.
Edges stop 22px short of each node.

The first frame shows the whole map unlit: dashed `$rule` placeholders where the nodes will be, so
the card reads as a map waiting to fill rather than an empty card. Each node lights on its spoken
name (pop in 0.35s, `back.out`, label rising 14px). Relationships named in the speech get a mark on
their edge: on 01, a 38px `≠` disc on each edge into ROBOTICS as he says "not the same as the
enterprise, the web text, industrial IoT".

Three dots travel each lit edge continuously (one every third of a 2.4s period), which is what keeps
a 60s map alive between cues.

The point of the scene is the return. The second visit uses the same geometry with the state
changed: on 01 the same four nodes came back with a 13-tick path drawn from ENTERPRISE to ROBOTICS
for the 13-week series, the three topics lighting segments of it on their cues. Two visits is the
proven count; plan the first visit as a setup and the second as its payoff.

### `lens`

A `map` node grows into a 330px circle, 6px white border and the card shadow, centred where it
covers the fewest labels. The open is 0.8s `power3.inOut` from the node's own position at 8% scale,
starting 0.3s before the cue word so it is visibly opening as the word lands. The map dims to 45%
behind it. The node it came from stays visible outside the circle, joined to the rim by a 3px `$ink`
leader; labels and edge marks the circle covers fade while it is open and return when it closes.

Content is in the lens from its first frame: on 01, the five sensor streams already ticking faintly
at 30% while he says "highly multimodal". The detail then builds on top (see step-build below). A
dashed `$rule` ring inside the rim turns 90 degrees across the whole open span. To close, the
contents fade over 0.2s first, then the circle shrinks back into its node over 1.0s `sine.inOut`
and the map returns to full strength.

### `unit-dots`

One dot per unit, 4.5px radius on a 15px pitch, in a grid that sweeps in left to right (clip-path,
1.0s) just after the big number's count-up lands on its cue. A key sits under the grid in 24px
`$muted`: a dot, then "= 100 datasets". The comparison is the beat: on the smaller number, every dot
but the small count drops to 14% and the small count turns `$accent` as a compact block at the top
left (on 01, 11 dots as a 4x3 block less one), with its label in `$accent` 26px at the right. That
contrast holds until the next number. While it holds, the cluster breathes (scale 1.00 to 1.12,
1.6s cycle), and before it a soft `$bg` light band crosses the grid every 2.2s, so the card is
never a still.

When the next figure arrives, the dot block leaves the card (slides up out of a clipping card,
0.5s) and the new figure takes the space at full size.

### Cards that build in steps

A card whose content is a list of parts builds one part per spoken cue into a container that fills
as they land: on 01, CAMERA FRAMES, JOINTS, COMMANDS, TIMESTAMP as 20px `$ink` chips, one per word,
inside a `$rule` outline whose clip-path grows down to each new chip. Parts land with a 0.3s
`power3.out` from 70% scale. When the parts then turn into something else (the chips unspooling
into five streams), they fade as the new form arrives in the same place.

## On trial: three techniques for one more video

Each worked once on motion-techniques-poc. `style.json` `graphics.trial` holds whether each is on.
Use them on the next video and promote or drop each after that.

**A recurring motif.** One drawn object introduced in a head beat and paid off later in a changed
state. On 01 it was a stream line with ticks: five sensor streams out of sync in the lens, then the
same five snapping into step on "dissect the data" with an `$accent` playhead drawing top to bottom.
It reads only as one object with one silhouette; five related shapes did not read as a return.

**A drawn marker for the speaker.** An `$ink` teardrop pin (30x46) with a "you" label in 24px 900
on a paper backing lands on the data on its cue (0.45s `bounce.out`) and travels onto a point (0.6s
`power2.inOut`), arriving at least 1.2s before the card leaves. A photo of the speaker belongs only
where the real face is off screen.

**A running headline.** Off by default. If the human asks for it: tracked caps, display 700 at 20px,
`$muted` on a slim pill above the card (x 48, y 16), one line per section that only accumulates
(" · "), entering on its section's first cue. The keyword lights to `$ink` with a 2px `$ink`
underline drawing under it on its cue. It stays off takeovers and off cards that label themselves.

## The hook is a drawn object, not a card

The first three seconds are where the audience decides. The hook used to spend them on the same card
anatomy the video uses a dozen more times, and "open on motion" did not fix that: a headline that
animates in is still a headline.

**The hook is a drawn object that performs something.** It is never a type card, and it never sets
the spoken hook line as on-screen type. The viewer hears the question already; repeating it in
Satoshi Black adds nothing and spends the one moment they are deciding.

- **Take the video's own subject and put it under load.** The object is whatever the video is
  actually about, drawn as line art, then pushed until it strains, jams, stalls or fails. That
  failure is the hook: it poses the question the video answers, without stating it.
- **Prefer a humanoid doing the thing.** Ruled by the human 2026-12-10 (2.6-first-act, permanent;
  the knob is `hook.humanoidPreferred`). The ruling, verbatim:
  "to the extent possible always use a humanoid for the hook, always, even if the opener doesn't demand it." A humanoid carries intent and stakes a machine part cannot, and it rhymes with the
  talking head who is telling the story. When the video's subject is a tool or an object, the
  humanoid *performs the relationship* with it rather than the tool being drawn alone: a figure
  wrestling the jammed pipe, not just the pipe. A robot arm is a machine, not a humanoid. Offer the
  humanoid as the recommended candidate; the human still chooses.
- **Frame 1 already carries movement, and the drawn object lands on the first clause break.** A
  static opening frame is a frame people leave on, so the video opens on the face with a slow `push`
  from frame 1. The drawn object then enters on the first clause break after the opening words
  ("AI hallucinates / **because** it doesn't understand...", 2.0s on 04-lightweight-ontology), not on
  frame 0. Resolved 2026-09-23 by the human: a graphic on frame 0 sat over an awkward first frame of a
  talking-head cut and landed before the viewer had heard what it was about.
- **The object is chosen by the human**, offered as two or three candidates the way `rough-cut`
  offers three hook lines. What is *not* a choice is whether the hook is drawn.
- **Where the object recurs later, the hook is its first, unresolved appearance.** Its return is
  then a payoff rather than an introduction, and it costs nothing because the object already exists.
- **The animation runs underneath the first spoken line.** Holding the audio for a graphic trades
  the thing people came for against decoration.
- **A logo sting or a channel bumper is the opposite of this**: those delay the content instead of
  delivering it faster.
- The only type allowed is a small eyebrow label, and even that is optional.

Worked example, job1, 2026-09-07, "the pipe that chokes". One clean pipe, one feed, data flowing
through it evenly. A second feed joins, a different shape, still flowing. A third and fourth crash
in, shapes mismatched, and the junction jams with everything backing up behind it. The video's
thesis is "data analytics is not software engineering, it depends on external context", and the hook
shows exactly that without a word of it on screen. Two alternatives were mocked and offered: a
strike-list of job titles where the strike stalls on DATA ENGINEER, and an autocomplete that tries
to replace the job title and gives up.

## Transitions — the mechanic at every boundary

| Boundary | Mechanic |
|----------|----------|
| `head` → `head` | Hard cut on the breath. No dissolve, ever. |
| `head` → `chip` | Chip wipes up from behind the lower edge, 0.35s, `power3.out`. Face untouched. |
| `head` → `panel` | Face reframes to PiP over 0.5s `power2.inOut`; content enters 0.4s **after** the reframe settles. |
| `panel` → `panel` | Face stays in PiP. Only the content swaps: outgoing clip-masks out left, incoming clip-masks in right, 0.3s, no gap. |
| `panel` → `head` | Content leaves first (0.3s), face returns to full frame over 0.5s `power2.inOut`. |
| `head` → `takeover` | Hard cut to the takeover. No transition — the cut is the transition. |
| `takeover` → `head` | Hard cut back. |
| `push` in/out | No boundary treatment. The move itself is the transition. |
| Any → `slot` | Hard cut in, hard cut out. B-roll never dissolves. |
| `head` → `demo` | Hard cut to the screen. Face inset scales in from 0.92 with opacity 0→1 over 0.5s `power2.inOut`, starting 0.3s after the cut. |
| `demo` → `head` | Face inset scales out to 0.92 and fades over 0.35s, then hard cut back to full frame. |
| `demo` corner change | Face inset **slides** between corners over 0.6s with a smoothstep ease. Never a single-frame jump. |

A corner change is a *move*, and a move has to be seen to happen. This used to read "jump
position on an existing cut boundary so the move is invisible", which fails twice: a demo
scene is one continuous screen recording, so there is usually no cut to hide behind, and an
inset that changes side in one frame reads as a glitch rather than a move, because nothing
else in the frame changed with it.

**The one-entry rule.** The picture-in-picture enters once per graphics run and everything between
entries chains inside it. Bouncing full frame → PiP → full frame → PiP is the single most
amateur-looking thing an AI editor does. Hard cuts between panel *contents* are fine; a full-screen
bounce never is.

## Picture-in-picture geometry (exact)

Long form, 1920×1080 frame:

- Face wrapper: `width 648px, height 648px, left 96px, top 216px`, radius `24px`, 1px `$rule` border.
- Content column: `left 816px, width 1008px`, vertically centred in the 1080 frame, `72px` gutter.
- The video inside the wrapper is **never transformed**. The wrapper crops it (`overflow: hidden`)
  and the wrapper's `left/top/width/height` animate. A transform on a `<video>` renders as nothing.

`demo` scene inset — long form, 1920×1080 canvas (double every value at 3840×2160 delivery):

- Screen recording fills the frame. It is the content; nothing crops it.
- Face inset: `width 480px, height 480px, left 1368px, top 528px` — bottom-right, 72px margins.
  Radius `24px`, 1px `$rule` border, `0 8px 32px rgba(0,0,0,0.35)` shadow.
- The face is cropped square by its wrapper, never transformed. Composite it with FFmpeg geometry
  rather than a browser segment: it is pure geometry for minutes at a time, and round-tripping that
  much footage through a headless render costs ~3% luma on every frame of it.
- The inset enters once and leaves once, exactly like `panel`. No bouncing.
- It **may move to the opposite corner, to the top-right, or fade out entirely**, for a span where the screen
  content needs the space: a slide whose columns are building, or a diagram using the whole
  frame. A fade uses the same enter and exit mechanic. A corner change **slides** over 0.6s
  with a smoothstep ease (see Transitions), so the move is seen to happen rather than
  teleporting on a cut. The one-entry rule is about the frame changing between full and
  picture-in-picture; here the frame is unchanged and only the inset moves, so that rule is
  not the one in play. `style.json` carries the permission.
- **Top-right** (added 2026-09-29, 05-agent-swarm): for an editor showing a full-width,
  word-wrapped document, where both bottom corners cover text being read. It sits on the tab
  and title chrome. Prefer it over hiding when the speaker's reactions carry the beat: on
  05-agent-swarm the human kept their face on screen through the agents' negotiation for exactly
  that reason.

Short form, 1080×1920 frame:

- Content occupies `y 260 → 940`. Face wrapper occupies `y 980 → 1620`, full width inset `60px`.
- Nothing readable ever enters `y < 200` or `y > 1620`.

## Graphic zones — where things can go in this setup

**The narrator sits on the left; all face-time graphics go on the right.** Ruled by the human on
2026-12-10, permanent, on 2.6-first-act: "this video and all future videos will have the narrator
on the left, so all graphics need to be on the right. This is a consistent mistake in all past
videos." The knob is `graphics.narratorSide` plus `graphicsLandOppositeNarrator`, and the
placement is a measured gate: check_parts fails any part whose ink bbox crosses the narrator's
columns at that job's subject edge. Demo scenes are the exception: the screen is the content there
and the face is the inset, so chips and insets are placed clear of both, per measurement.

| Zone | Canvas box | Use |
|------|-----------|-----|
| Right column | `x 1020 → 1824`, `y 100 → 980` | Side cards, stats, stacks, quote cards. The full-height negative space opposite the narrator. |
| Lower band | `x 96 → 1824`, `y 720 → 972` | Full-width strips only; hero type never. The chin sits between `y 710` and `y 820` depending on posture. |
| Hero right | `x 1020 → 1824`, `y 300 → 940` | Title, hook and verdict cards. The narrator-opposite wall, clear of the face entirely. |
| Top band | `x 720 → 1824`, `y 60 → 280` | Pipeline diagrams and horizontal node rows, on the narrator-opposite half. |

**These boxes are a fallback and a shape reference. They are not the numbers to build against.**
Zones are measured PER JOB into `graphics-build/zones.json` with `styles/measure_zones.py`, and that
file is authoritative. Two jobs proved why, from opposite directions. job1 (2026-09-07): same
person, same room as the original measurements, tight close-up instead of a wide shot, and all the
stored boxes measured as sitting on his face; the shipped verdict card crosses his mouth because the
plan trusted the table. 2.6-first-act (2026-12-09): the per-job measurement ran, produced the right
answer (`heroTypeZone: null`, clean wall on the right at `x 1020 → 1920`), and the build ignored it
and built every hero card in the old left-column fallback at `x 96 → 760` anyway. The fallback is
now mirrored to the narrator-left ruling, and the occlusion gate in check_parts fails cards on the
narrator's side no matter what a fallback says. If a job's zones.json finds no right-side zone
meeting `heroTypeZoneMinimum`, that is a stop to raise with the human, not a licence to cross the
face or fall back to the narrator's side.

The old room (camera and desk mirrored: speaker right of the desk, subject from `x 840`, graphics in
the left wall column) is recorded in `zones._leftRoomHistory`; anything in the prose below quoting
left-column measurements predates the 2026-12-10 ruling and reads as history.

Measure **detail** (mean within-frame standard deviation), not just luma. Detail separates face from
wall unambiguously (a clean wall reads under 10 and a face reads 60+) where luma called the
face-covering boxes 128 and the clean wall 178, a difference that looks like degree rather than kind.

Last measured **2026-08-30** on `02-first-agent`: clean wall 159–166 out to `x 560`, 146–153 to `x 720`, the cast shadow 128–140
across `720–840`, subject 102–126 from `x 840`. The wall now reads 152–166 overall, above the 150
threshold, so left-column parts take the **inverted** treatment. The speaker also gestures into the
left column, reaching `x 290` on one beat, so lower-left content can be crossed by a hand.

## Panel treatment is measured, not assumed

Type composited onto footage is legible only against footage of the right brightness, and this room
puts the brightest surface exactly where the graphics go. So the panel treatment is chosen per part,
from the actual footage under it, not from taste:

Sample the mean luma of the base render inside the part's box across its window, then:

| Measured background luma | Treatment |
|--------------------------|-----------|
| `< 110` | Light panel: `$bg` at 92%. |
| `110 – 150` | Light panel, same fill; the edge treatment below is what makes it survive. |
| `> 150` | **Inverted panel**: `$ink` at 92% fill, `$bg` text, `$accent` unchanged. |

### The card edge — a 6px white border and a real shadow, on every card

This is not per-treatment and not optional. Whatever the fill, every card carries a
**6px white border** (`$bg` on inverted and opaque panels) and a **`0 16px 52px rgba(0,0,0,.38)`
drop shadow**, .50 on dark fills.

A card has to read as an **object sitting in front of the room**, not as a rectangle painted
onto it. The moment the speaker overlaps a flat, borderless card, the boundary reads as a
cutout, and no amount of matte quality fixes that on its own — the two problems are
independent and both have to be solved.

The previous 2px `$rule` border with a `.20` shadow was not a weaker version of this, it was
**nothing at all**: measured across a card's bottom edge, the frame moved 147 → 142 luma over
140px, and the border sat between the wall and the card as a soft ramp rather than an edge.
If you are tempted to soften these numbers, measure the edge first.

When a part's own window **crosses** a threshold, take the more robust treatment rather
than the mean's — this room's left wall reads 147–156 and straddles the 150 line, so
three cards in the same zone would otherwise split treatment over a six-luma wobble.

A part sitting over a **screen recording** goes opaque regardless of what it measures.
Mean luma cannot see detail density — a dark terminal full of bright syntax-coloured text
measures the same as a dark shirt and wants the opposite treatment.

Sample the part's **actual box**, not the zone it sits in. The end card measured 147.5
across the whole left column and 150.9 across the rows it really covers — a different
treatment from the same footage.

The accent colour keeps its meaning in all three. This is what makes the graphics independent of the
lighting on any given day — the wall measured 173 before the key light was turned around and 140–155
after, which crosses a threshold without anything in this file changing.

## Title card anatomy

**A card is an exception, not a default.** Ask what a beat could *do* before reaching for what it
could *say*. Type earns the frame where type IS the content: a verbatim quote, a lower-third name,
an end card. Everywhere else a drawn scene beats a card, and the hook may never be one at all.

Top to bottom, on `$bg` with a 1px `$rule` hairline grid at 10% opacity:

1. **Eyebrow** — display font, 28px, `$muted`, letterspaced `0.18em`, uppercase. One or two words.
2. **Headline** — display font, 120px long form / 96px short form, `$ink`, line height 1.05, max
   three lines. This is the hero. **120px is a full-frame figure.** In the 290px lower
   band a headline is one line at ~100px — 120px over two lines overflows the band by
   62px. The verdict is the exception at 180px, the largest that still leaves the accent
   rule clear of the descenders.
3. **Rule** — 2px `$accent` line, draws in left to right over 0.45s. Never fades in.
4. **Support** — caption font, 36px, `$muted`, one line, optional.

The accent colour appears on exactly one element per card — usually the rule, occasionally one
headline word. Never both.

## Camera behaviour inside a scene

- `push`: 1.00 → 1.06 scale over the full beat, `power1.inOut`, anchored on the eyes. Done in FFmpeg
  geometry, not in the browser.
- `panel` content: a 1.00 → 1.03 drift on screenshots so a still asset is never actually still.
- Any beat 20 seconds or longer carries continuous motion for its whole duration. A count-up that
  finishes at 6 seconds of a 19 second beat reads as a frozen frame for 13 seconds.
- **A full-frame takeover of 20 seconds or longer carries a 1.00 → 1.03 drift across its whole
  duration**, `power1.inOut`, on the whole composition. When a card over the demo stops animating
  the frame still moves, because the screen recording and the face inset are live behind it. When a
  TAKEOVER stops animating, everything stops: the picture is a literal still photograph.

  Measured on 03-project-context g003, a 67-second architect analogy: seven still stretches
  totalling ~39 seconds, including one unbroken 14-second hold a third of the way in, at 0.000 mean
  pixel change. The same measurement over the demo-window cards read 0.418 on the full frame, so
  those were never the problem and do not need this. Cards over live footage are exempt.
- Nothing zooms back out unless the script says so.

## Texture

- Background is never flat: `$bg` base with a `$accent-soft` radial at 8% opacity, plus a 1px
  `$rule` grid at 60px pitch, 6% opacity.
- Panels read on their own fill (`$bg` at 92% + 1px `$rule`). No backdrop blur — transparent
  overlays have nothing behind them to blur.
- A 3% monochrome grain over full-frame graphics. No grain on overlays composited over footage.

## Font roles

- Display font: headlines, eyebrows, stat numbers, chips.
- Caption font: burned-in captions, support lines, labels, axis text.
- Stat numbers are display font at 160px minimum. Scale is dramatic or it is not a stat.
  In the 290px lower band 160px is also effectively the **ceiling**: a 220px numeral
  overlaps its own label there. The sub-line goes in the card's right column, not stacked
  beneath the number, for the same reason.

## Pacing (measured, not vibes)

- Cut pauses (`cut` in `style.json`): **0.6–1.0s between sentences, 1.5s at a section change**
  (hook to thesis, intro to demo, demo to outro), taken from the recording's own silence. Mid-sentence
  joins stay tight. A section beat is the place a later music swell or graphic can land.
- **The intro music bed stops when the opening bit ends, not at the demo** (human, 2026-10-28,
  02-data-profiling). The bed covers the hook and the opening argument, then fades out into the
  first natural pause after it, usually the pause before "So this week..." or wherever the video
  turns to what it will actually do. The fade lands inside that pause, so the next section
  starts dry. On 02 the bed ran under the whole intro to the demo (7:37) and "goes on for too
  long"; it now ends at 3:35. Find the pause in the cut transcript by its words, never as a typed
  time, and check the file afterwards by measuring the pauses on either side. The outro bed is
  unchanged.
- Average `head` beat: 4–7s. Anything over 12s wants a `chip` or a `push`.
- `panel` runs: 15–45s, containing 2–5 content swaps.
- `takeover`: 6–20s. Under 6s reads as a glitch.
- `demo`: no upper bound. A presentation or walkthrough runs as one continuous scene; the 6–20s
  ceiling above is for graphic takeovers, not for footage the video is actually about.
- Entrance stagger between elements: 0.4s minimum, never simultaneous.
- Any timing taken from the transcript is **re-derived at build time and range-checked against
  the part that owns it**. A cue that falls outside its own part renders nothing and errors
  nowhere.
- Per-letter stagger for text reveals: **up to** 0.045s — it is a maximum, not a fixed
  value. The headline landing by 0.8s is the budget, and the stagger derives from it:
  `stagger = min(0.045, (0.8 - tweenDuration - startAt) / (chars - 1))`. Short headlines
  keep the 0.045s feel; long ones speed up so they still land on time. Stated as two
  independent figures these contradict above about fourteen characters — a 25-character
  hook at a flat 0.045s lands at 1.68s, double the budget.
- Card holds: headline lands by 0.8s, card holds until the next part starts — never fades early.
- **Any card whose copy quotes something spoken lands on the cue, not on the card's
  entrance.** A count-up finishes *on* its number; a hero line arrives *with* its phrase.
  Early is a spoiler, late reads as lag. The 0.4s stagger rule exists to separate
  simultaneous entrances — speech already separates these. Take the cue time from
  `outputs/transcript-cut.json`, not from the beat's start.

## Standing corrections

Corrections that should apply to every future video get appended here (and to `learned` in
`style.json`) before a job is closed out. One-off notes are applied and forgotten.

- **2026-12-11 (2.6-first-act, human verdict): once a takeover goes full frame it holds until its
  own end. The face never returns mid-takeover, and a takeover is never used as a cutaway that
  cuts back to the head for the next line.** On 2.6-first-act the Flatland sequence was cut as
  full-frame graphic, face, full-frame graphic, face across one continuous thought, and the human
  ruled it a huge mistake that destroys continuation ("the style guide specifies that once the
  graphic goes full screen it shouldn't switch to face at all until the end... I am going to let it
  pass this time"). The plan-time gate: for every `takeover` part, the words it covers are one
  uninterrupted span of speech; if the cutsheet puts a `head` part between two `takeover` parts
  whose words belong to the same argument, they are one takeover, or the middle is a `panel`, not
  the face. The 6-20s takeover length ceiling yields to this rule the way `demo` already does: a
  continuous graphic argument runs as long as the words need.
- **2026-11-13 (2.2-learning-chaos): graphics go on the side the face is NOT on, measured per
  job, never hardcoded left.** The whole zone system above assumes speaker-right / wall-left
  because the camera historically sat left of the desk. On 2.2 the presenter sat left of frame
  (his monitor-side perspective), so the human ruled: "for fullscreen scenes put all graphics on
  the right, period." `zones.json` measures which side the face is on; the side cards get is the
  complement. A recording that mirrors the layout does not mirror the style file.
- **2026-11-13 (2.2): the end card can end at the sign-off word when the human asks.** The +2.3s
  hold above exists because the speaker tends to look away just after finishing; hold it only
  when that tail is in the footage. On 2.2 the human's instruction was to cut two frames after
  "you." with no face-turn tail, and the direct instruction outranked the default (rule 3:
  recorded, not silently overridden).
- **2026-11-13 (2.2): a mood aside gets a lighter card, not a quieter argument.** g22b (the
  AI-collapse aside) deliberately carries one accent word ("here to stay") and lighter weight:
  mood beats read as hedging when styled like argument beats. This is the inverse of the
  wins-vs-misses rule above: loudness follows whether the line IS the argument, not whether it
  is positive.
- **2026-11-13 (2.2): when cards stay clear of the face column, the subject matte is not built.**
  2.2 shipped `matte: 0` on all 56 parts: every card sat on the opposite wall or on the screen
  recording, so the matte pass (per the 2.1 chain) would have rendered 56 masks nothing
  composited. Run `face_mattes.py` only when a card's box overlaps the measured face column.
- **2026-11-13 (2.2): calibrate the face edge on skin chroma, not luma.** The strict face-vs-wall
  calibration for hero-card widths found a cheek sitting 0-2px off the card edge during a hold
  (gZ2b): skin and that wall matched on luma. Where a card's edge lands near the face column,
  measure the boundary on skin-tone chroma distance and keep >=24px canvas clearance to the
  nearest face pixel over the whole hold, sampled at entrance, hold and exit frames.
- **2026-11-13 (2.2): `drawOn()`'s id belongs on the `<path>` element itself, never on a
  wrapping group.** The HyperFrames runtime reads path length off the node carrying the id; on a
  group the draw animates nothing and the entrance fails silently at render, not at check.
- **2026-11-13 (2.2): `exitIfFree` adds no exit tween when the next part abuts within 0.02s.**
  That is the contract, not a bug: the neighbour's entrance covers the boundary. Auditing
  "missing exits" on abutting parts is wasted time; audit gaps above 0.02s only. The corollary,
  learned the hard way on gZ11: a part that does not sit against a neighbour must **call**
  `exitIfFree`. A part authored with no exit call at all hard-cuts on its last frame, and the
  abutting-neighbour excuse does not apply to it.
- **2026-11-13 (2.2, human review): a card the viewer must read holds at least ~4s; a sub-2s
  flash reads as a glitch, not a graphic.** When the human flags something as "flashes ~1s,
  persist it", extend the part's end into the following gap (the gap was measured when the plan
  was built; extensions consume it and never overlap the next part). Extending a part end never
  breaks existing `cueIn` cues: cues are part-relative and an extension only adds tail. Six parts
  on 2.2 were held out this way (g04, g05, gZ11 to ~5-6s; gZ20b, g23b, g25 by +1s).
- **2026-11-13 (2.2, human review): the demo face inset crop is measured from the head, never a
  guessed corner.** The inset's `sourceCrop` must contain the speaker's whole face at all times.
  Measure the head's horizontal extent on the face cam (contiguous skin-chroma blob, not luma,
  and not the whole frame: a lit lamp reads as skin), centre the square crop on it with margin,
  and check frames across the span. On 2.2 the first crop clipped the left half of the face
  for the whole demo; the head spanned 4K x ~230-1620 and the crop landed at x 0-2000.
- **2026-11-13 (2.2, human review): the intro music bed may run from 0:00.** A cold open with no
  bed until the opening bit warms up was a plan decision on 02-data-profiling, not style law.
  The human overrode it on 2.2 ("music should start at 0:00"): the bed runs under the hook from
  frame 0. A bed starting at 0 needs a click-free head, ~0.8s `afade=t=in:st=0:d=0.8` ahead of
  the volume stage in the mix chain.
- **2026-11-13 (2.2): marks over a dark code theme go paper-light across the whole mark set, not
  just the accent.** The paper-vs-ink rule above is per-region, and a dark editor or notebook
  theme makes every ink mark on it invisible: grid strokes, axis numbers and underlines included,
  not only boxes. Set the part's mark constant to `$bg` over dark themes (opaque pills keep their
  own dark chip), then check a mid-hold frame; gZ3's grid was black-on-black on the finished
  file because the theme was dark but the marks were ink.
- **2026-11-13 (2.2): pill and chip size is relative to the neighbour, not the canvas.** A 13px-cap
  pill next to 2.6x-zoomed code reads as illegible even when it clears the 20px floor next to
  normal type. Where a pill sits beside a punch-in or other large element, size it against that
  element (default 30px+ on canvas, 10px 20px padding, 16px radius), and read a delivered-scale
  frame before shipping.
- **2026-11-13 (2.2): right-align labels inside a bordered panel and measure their box.** A
  left-pinned `nowrap` sub-label in a row helper ran 0.5px past the panel border at 4K (g27
  "youtube") and the checkpoint still called it clean. Measure the rendered label widths (PIL)
  against the panel interior minus a ~34px gutter, right-align against the value column, and
  drop the main line's size until the gutter holds.

- 2026-10-17: a section change gets a 1.5s beat, longer than a sentence pause (01-robotics-as-de,
  after an end-to-end review: "a bit of pause between transitions", at section changes only).
- 2026-10-17: **the hook follows the script's [MG] cue** when the script has one (01: "I asked you to
  refer the hook from my script"). On 01 that meant a Wi-Fi card whose password types out word by word
  as it is spoken, a check, then everything dissolving except "Simple?", held at card size; the card
  then grows into blank paper just before the montage's first icon (match-cut), and the series
  humanoid closes the scene lifting a cup. A conflict between the cue and this file is raised.
- 2026-10-17: **drawn worlds go full screen.** Analogy and contrast scenes (factory vs home, the bike)
  are takeovers: the scene keeps its layout and is scaled up whole to about 1600x900 on the paper page
  with dust, grain and drift; it match-cuts from an abutting card (the card's last frame redrawn, the
  sheet grown from it) or opens on a hard cut, and exits on a hard cut. A contrast scene shows both
  worlds from the first full frame, the second dimmed until its cue, so the page is never half empty.
  Text and stat beats stay cards.
- 2026-10-17: **punch-ins do not drift.** zoompan rounds its crop to whole pixels per frame, so a slow
  push reads as shake (01 gZ1/gZ2). A held punch-in is still; the live screen carries the motion.
- 2026-10-17: **a card holds 1.2s past its last cue**, and **no mark goes where the speaker is already
  pointing** with the cursor (01 g16b, gZ4).
- 2026-10-18: **short-form captions sit at y 1600** (bottom-anchored, inside the 1620 safe line), on
  the shirt below the chin. At 1420 they covered the mouth in both the face-band and full-face layouts.
  A Short splits into graphic-over-face only while a card is fully drawn, measured on its render's
  alpha, and shows the face full-frame otherwise.
- 2026-10-17: **the end card ends about 2.3s after the sign-off**, before the speaker looks away. Its
  rows follow the 05 anatomy: channel-name eyebrow, label over value, the accent rule under the first
  row, the card growing as each row lands, each row revealed top-down once the card has room.

- **2026-08-19 — long form may reframe.** The original wording said long form "never reframes" while
  this same file specified long-form PiP geometry and `head → panel` transitions. The no-reframe line
  was wrong, and it was used once to strip a requested PiP out of an edit. Reframes are allowed as
  named scenes.
- **2026-08-19 — graphics live in the left column, not the right third.** The camera is fixed left of
  a two-display desk and the speaker sits right of it. Every side card originally specified in the
  right third would land on their face. Measured zones are in "Graphic zones" above.
- **2026-08-19 — panel treatment is sampled from the footage, not chosen.** The negative space in
  this room is also its brightest surface, and its luma moves when the lighting changes. Three
  treatments, selected per part by measurement. See "Panel treatment is measured, not assumed".
- **2026-08-19 — type over footage always sits on a panel.** Bare `$ink` type composited straight
  onto footage is legible only where the footage happens to be light. On job1 the same card read
  cleanly over a pale wall and became mud over a navy shirt and dark hair. Every card, stat, finding
  and verdict gets the `$bg` 92% + 1px `$rule` panel. Chips already had it. The only type allowed
  bare on footage is type positioned over a region measured to be light for the whole beat.
- **2026-08-19 — the biggest type never covers the face.** A 160px verdict centred on the frame
  landed across the speaker's mouth. Hero type belongs in the lower band with the face clear above it.
- **2026-08-30: hero cards go in the LEFT negative space, not the full-width lower band.** "Face clear
  above" was not enough: the lower band runs `x 96 → 1824`, so it passes under the chin and mouth. The
  hook card and the verdict card both landed on the speaker's face, and the human noted this had
  happened in earlier videos too. Title, hook and verdict cards now sit in the `heroLeft` zone,
  `x 96 → 820`, `y 300 → 940`, which is clear wall in this room. Title and hook headlines wrap to two
  or three lines at 72-84px rather than running one line across the frame. **The verdict keeps its
  180px exception** (see Title card anatomy): it stays the biggest type in the video by using fewer
  words, a short line such as "It works." at 180px with its subject as a smaller line above it, all
  inside `heroLeft`. Resolved 2026-09-22 on 04-lightweight-ontology, where this paragraph and the
  anatomy section disagreed and the verdict shipped at 84px, no bigger than a stat card. The full-width lower band remains available
  for lower thirds and chips, which are small enough to sit beside the face rather than over it.
- **2026-12-10: the room flipped, and so did the zones. Narrator left, graphics right, permanently.**
  Supersedes the `heroLeft`/left-column placement above: "this video and all future videos will have
  the narrator on the left, so all graphics need to be on the right. This is a consistent mistake in
  all past videos." Title, hook and verdict cards now sit in `heroRight`, measured per job (on
  2.6-first-act: `x 1020 → 1824`, `y 300 → 940`). The deeper lesson from 2.6-first-act is not which
  side: it is that the build used the style fallback while the job's own measured `zones.json`
  disagreed (`heroTypeZone: null`), and two review passes checked card internals and never once asked
  what the card was covering. Occlusion is now a measured gate in check_parts (ink bbox vs the job's
  subject columns) plus a mandatory check in the composition reviewer's prompt, not a reviewer
  impression. If a job measures no right-side zone meeting `heroTypeZoneMinimum`, the pipeline stops
  and asks the human; falling back to the narrator's side is not an option.
- **2026-09-23: wins are marked as loudly as misses.** When a video checks results, every success the
  speaker calls out gets a mark at least as strong as a failure's: on a punch-in an `$accent` box with
  a label, on a card a drawn tick. On 04-lightweight-ontology the misses had strikes, accent boxes and
  labels while "matches to the T", "understood the nuance", "found an ambiguity" and "all 105 in the
  mart" had nothing, so the edit read as a list of failures while the speaker's verdict was that the
  agent mostly works. The composition review measures this as "do the wins read quieter than the
  misses", and it is a finding, not a nit.
- **2026-09-23: the hook opens on a push and the drawn object lands on the first clause break.**
  `opensOnMotion` stays: frame 1 moves, but the motion is the `push` on the face, and the hook's
  drawn object enters on the first clause break after the opening words, not on frame 0. See "The
  hook is a drawn object". The hook's sound effect is derived from the same cue, never typed in.
- **2026-09-29: an agent is a robot with a jar for a head.** Replaces the brain in a jar with limbs,
  which read as ugly on 05-agent-swarm. The head is the full jar (lid, glass, liquid, both
  highlights, bubbles), on a boxy body with jointed arms and two wheels. The arms and wheels move:
  wheels turn by the distance rolled, arms bend at shoulder and elbow. A robot that stands for a
  named teammate wears a name band across the glass instead of a separate label. Fills take the
  panel's background, so on an ink card the robot is ink-filled with paper lines.
- **2026-10-16: a physical robot is a humanoid.** Settled by the human at the start of the
  physical-AI series (01-robotics-as-de). Line art: a faceless rounded visor head, neck, segmented
  torso, arms that bend at shoulder and elbow with two-finger grippers, hips and knees, two feet.
  It is hardware and the agent is software, so the two never share a head or a base: the agent keeps
  the jar head and wheels, the robot has the visor and legs. The SO-101 arm is drawn as itself only
  when the beat is about that arm; a "classical" robot in a contrast may be a fixed industrial arm.
  It moves honestly: feet stay planted unless it steps, what it moves it holds.
- **2026-10-16: no AI-generated footage in the series.** Settled by the human with the humanoid
  robot: "stay away from AI-generated videos in the series." A beat that would have taken generated
  b-roll gets a drawn scene, a real photo or a screen recording. Nothing generated is shown as if it
  were filmed.
- **2026-10-16: full-screen graphics carry drifting ink dust.** Every takeover (and only takeovers:
  never inside a panel beside the face, never on a punch-in or the demo) sits on a faint field of
  about 500 flecks in `$ink` and `$muted` at 6-12% opacity, mostly 2px, with a few soft specks for
  depth, drifting up and to the right at about 35px/s with a little noise. It is behind every drawn
  element, present from the first frame, and not driven by the audio. Positions are computed from
  a fixed seed and the timeline time, so every seek renders the same frame. From a reference the
  human liked (dust behind full-screen charts), translated from white-on-black to ink on paper.
- **2026-09-30: card-to-takeover is a match-cut (standing, human-approved).** The takeover's first
  frame redraws the card's last frame at the same pixels and grows from that rect, carrying the key
  object across. Nothing changes on the cut frame: backdrop layers fade in with the grow.
- **2026-09-30: strikes are sized by the text, marks by the pixels.** A strike-through is a child of
  the word's own box at its full rendered width, never a length computed from the character count.
  A box or underline on a screen recording snaps its edges to the real word ends in the frame
  (snap_marks.py); an OCR character-count estimate alone cuts through the last letters.
  No padding on a strike: a 2px outset becomes 4px on the 2x stage and reads as overshoot. A
  mark's edge stops at the last letter, not at trailing punctuation; an edge inside a run with no
  space ("headers.source_order_date") moves by the other edge's snap. Verify strikes and marks
  by measured ink extents on the render, within 3px.
- **2026-09-29: the robot moves honestly.** What it moves, it holds, in its gripper; it rolls
  within reach first; nothing passes through its body; it rolls in rather than fading in and
  shuffling; wheels turn only while it rolls; raised arms stay outside the jar. Check robot motion
  on consecutive frames, not single stills: a still-frame QA passed every one of these faults.
- **2026-09-29: marks over a screen recording are paper, not ink.** A box, underline or tick that is
  not the one `$accent` mark is drawn in `$bg`. Terminals measure dark, and on 05-agent-swarm every
  ink mark disappeared into them. **Refined 2026-10-28 (02-data-profiling):** the rule is about the
  luma under the mark, not the source. Over a region that measures light (a white matplotlib plot, a
  Rerun image panel) marks are `$ink`, because paper vanishes there exactly as ink does on a terminal.
  Measure the region; never choose by the app name.
- **2026-09-29: the demo inset hides only when a punch-in needs its corner.** Hide it for the frames
  where the zoomed target reaches the inset, merge hides less than 20s apart, and prefer moving it
  top-right when the speaker's reactions are part of the beat.
- **2026-09-29: marks follow the line pitch.** OCR boxes are taller than a line, so boxes and
  underlines sized from them cross the next line and read as strikes. Size them from the measured
  pitch: vertical pad no more than half the leading, underline just under the descender.
- **2026-09-29: with the inset top-right, punch-ins frame their line at 60% height.** A centred
  line runs under the face, which reaches the middle of the frame.
- **2026-09-29: a demo stretch of 60s or more with no graphic gets a legibility punch-in** on what
  the speaker or the agents are reading, chosen from screen OCR. If OCR finds nothing worth
  zooming, leave the stretch bare rather than invent a target.
- **2026-10-25: three scene types added from a reference video.** `map`, `lens` and `unit-dots`
  (anatomy above), plus the step-build for cards, after a POC with three composition-review rounds
  on the 01 intro. Two lessons that apply beyond these scenes: a graphic that replaces one the human
  praised has to beat it (the POC's map first replaced the humanoid montage and the human restored
  the montage), and no on-screen text is set below 20px.
- **2026-08-19 — `demo` scene added.** Screen recordings with the speaker present get a corner inset
  over a full-frame screen, not the `panel` split, which shrinks dense screen text past legibility.

- **2026-12-10 (2.6-first-act): graphics carry no words the audio does not say.** A part tells its
  meaning by picture: a scene that needs a label to be understood is the wrong scene and gets
  rebuilt, not annotated. Digits that ARE the spoken fact (a counter for a number read aloud) are
  the only on-screen numerals by default, and their units go to icons (a clock face for time, a
  stack for samples, a gear for steps), keeping the words the speaker already said off the panel.
  The rejected v1 of 2.6 explained itself with text over the narrator's face and conveyed nothing.
- **2026-12-10 (2.6-first-act): "the free side" is measured against furniture, not just the face.**
  A wall on the opposite side of the frame still holds a picture, a lit lamp, a shelf of books.
  Before any anchor is chosen, furniture bounding boxes are measured from native base-cut frames
  into the job's `zones.json`, and every overlay's ink is gated against them
  (`check_parts.py --base --furniture`), with enough bottom margin that a panel's own drop shadow
  stays inside the gate. The v2 anchor x1240-1880 read "clear of the face" and sat on a bulb halo.
- **2026-12-10 (2.6-first-act): cue windows are plan-time facts.** Each part carries its spoken
  cue windows measured from the cut transcript, and `scripts/cue_gate.py` fails the plan when a cue
  has no word inside it or sits outside its part's live window. A cue outside its own part renders
  nothing and errors nowhere, so the check belongs before sign-off, not in review.
- **2026-12-10 (2.6-first-act): the humanoid hook acts on the subject.** "A humanoid for the hook"
  means the series humanoid performs a relationship with the video's subject object (puppeteering
  it, teaching it, carrying it) and the relationship goes under load until it strains: the failure
  is the hook. A humanoid standing beside a prop, or the prop alone, is scenery. (2.6 v1's hook was
  two clip-art figures in a pleasant duet with no strain and no question.)
- **2026-12-10 (2.6-first-act): what goes in front of the human is a decision list.** The plan
  arrives as one short message: the parts table and the numbered questions with recommendations,
  with `PLAN.md` attached as reference. A 140-line document is working material, not a review
  surface; a human who cannot read it cannot decide, and a plan that cannot be read is not a gate.

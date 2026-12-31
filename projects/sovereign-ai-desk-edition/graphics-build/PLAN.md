# Graphics plan: sovereign-ai-desk-edition

71 parts, tiling 0–1249.47s with no gaps (validated: `graphics-build/validate_cutsheet.py` PASS; cue gate PASS via `python3 .claude/skills/graphics/scripts/cue_gate.py cutsheet.json --transcript outputs/transcript-cut.json`, the canonical script lives in the skill, vendored copies drift, rule 14). 19 drawn scenes, above the editorial floor.

## Ground rules for this job (no-camera adaptations, rule 3 disclosure)

- **No base footage.** There is no camera cut, so every part is a full-frame segment: opaque render on the editorial paper plate. The preview "base" is `outputs/plate-4k.mp4`: a generated solid `$bg` paper plate, 3840×2160 30fps, 1258.567s (re-trimmed 2026-12-30 to the cutsheet's true span; `totalSeconds` was stale at 1249.47 while parts ran to 1258.5667), inside the ±0.1s duration gate of `make_previews.py`. This stands in for the signed-off base cut and is disclosed rather than hidden, because that script normally expects camera footage.
- **Zones.** `graphics-build/zones.json` records the frame as fully clear: no narrator, no furniture boxes. The style's right-column face boxes do not apply (they are face-video artifacts).
- **Key protocol.** Any key on screen is `Bearer $VLLM_KEY` or REDACTED, never expanded. Terminal chrome replays real captures (16 scenes in `graphics-build/capture/captures.json`, re-runnable via `.scratch/hf/capture.mjs manifest.json outDir`, one ssh per command, hex-40 scrubbed, IPs masked); the `export VLLM_KEY=…` prefix never appears in display copy.
- **Rendered UI rule, no exceptions.** Any UI that was not recorded gets a visible "rendered" caption chip on the frame and a note in its table row. Today that is: g017 (NVIDIA Sync window), g019 (day-one apt list; the present-day apt tail beside it is real, ch11-apt), g029 (build.nvidia recipe page), g033 (the disconnect demo's Sync panel + empty docker ps), g045 (ps row in designed chrome), g051 (ip addr and tailscale ping steps; the 200 stamp is real), g052 (tailscale admin console). Everything else labeled real names its scene id in `captures.json`.
- **Idle motion.** Non-takeover parts never sit pixel-frozen on the plate: each declares a continuous idle (traveling link dots, gentle terminal scroll, chip pulse, pen settle) in its anim column; long inter-cue gaps carry it too. Takeovers use takeoverDrift.
- **Win/miss parity.** Honest rows (g045, g046) render at the same type floor and accent weight as win stamps (g043, g051), per rule 10.
- **Photos.** The three Daniel Lu Spark photos only, CC BY-SA 4.0, credit rides the end card and `assets/refs/attribution.md`.
- **No em-dashes** anywhere in card copy.

## Decisions for you (recommendation first)

**Sign-off received 2026-12-30.** All seven items answered; see
`checkpoints/fix-round-1.md` "RESOLVED at sign-off" for each. Summary: g003
copy kept as is; g071V2 end card is the keeper; g070 ships the public URL;
g056/g007/g017 approved as is.
**Palette (E2 option b): the dark plate is JOB-LOCAL.** `styles/editorial/`
stays the light cream paper, untouched. This job renders DARKMODE=true with
its own ink/bg/muted pair (`#F7F5F1` on `#1E1913`, muted `#B9B2A8`); the
measured contrast pairs are in `checkpoints/checks-measured.md`. This line is
the recorded deviation rule 9 requires for a one-off.

1. **Two real screenshots needed. RESOLVED 2026-12-29:** DSH.png and Obsidian.png delivered in `assets/`. Cropped at build; any on-screen row that names a real private project gets a placeholder bar (chip "placeholder"), and the preview clips show every crop for your veto at the checkpoint.
2. **g070 checklist rows** are the video's own 12-step checklist (listed in the table). The card ships with URL `github.com/snudurupati` only if the repo is public at publish; otherwise the URL row drops to "pinned on the channel page". *Recommendation: keep the URL, go public with the repo.*
3. **Model chip spelling (g056): "Qwen3.8 Flash-Next FP4".** WhisperX hears it differently ("QN3.8 FlashNext"); the card keeps the correct spelling while the cue locks to what is actually audible. *Recommendation: keep as is.*
4. **Price numerals (g007): $6,949.99 → $8,173.68** with "before tax" sub-line, matching what is spoken. *Recommendation: approved spelling of the spoken numbers, no change.*
5. **g017 NVIDIA Sync window is rendered, not recorded** (no Mac screen capture exists for it); caption chip says so. *Recommendation: acceptable; flag if you disagree.*

## Parts

Kind legend: takeover = full-frame drawn scene · card = typographic full-frame · stat = counter card · diagram / screenshot = capture or line drawing in chrome · zoom = lens from map node · broll-slot = real photos.

### ch01 hook

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g001 | 0:00.0–0:15.3 | takeover · sfx:paper | series humanoid (hum.mjs geometry, verbatim) walks in carrying prompt cards, feeds them into a server cylinder under load, strains as the pile grows; card slugs read as the cards pass | card slugs only: "my notes", "client work" (the spoken hook line is never typed on screen, style learned[29]; humanoid acts on the tool per hook.humanoidPreferred) |
| g002 | 0:15.3–0:40.2 | takeover · sfx:keyboard | wireframe strokes draw: box (150mm chip), model jar, tunnel arc, harness chip, one per cue | chips: "Spark" "Mac" "tailnet" "vLLM :8000" |
| g003 | 0:40.2–0:49.1 | card | eyebrow then display line land by 0.8s; rule draws under "sovereign"; drift hold | eyebrow "DGX SPARK, SOVEREIGN" / title "How I set up my local AI using DGX Spark" |

### ch02 why local

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g004 | 0:49.1–1:17.8 | takeover · contrast | two worlds draw side by side; order ticket lands on cue; tickets pile as clauses land | ticket text "your prompt"; stamps "menu changes", "prices are set" |
| g005 | 1:17.8–1:43.8 | takeover · strike-list | strike list left third, rows land on numerals, stay struck; kitchen side dims right | rows "One. Privacy", "Two. Continuity · no silent updates" |
| g006 | 1:43.8–1:49.6 | zoom · lens | lens grows from Continuity node on leader; menu card redraws under faceless hand | stamp "changed without notice" |
| g007 | 1:49.6–2:16.5 | takeover · sfx:tick | Row Three lands; counter 0 to $6,949.99 in 1.2s at 220px display 900; second count-up; drift hold | "Three. Predictable cost" / "$6,949.99" / "before tax" / "$8,173.68" / chip "+ tax, protection, surge protector" |
| g008 | 2:16.5–2:23.1 | card | price numeral pinned top-left; token jar fills on cue; long hold on "sit with the number" | no new copy; jar glyph + pinned price |
| g009 | 2:23.1–2:32.9 | takeover · strike-list | rows One to Three dim-struck; Four lands (dial icon); three chips settle on cue words | "Four. Control" / chips "what the model can see", "who can reach it" |
| g010 | 2:32.9–2:53.0 | takeover · contrast | ledger book draws spine-first; three cons land as pen strokes; ribbon on third | columns "What you gain" / "What you pay"; con "weaker than the best plans"; ribbon "this whole video is about you becoming the sysadmin" |

### ch03 architecture

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g011 | 2:53.0–3:52.3 | diagram · map | five layers build bottom-up one per cue; unlit slots faint from frame 1; edges stop 22px short | layer labels "Hardware", "Model server :8000", "Model · 262,144 ctx", "Network · ufw + tailnet", "Client + memory · Obsidian Sync" |
| g012 | 3:52.3–4:06.3 | takeover · analogy | tank fills; two pipes draw to brain jar and bubble stack; gauge needle sweeps on final cue | tags "weights", "cache"; gauge "128 GB" |
| g013 | 4:06.3–4:23.3 | takeover · analogy | house elevation; gate swings, deadbolt turns, safe clicks, each on cue with thud sfx; state chips light | chips "gate", "door", "safe", "all three" |

### ch04 setup

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g014 | 4:23.3–4:31.8 | broll-slot | real Spark photos (CC BY-SA Daniel Lu): oblique hero 1.03 drift, foam-insert cut on "5 minutes" | caption chip "NVIDIA DGX Spark · photo: Daniel Lu · CC BY-SA 4.0" |
| g015 | 4:31.8–4:38.4 | diagram | box, laptop, router glyphs; cable draws port to port; link dot travels; checklist chip taps in | chip "first boot · 3 steps, pre-checked" |
| g016 | 4:38.4–4:49.0 | card | curtain half-drawn with drift; pin lands on cue | pin "ch. 5" |
| g017 | 4:49.0–5:00.8 | screenshot | rendered macOS Sync window (caption chip "rendered", per the rendered-UI rule); two device chips link on cue; key + port chips tap in | window "NVIDIA Sync"; devices "DEVICE-A", "DEVICE-B"; chips "SSH keys", "port forwarding"; chip "rendered" |
| g018 | 5:00.8–5:16.6 | card | three steps land staggered; current-step chip accent | "1 Open DGX Dashboard", "2 Apply firmware", "3 Handle the reboots" |
| g019 | 5:16.6–5:23.6 | screenshot · sfx:keyboard | rendered apt tail (chip "rendered": day-one list not reproducible) types in terminal chrome; "100" highlights once; real ch11-apt tail chip counts up beside it | terminal "~100 updates" (rendered); real chip "71 to install today" from captures.json ch11-apt |
| g020 | 5:23.6–5:29.5 | card | server chip lit, power-cycle arrow, chip dark; pin lands | pin "ch. 6"; caption "stops on every reboot" |

### ch05 plan vs reality

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g021 | 5:29.5–5:40.8 | card | split draw: muted dashed blueprint corner vs solid ink sketch corner, simultaneous | corner labels "the plan", "my reality" |
| g022 | 5:40.8–6:06.1 | diagram | blueprint builds confident (dashed muted); three X-chip stamps land on the three "no" cues | labels "own subnet", "air gap", "no apt updates", "no Docker pulls", "no model downloads" |
| g023 | 6:06.1–6:25.6 | takeover · contrast | match-cut: blueprint shrinks to corner thumbnail; reality panel draws solid; cable lands; two chips tap | chips "one cable", "one subnet", "one address" |
| g024 | 6:25.6–6:40.6 | screenshot | real ufw capture in chrome beside flat-LAN mini-map; rows highlight per cue; arrow to allow rows | caption chip "real ufw status, Virinchi" |
| g025 | 6:40.6–7:02.0 | card | display serif pull-quote lands verbatim on cue; two house silhouettes, equal ink; idle on the 8.9s hold: letter-spacing breathes, wall hatching redraws | “That is not the same as network isolation. If something is already inside my LAN, it is a neighbor, not a stranger. What it does is close every door to everyone outside.” |
| g026 | 7:02.0–7:27.9 | takeover · strike-list | six rows land on cues, stay struck; "advice" ribbon; continuous row motion | "Router mode", "WPA2 · 20-character passphrase", "WPS off", "UPnP off", "No port forwards", "No DMZ, remote admin off" |
| g027 | 7:27.9–7:52.5 | card | firewall-on-box chip lights (accent); three speed-bump icons dim to gray on "speed bumps" | chip "firewall on the box"; icons "hide SSID", "block WAN pings", "MAC allowlist"; tag "spoofable" |

### ch06 vLLM

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g028 | 7:52.5–8:00.1 | zoom · lens | lens grows from ch03 server node (same geometry, node lit); engine cylinder + API pipe | labels "vLLM", "API" |
| g029 | 8:00.1–8:13.5 | screenshot | rendered recipe page (caption chip "rendered", per the rendered-UI rule); URL legible 2s on cue; whale chip + pull line types | URL "build.nvidia.com/spark/vllm/advanced"; line "docker pull …"; chip "rendered" |
| g030 | 8:13.5–8:45.2 | screenshot · sfx:keyboard | real launcher capture in chrome; flags highlight per cue; memory split bar appears | "--max-model-len 262144", "--kv-cache-dtype fp8", "--gpu-memory-utilization 0.8"; bar "weights + cache + OS slack"; "121 GiB" |
| g031 | 8:45.2–8:56.8 | diagram | brain drafts four ghost tokens; verifier ticks three, redraws one; speed arrow lengthens; loops once | ghost tokens shown as glyph slots; no words |
| g032 | 8:56.8–9:13.9 | screenshot | same chrome; remaining flags highlight; eight slot dots fill a queue bar on final cue; lit slots tick over like a served queue | "--max-num-seqs 8"; queue bar 8 slots" |
| g033 | 9:13.9–9:39.8 | takeover · self-demonstrating · sfx:glitch | rendered Sync-panel mock (caption chip "rendered", per the rendered-UI rule) disconnects (link dot dies); docker ps redraws EMPTY with struck row; coffin timer card lands, second hand ticks | "Disconnected"; "(no containers)"; timer card "session lifetime"; chip "rendered" |
| g034 | 9:39.8–9:50.3 | card | four chips land per cue; shield outline closes on "survives" | chips "-d", "--restart unless-stopped", "--network host", "-v caches:mounted" |
| g035 | 9:50.3–10:03.1 | card | key glyph generates (blurred hex stream); drops into file chip; arrow from launcher | file chip "~/.vllm_api_key"; tag "chmod 600" |
| g036 | 10:03.1–10:19.6 | screenshot · sfx:keyboard | full real launcher types line by line on cue words; key line reads from file | real ~/run-vllm.sh content, key line "API_KEY=$(cat ~/.vllm_api_key)" |
| g037 | 10:19.6–10:45.4 | takeover · strike-list | three verification rows strike in, each a mini-capture thumbnail; 401 chip zooms on meaning line; thumbnails scroll gently between rows | rows "RestartPolicy: unless-stopped" (ch06-restart-policy), "Model loading took 70.32 GiB …" (ch06-log-loading, real docker logs line), "HTTP/1.1 401" (ch09-curl) |
| g038 | 10:45.4–11:04.6 | stat · unit-dots | 121-dot grid, 103 light as two clusters; free -h strip bottom; nvidia-smi N/A stamps and fades; a few unlit dots flicker like allocation churn | key "1 dot = 1 GiB"; count "103 of 121 GiB" |
| g039 | 11:04.6–11:10.5 | screenshot | real ch06-container capture (docker ps) in chrome; clock-hand sweeps 20min; STATUS cell highlights on cue | "Up 9 days" highlight (ch06-container, STATUS column); overlay "20 min" |

### ch07 the audit

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g040 | 11:10.5–11:27.7 | takeover · strike-list · sfx:keyboard | audit clipboard restage (varied from g037 terminal beats): commands type onto a drawn clipboard, real capture thumbnails clipped beside each, outputs scroll gently; stamp lands on first cue | commands "last", "ss -tlnp", "cat /tmp/ufw-status.txt"; stamp "audit before trust" |
| g041 | 11:27.7–11:35.1 | screenshot | real last(1) capture; drawn ticks land per row on cue | caption chip "real last(1), Virinchi" |
| g042 | 11:35.1–11:52.5 | screenshot | two real captures side by side; denial stamp lands on cue; equal weight | "PasswordAuthentication no" (ch07-keys-only), path "/etc/ssh/sshd_config.d/00-hardening.conf", client-side "Permission denied (publickey)." (ch07-password-refused, real ssh client output from the Mac) |
| g043 | 11:52.5–12:11.0 | screenshot | full ufw table takeover; rows light per cue; door outline draws around table | caption "the six rules are the whole door"; rows "ALLOW 22/tcp subnet", "ALLOW 8000/tcp tailscale0" |
| g044 | 12:11.0–12:23.3 | diagram | two paths: top publish path muted + crossed, bottom host path solid with traveling dots | labels "-p publish (bypasses)" struck, "host networking (through ufw)" |
| g045 | 12:23.3–13:02.2 | takeover · contrast | two honest rows land at the win stamp type floor (160px heads) with one shared accent; socket fan rotates; arrow chip lands on cue; no dimming | "binds 0.0.0.0:8000", "key visible in ps (REDACTED)" (rendered chrome); chip "next patch: env var" |
| g046 | 13:02.2–13:26.1 | card | two gray cards land on names at the win stamp type floor (160px heads, 26px captions like g043/g051), one accent per card; cards swing gently on pins; ranking line lands struck-style | "fail2ban · not installed", "unattended-upgrades · not installed" (is-active lines from ch07-services); line "last two priorities, not my first four" |

### ch08 tailnet

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g047 | 13:26.1–13:45.7 | takeover · analogy | two garages; tunnel bores between; door + key chip; address tags appear; lock icon; empty bracket | tags "100.x.x.x", "encrypted"; absent sign "port forwarding: none" |
| g048 | 13:45.7–14:04.5 | screenshot | real Spark-side capture in chrome; peer rows highlight on cue; rows breathe gently on hold | caption chip "Spark side real (ch08-spark-side)"; "tailscale0: 100.x.x.x" |
| g049 | 14:04.5–14:37.2 | takeover · contrast | hanging cursor blinks, clock hand crawls; two cause cards land equal weight | "curl: (28) … hanging"; cards "missing firewall row", "device not on the tailnet" |
| g050 | 14:37.2–14:50.6 | takeover · contrast | left card packets dissolve mid-wire; right card instant refused line; stamp lands center-low | "timeout = silently dropping", "refused = nothing is listening"; stamp "rule of thumb" |
| g051 | 14:50.6–15:10.8 | screenshot · sfx:keyboard | three steps land on cues top-down, each checks off; 200 stamp full size | "ip addr · 100.x" (rendered, chip: Mac tailscale CLI unavailable; address from real ch08-spark-side), "tailscale ping · ok" (rendered, same chip), "curl · via tailnet: 200" (real ch08-spark-side) |
| g052 | 15:10.8–15:36.9 | screenshot | rendered admin console (caption chip "rendered", per the rendered-UI rule); cursor flips expiry off on cue; calendar icon fades behind; console cursor blinks, field caret pulses on the 9.2s tail | toggle "key expiry: off"; chip "expires never"; chip "rendered" |
| g053 | 15:36.9–15:45.2 | card | phone glyph + cellular bars; ssh line types to 100.x; hostname echo stamps on cue | "ssh user@100.x.x.x"; stamp "virinchi" |

### ch09 the harness

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g054 | 15:45.2–16:06.5 | screenshot · sfx:keyboard | real DSH session capture (assets/DSH2.png, user-supplied 2026-12-29, cleared for use as-is; model chip "Qwen3.8 FN (Virinchi)" kept: it proves the harness runs on the Spark); chat pane drifts; chips land on cues | chips "memory lives in files"; client label "DeepSeek Harness" |
| g055 | 16:06.5–16:29.9 | card | two settings fields land; swap-arrow shows LAN to 100 exchange; port row stays fixed | "base_url <LAN-IP>:8000 -> <100.x>:8000", "api_key <key file>", "port 8000 fixed" |
| g056 | 16:29.9–16:47.1 | card | model chip types; two callback chips fly in from flags thumbnail (same chip art as ch06) | chips "Qwen3.8 Flash-Next FP4", "tool-call parser", "reasoning parser" |
| g057 | 16:47.1–16:56.3 | screenshot · sfx:keyboard | 401/200 stamps land small, then completion types word by word counting to five | stamps "no key: 401", "right key: 200"; completion "I will reply with words"; key shown "Bearer $VLLM_KEY" |
| g058 | 16:56.3–17:06.0 | card | http:// highlights honestly; tunnel shield draws over it on cue | URL "http://100.x.x.x:8000"; line "Tailscale already encrypts the tunnel" |

### ch10 memory

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g059 | 17:06.0–17:24.7 | takeover · analogy | oblivion fog clears; four hanging folders build one per cue; note glyphs settle in; nameplate accent | folders "Areas", "Projects", "Resources", "Archives"; nameplate "Buddhi" |
| g060 | 17:24.7–17:42.1 | screenshot | real Obsidian window (assets/Obsidian.png, user-supplied 2026-12-29; vault name "Buddhi" kept; sidebar rows that name real projects get placeholder bars with a chip, checkpoint shows the crop for veto); two cursor chips edit same line; pencil mark lands | cursor chips "you", "harness" |
| g061 | 17:42.1–17:54.0 | diagram | device chips; sync arrows pulse through small vendor-mark cloud; clock + sub chips tap in | chips "phone", "Mac", "Spark", "version history", "one paid subscription"; cloud tag "Obsidian Sync · hosted" |
| g062 | 17:54.0–18:14.3 | takeover · contrast | receipt prints init/commit/push stamps left; knot tightens right; sub card slides over knot on final cue | "git init · commit · push", knot "merge conflict", card "what a subscription is for" |
| g063 | 18:14.3–18:44.8 | card | pull-quote lands display serif on cue; three state chips land per cue (server-held, E2EE lock, key split on "keys on my side"); fork to folder chip on "Git still works"; hatch door dims in bottom-right | “I am trusting a small company’s cryptography.” + chips "server-held", "end-to-end encrypted", "keys split: mine + theirs", "Git still works"; footer "a folder the sync ignores is always an escape hatch" |

### ch11 weekly

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g064 | 18:44.8–19:18.4 | screenshot · sfx:keyboard | calendar rings land; real weekly capture scrolls gently right; power-cycle chip lands | rings "weekly", "monthly"; commands "last · ss -tlnp · ufw status · free -h"; chip "reboot once on purpose" |
| g065 | 19:18.4–19:21.9 | card | two-line punchline, hope muted / plan ink; accent underline under "plan"; 2.5s drift hold | “A recovery you have never tested / is a hope, not a plan.” |

### ch12 payoff

| id | window | kind | animates | on-screen copy |
|---|---|---|---|---|
| g066 | 19:21.9–19:36.4 | diagram · map | ch03 stack returns, every node lights in turn on its cue; fully lit stack is the accent | node labels as g011; caption "the state change is the argument" (off-screen; none on card) |
| g067 | 19:36.4–19:55.1 | takeover · contrast | left thought card drifts to corporate DB with orbiting chips; right card settles on desk box, lock closes | orbit chips "their policy", "their breach", "their price"; "my desk" |
| g068 | 19:55.1–20:04.8 | card | internet pipe stays drawn and flowing; guest-list chip with deciding hand lands on "I decide" | “Sovereignty does not mean disconnected. It means I decide who is inside.” accent word "decide" |
| g069 | 20:04.8–20:27.7 | takeover · strike-list | three plain-ink rows land on cues, stay struck; no spin styling | "audited, not penetration-tested", "not the best model", "the checklist lives on GitHub" |
| g070 | 20:27.7–20:45.5 | card | 12-row checklist ripple-lit top to bottom over the run; all 12 rows stay static-legible the whole beat (the ripple lights, never fades); URL pinned legible bottom-right | 12 rows: 1 audit before trust / 2 update everything, then packages / 3 firewall on the box, deny inbound / 4 keys-only SSH (drop-in, no passwords) / 5 host networking, no published ports / 6 launcher with restart policy / 7 key in a 600 file, never in chat / 8 tailscale up, login at boot, no key expiry / 9 verify: ping, then 401, then 200 / 10 memory in plain files you can open / 11 weekly five minutes, monthly reboot on purpose / 12 state your limits, then run it anyway; URL "github.com/snudurupati"; chip "12 items, read top to bottom" |
| g071 | 20:45.5–20:49.4 | card | bell glyph + repo chip; holds 2.3s after sign-off word; attribution line bottom edge | "Subscribe for what breaks next"; repo chip "github.com/snudurupati"; line "Spark photos: Daniel Lu, CC BY-SA 4.0" |

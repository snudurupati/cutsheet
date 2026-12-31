# Decisions, locked 2026-12-29

| Item | Verdict | Notes |
|------|---------|-------|
| Narrator voice | **am_michael** (Kokoro-82M, q8, speed 0.92) | A/B'd vs am_echo on full chapters 1/6/12; author grades: michael B/C+, echo C/D |
| Script | **v2 confirmed** | `narration-draft.md`, personality rewrite applied |
| Music bed | **skipped** | SFX accents only (wooshes, reveals, typing); revisit at finishing |
| Voice clone | skipped this project | revisit later, donor clip TBD |
| Terminal scenes | **real Spark captures over SSH** | box `virinci`, LAN 192.168.0.220; API auth verified (401/401/200 sequence live). SSH auth pending from author. Every capture screened for IPs/keys/names before it ships |
| Stock imagery | **CC BY-SA 4.0 only**, where photography beats code (router, phone tethering, unboxing) | attribution card before end card |

## Open gates

- Author's SSH username on the Spark + key installed (author's action).
- Tailscale client on the Mac is not running (no `100.x` address): blocks chapter 8 real
  captures and the ch09 harness shot. Author action, or those beats fall back to rendered UI.
- Seven [CONFIRM] values in the draft: purchase price, router model + subnets, recipe source/link,
  harness settings names, memory folder, sync mechanism, CTA links.
- The Spark's real facts (container name `vllm-spark-128gb-qwen38-flash-next`, `~/.run-vllm.sh`)
  will replace script placeholders when the script is patched at gate 1.

## Security notes from the reachability probe

- `~/Documents/vLLM.md` holds the current vLLM API key plus an HF token and a Gmail app password in
  plaintext. Never copied into the repo, logs, or chat. Recommend the author move all three to a
  password manager.
- The old key in the same file still sits next to the new one; only the 12/20/26 rotation
  authenticates.
- No `100.x` address on the Mac: the harness reaches the model over LAN (virinci-wifi), not the
  tailnet, at the moment. Contradicts the script's chapter 8 claim; see open gates.

## Author fills (2026-12-29, second round)

- Price: $6,949.99 before tax; $8,173.68 with CA tax, 3yr protection, surge protector (spoken rounded).
- Recipe source: https://build.nvidia.com/spark/vllm/advanced
- Harness: DeepSeek Harness (confirmed).
- Vault: /Users/snudurupati/Vaults (Buddhi), Obsidian Sync paid sub. NOT git (script corrected).
- GitHub: https://github.com/snudurupati (CTA + checklist home).
- fail2ban/unattended-upgrades: NOT installed, not planned. ch07 rewritten to admit it.
- Travel/tailscale Mac: separate machine; ch08 Mac side simulated, Spark side real.
- API key for captures: ~/.ai_digest.env LLM_API_KEY on Spark; expands remotely only.
- Reality corrections applied to script: no second router (LAN + ufw), 103/121 GiB via free,
  262,144 tokens (256KiB) not "256K", launcher at ~/run-vllm.sh (no dot), no key-in-chat story.

## Graphics sign-off (2026-12-30, rule 13 gate)
- g003 card keeps "My local AI, on my desk."; spoken title stays in narration.
- Dark palette is job-local (E2 option b). style.json/brand.md untouched;
  deviation recorded in graphics-build/PLAN.md.
- E3 write-back approved and done: canonical check_parts.py gained --bg
  (#RRGGBB page colour; ink = distance from its luma). Re-measured here:
  0 false CLIPPED; the only edge-flag is g071's full-frame video plate.
- g071V2.mp4 confirmed keeper for the end card.
- g051 chip wording and caption approved as is. g070 ships the public URL row
  github.com/snudurupati. g007 numerals, g017 rendered NVIDIA Sync, g056 chip
  spelling: approved ("whatever it is, it's fine" for the screenshot rows).
- Chain: post-sign-off run recorded in graphics-build/checkpoints/chain-run.log.
  Rule 11 runs the audio half against transcript-cut.json; the video-vs-raw-
  footage half is N/A (no camera footage; picture is the generated plate).

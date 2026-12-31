# Shot list: sovereign-ai-desk-edition (v2, post-honesty rewrite)

Scene vocabulary from `styles/editorial/style.md`. No face in this video, so `head` beats become
breathing beats: brief title/pull-quote cards on plain `$bg`, grid at 6%. Never more than two dense
graphics without one of those between them.

Real terminal = scripted SSH capture on the Spark (`captures.json`, scrubbed at capture: hex-40
filtered, addresses masked to ranges, key expands remotely only). Rendered terminal = deterministic
typeset, for states the box cannot show. Photo slots = CC BY-SA 4.0 only, ledger in
`assets/refs/attribution.md`. Tailnet demo: Spark-side captures are real; Mac-side peers are
simulated panels (author's travel Mac holds the tailnet client), styled to match.

| # | Beat (anchor line) | Scene | Build | Source |
|---|--------------------|-------|-------|--------|
| 1.1 | cold open "Every prompt you send..." | takeover | grain + type-in, $bg | code |
| 1.2 | "somebody else's machine" | contrast | prompt cards flying into generic server | code |
| 1.3 | "I built the opposite" | map | wireframe draw-on (v3 geometry, brand tokens) | code |
| 1.4 | "262,000 token context" | chip | ch06-launcher real capture, --max-model-len highlight | real |
| 1.5 | hook lockup + CTA seed | breathing | title lockup | code |
| 2.1 | "restaurant versus your own kitchen" | analogy | plate/pan line art two-state | code |
| 2.2 | four reasons | strike-list | rows land on "One." ... "Four." | code |
| 2.3 | price reveal | takeover | $6,949.99 before tax / $8,173.68 all-in, count-up, held 6s | code |
| 2.4 | "a policy made about you, by them" | breathing | pull-quote card | code |
| 2.5 | "the honest ledger" | contrast | two columns equal weight, disadvantages not quieter | code |
| 3.1 | "five layers, bottom to top" | map | architecture build, one layer per sentence | reuse SVG |
| 3.2 | fuel tank | analogy | 128GB gauge, weights + KV on same line | code |
| 3.3 | three locks | analogy | gate/door/safe close in order | code |
| 4.1 | unboxing | slot | spark-oblique hero + spark-foam insert, CC credit chip | photo |
| 4.2 | "one Ethernet cable" | demo | cable-into-port line build | code |
| 4.3 | Sync setup | takeover | rendered UI (macOS), device names placeholdered | rendered |
| 4.4 | "about a hundred updates" | takeover | real apt + nvidia-smi attempt (real: N/A gag cut for ch06) | real |
| 5.1 | "plan and reality parted company" | contrast | the plan: air-gap diagram, builds confident | code |
| 5.2 | "no apt updates, no Docker pulls" | demo | plan diagram breaks under three red labels | code |
| 5.3 | "one cable, one subnet, one address" | takeover | real `ip route`/addr capture, LAN addr masked | real |
| 5.4 | firewall replaces isolation | panel | ch07-ufw capture beside flat-LAN map, honest caption | real |
| 5.5 | textbook settings (if you can afford it) | strike-list | router-mode settings land as advice card | code |
| 5.6 | "speed bumps... hobbies" | breathing | SSID/MAC icons dim | code |
| 6.1 | "where the money goes" | takeover | ch06-launcher real, flag highlights per sentence | real |
| 6.2 | "every time Sync disconnected" | demo | Sync UI disconnect moment rendered | rendered |
| 6.3 | "container was simply not there" | takeover | real docker ps + typewriter reveal | real |
| 6.4 | "life expectancy of my login session" | breathing | pull-quote card | code |
| 6.5 | "verify it three ways" | strike-list | policy/logs/401 checks strike in (real outputs) | real+code |
| 6.6 | "401 is the good answer" | lens | 401 zooms into meaning: API up + key asked | code |
| 6.7 | 103 of 121 gigs | unit-dots | 121 dots, 103 lit; `free -h` real strip under it | real |
| 6.8 | "disconnected Sync for twenty minutes" | breathing | clock hand + "still up" (real ch06-uptime capture) | real+code |
| 7.1 | "audit before trust" | panel | audit command list types in (ss, last, ufw) | real |
| 7.2 | good news | contrast | scoreboard: logins clean, keys-only hardening.conf, ufw table | real |
| 7.3 | "Look at the table" | takeover | ch07-ufw real capture, six rules, callouts on tailscale0 rows | real |
| 7.4 | host networking gotcha closed | panel | `-p` bypass diagram vs host-network path, one lit | code |
| 7.5 | "less good news, stated plainly" | contrast | 0.0.0.0 bind + cmdline-key rows, honest caption, equal weight | code |
| 7.6 | "two things I did not install" | breathing | fail2ban/unattended cards stay gray, not red | code |
| 8.1 | "one door through the wall" | analogy | tunnel between two garages, one door, key | code |
| 8.2 | tailnet peers | demo | real `tailscale status` Spark-side; Mac peers rendered to match | real+sim |
| 8.3 | "the hour I wasted" | demo | curl hang spinner, two causes as callouts | code |
| 8.4 | timeout vs refused | contrast | two terminal cards equal weight | code+real |
| 8.5 | verify sequence | takeover | real tailnet curl 200-with-key capture (`via tailnet: 200`) | real |
| 8.6 | key expiry warning | panel | admin console rendered, names placeholdered | rendered |
| 8.7 | phone on hotspot test | breathing | phone icon + hostname returns card | code |
| 9.1 | harness daily driver | demo | real DSH session on Mac (this chat is the harness; capture with user-visible placeholder) | real |
| 9.2 | address + key | panel | settings card, `<placeholders>` only | rendered |
| 9.3 | "test the endpoint on its own" | takeover | ch09-curl real: 401/200 stamps + five words back | real |
| 9.4 | "http, not https" | chip | URL highlight + tunnel note | code |
| 10.1 | "memory where I control" | analogy | vault folders build (Areas/Projects/Resources/Archives) | code |
| 10.2 | vault on disk | demo | real Obsidian window capture (note titles placeholdered) | real |
| 10.3 | "one paid subscription" | panel | Sync device-graph build, E2EE lock chip | code |
| 10.4 | git was the receipts answer | contrast | git five-command card, then strike-through to Sync card | code |
| 10.5 | "trusting a small company's cryptography" | breathing | pull-quote card | code |
| 11.1 | weekly ritual | panel | calendar card + ch11-weekly real run | real |
| 11.2 | "a hope, not a plan" | breathing | pull-quote card | code |
| 12.1 | "what did I actually get?" | map | architecture assembled, lit node by node | reuse SVG |
| 12.2 | "every prompt I write is a thought" | contrast | cloud db vs desk box, thought cards | code |
| 12.3 | limits, stated plainly | strike-list | three limits, no spin | code |
| 12.4 | checklist + repo | takeover | 12-point checklist holds ~20s, github.com/snudurupati pinned | code |
| 12.5 | attribution | takeover | CC BY-SA credits (ledger) | code |
| 12.6 | CTA | breathing | subscribe + repo | code |

Totals: ~52 beats over ~21 min. Real: 17 groups. Photo: 1 (spark-oblique + foam insert).
Reuse: architecture animation geometry, dgx-spark.svg + macbook-pro.svg as map hardware marks.

## Changes from v1 (post-CONFIRM + honesty pass)

- ch05 router beats rewritten: plan-vs-reality story, no fake isolation claim; beats 5.1-5.6.
- ch07 beats rewritten to the real audit: ufw table is a real capture, no fail2ban/unattended
  demo (they are named as not-installed, gray cards 7.6), keys-only backed by 00-hardening.conf.
- ch10 beats rewritten: Obsidian Sync is the system, git is the road not taken (10.4), no fake
  git-push demo.
- ch08: Spark side real, Mac peers simulated per author (travel Mac holds the tailnet client).
- ch06: memory dots read 103/121 (real `free`), not 95/128.
- ch09 9.3 is the 401/200 + five-words capture, key expanded remotely, chrome shows $VLLM_KEY.

## Blocks before the graphics checkpoint

- WhisperX re-align on re-rendered audio (running), then transcript.json rebuild + content gate.
- captures.json final recapture (running).
- Then: user approves this plan; rule 13 checkpoint builds every graphic and stops.

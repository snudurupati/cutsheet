# YouTube publish kit: sovereign-ai-desk-edition

File to upload: `../outputs/sovereign-ai-desk-edition-final-longform-2160p.mp4`
(HEVC 4K, 20:58.6, 2.1 GB, audio -14.2 LUFS. YouTube will re-encode; the upload takes a while.)

## Thumbnails

- `sovereign-ai-desk-edition-thumb-A.png` (1280x720, recommended): the banned cloud,
  the arrow, the video's own line-art character, the real Spark. Reads the whole
  premise with almost no words.
- `sovereign-ai-desk-edition-thumb-B.png` (1280x720, A/B alternate): rented-panel vs
  the box diptych.
- `*-feed-360.png` are the feed-size judges, both legible.
- Rebuild everything: `python3 ../graphics-build/make_thumbnails.py` (drawn at 3x,
  lanczos downscale, unsharp after the downscale only).
- `sovereign-ai-desk-edition.srt` (272 cues, English): upload it as the subtitle
  track and set it as the English track so it replaces YouTube's auto captions.
  Timings come from `outputs/transcript-cut.json`, the same word list every
  quality gate reads, so they cannot drift from the audio. Rebuild:
  `python3 ../graphics-build/make_srt.py`.

## Title candidates

1. **Stop Renting Your AI. Own It. Full DGX Spark Setup Guide** (recommended, 56 chars)
   Direct imperative from the video's own thesis, product name for search.
2. I Built a Private AI on My Desk: DGX Spark Full Setup Guide (59 chars)
   First-person story angle, strongest on browse.
3. How I Set Up My Local AI on a DGX Spark (Full Guide) (52 chars)
   The plain search-match title for "how to set up local AI".
4. Stop Renting Your AI: My Local AI Setup on DGX Spark (52 chars)
   Shortest, keeps the rent/own hook.

Recommended pairing: thumbnail A with title 1 (or title 2 for the A/B test). Thumbnail B
pairs with title 3.

## Description

```
Every prompt you send to a cloud AI gets filed on somebody else's machine. I built the
opposite: an NVIDIA DGX Spark on my desk serving a model with a 256K context window,
behind its own router, reachable only through a private Tailscale tunnel, driven by the
DeepSeek harness. This is the full build, including the parts that broke.

What the video covers: the five-layer architecture, unboxing and first boot, the second
router that was not actually isolating anything, serving Qwen3.8 Flash-Next FP4 with
vLLM, a security audit of my own box, Tailscale from Mac to Spark, the harness
configuration, memory with an Obsidian vault in git, and the weekly five-minute
maintenance routine.

Chapters
0:00 Why I stopped renting my AI
0:49 Restaurant vs kitchen: why run AI locally
2:53 The five-layer architecture
4:23 Hardware and first boot
5:29 The second router that was lying to me
7:52 Serving the model with vLLM
11:10 Hardening the Spark
13:26 Tailscale: the one door through the wall
15:45 The DeepSeek harness
17:06 Memory with Obsidian, git and GitHub
18:44 Keeping it healthy
19:21 What I actually got

Everything is built with code: the graphics are HyperFrames compositions, the cut is
FFmpeg, the transcript is WhisperX. The pipeline lives in my GitHub.

GitHub: https://github.com/snudurupati
Blog: https://www.nudurupati.co/
X: @srnudurupati
LinkedIn: in/snudurupati

Spark photography: Daniel Lu, Wikimedia Commons, CC BY-SA 4.0.
```

## Tags (250 chars, under the 500 limit)

```
local ai, dgx spark, nvidia dgx spark, vllm, self hosted ai, private ai, local llm, run llm locally, ai privacy, tailscale, deepseek harness, obsidian, home server, llm setup guide, on device ai, sovereign ai, qwen, ai for data engineers, hyperframes
```

## Category and settings

- Category: Science & Technology.
- Language: English. Attach the SRT above as an English (ASR correction, "No speaker's
  language" is not needed) subtitle track; it supersedes the auto captions, which
  mangle the product names ("Qwen3.8", "UFW", "vLLM", the GitHub URL). The video ships
  without burn-ins (house rule for long form), so this track is the caption surface.
- Visibility: premiere is worth it here. The channel benefits from the pre-premiere page,
  and a scheduled slot gives you one pass to fix the title before the notification goes out.
- Made for kids: no. Alert at publish: none.
- End screen: 20s of the recap outro leaves room; put a subscribe button and a best-next
  video (the dgx-private-inference build pairs naturally with this one).
- Pinned comment (post right after publishing):

```
The three things I would tell you before you buy a Spark: 1) the second router is not
optional, mine was bridging everything in access point mode for days before I noticed;
2) publish vLLM behind your tailnet from the first hour, not after the audit; 3) budget
an afternoon for the harness's model config, the parser flags matter more than the model name.
Ask me anything about the setup.
```

## Thumbnail alt text

"Dark card, white headline: Stop Renting Your AI. Own Your AI. A cloud in a red no-sign,
an orange arrow pointing to a drawing of a person beside a photo of an NVIDIA DGX Spark,
a FULL SETUP GUIDE chip."

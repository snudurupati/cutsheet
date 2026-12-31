# Narration draft v2: sovereign-ai-desk-edition

Source script: `~/Vaults/Buddhi/Areas/Local LLM/How I Set Up My Local AI Video Script.md`
Voice rules: `~/Projects/ai-personality/universal-personality.md`, plus the house no-em-dash rule.
This file is the spoken text, chapter by chapter. Everything under **Screen** is direction for
graphics and terminal capture, not spoken. Sign off on this text before any TTS renders.

v2 is the personality rewrite of v1. The facts, commands, and chapter order are the author's.
Plain connected sentences, judgments stated once, no performed enthusiasm.

`[CONFIRM]` marks blanks only the author can fill. They are listed as questions at the bottom.

---

## CH01 Hook

**Screen:** cold open on the architecture build animation (the wireframe draw-on), then hard cut to
real terminal tokens streaming from the Spark. Stat cards land on the beat: 150 mm, 256K context,
three locks.

**Say:**

Every prompt you send to a cloud AI gets filed on somebody else's machine. My notes. My client
work. The unfinished thoughts I would not read aloud in a room. A few weeks ago I built the
opposite of that. A box about 150 millimeters wide, serving a model with a 256K context window,
behind its own router, reachable only through a private tunnel, driven by the DeepSeek harness I
use for everything. I will show you every step of building it, including the parts that broke. By
the end you will have one on your desk too.

## CH02 Why run AI locally

**Screen:** `contrast` split, cloud chat on the left, local terminal on the right. The four reasons
run as a `strike-list`, one row landing per sentence. The honest part flips the frame: advantages
and disadvantages both stay on screen, weighted honestly.

**Say:**

Think of a restaurant versus your own kitchen. At the restaurant the food is good and somebody else
does the work. But the chef sees your order, the menu changes without telling you, and the prices
are set by people you will never meet. In your own kitchen you buy the groceries and you do the
cooking. But nobody knows what you ate. Local AI is the kitchen. There are four reasons I made the
switch.

One. Privacy. Prompts, files, and notes never leave my network.

Two. Continuity. The model I run today is the model I run next year. No silent updates. No retired
versions. When a hosted model changes without telling you, that is a policy made about you, by
them.

Three. Predictable cost. The hardware is a one-time purchase, and no per-token meter is running.
[CONFIRM: what you paid, one number, spoken]

Four. Control. I decide what the model can see, what it can touch, and who can reach it.

Now the honest ledger. A local model is weaker than the best hosted ones on some tasks. You pay for
the hardware up front. And you become the sysadmin, which is the job this whole video is about.

## CH03 The architecture

**Screen:** the five-layer build, one layer at a time, reusing the wireframe art. Then the
three-locks house diagram: front gate, front door, safe.

**Say:**

Here is the whole thing on one page. Five layers, bottom to top.

Hardware: an NVIDIA DGX Spark. GB10 chip, 128 gigabytes of unified memory.

Model server: vLLM in Docker, an OpenAI-style API on port 8000, protected by an API key.

Model: Qwen3.8 Flash-Next, quantized to FP4, with a 262,144 token context.

Network: a second router, a firewall on the Spark, and Tailscale.

And client plus memory: the DeepSeek harness on my MacBook Pro, with an Obsidian vault in git for
memory.

Think of the 128 gigabytes as a fuel tank. The model weights and the conversation cache both draw
from the same tank, so a bigger tank is what lets you run a bigger engine for longer.

Security works like a house with three locks. The second router is the front gate. The firewall and
SSH keys on the Spark are the front door. The API key is the safe in the bedroom. Somebody has to
get past all three to touch my model.

## CH04 Hardware and first boot

**Screen:** Spark beauty shot (rendered from the SVG likeness), Ethernet into the second router,
NVIDIA Sync window, DGX Dashboard firmware page. Then real terminal capture: the apt update run,
the package count, `nvidia-smi`.

**Say:**

Unboxing takes five minutes. The real work is what comes after. I plugged the Spark into the second
router, not my main one, and went through the DGX OS first-boot setup. Then I installed NVIDIA Sync
on the Mac. Sync sets up the SSH keys and port forwarding for you, which beats hand-rolling them on
day one.

Before anything else, update everything. I did firmware through the DGX Dashboard, because that is
the path NVIDIA supports and it handles the ordering and the reboots. Then the regular packages. I
had about a hundred updates waiting, so do not start this mid-job. And know that the model server
stops on every reboot, until we fix that in chapter six.

## CH05 The second router

**Screen:** `analogy` two-router diagram building in two states: bridged (bad, packets flow
anywhere) then router mode (good, Spark isolated on its own subnet). Settings list lands as rows.
Redact or placeholder every subnet and device name on screen.

**Say:**

I started with a full air gap. A travel router with nothing plugged into its WAN port. The safest
option, and it got annoying fast, because no internet means no apt updates, no Docker pulls, and no
model downloads. So I plugged the WAN port into my main router and kept the Spark on its own
network.

Except my travel router was in access point mode, which just bridges the Spark onto the main
network. It was not isolating anything while pretending to. I switched it to router mode. Now the
Spark sits on its own subnet behind its own firewall, and nothing on my main network can start a
conversation with it. That is also why I need Tailscale later.

[CONFIRM: your subnets and router model, for the on-screen diagram]

The settings that matter. Router mode, on a different subnet than your main network. WPA2 or WPA3
with a random passphrase, twenty characters or more. WPS off. UPnP off. No port forwards, no DMZ,
remote admin off. A strong admin password and current firmware. A DHCP reservation, so the Spark
keeps the same address.

I also hid the SSID, turned on the router firewall, blocked WAN pings, and set a MAC allowlist for
four machines. My honest take: those four are speed bumps. An SSID shows up in any scanner and MAC
addresses can be spoofed. Do the real settings first and treat these as hobbies.

## CH06 Serving the model with vLLM

**Screen:** terminal takeover for the serve flags, one flag highlighted per sentence. Then the
detective arc: symptom (Sync disconnect, model gone), the `docker ps` reveal (container GONE, not
crashed), the cause (the recipe's stop-and-remove), the fix (own script, detached, restart policy).
The 20-minute disconnect test gets its own beat. Real captures where possible.

**Say:**

vLLM is the engine that loads the model and serves it over an API. I run it in Docker, using a
community image built for the Spark, starting from a published recipe for this exact model on this
exact box. [CONFIRM: source and link of the recipe, spoken once]

A few of the flags are worth knowing, because they are where the money goes. The max-model-len flag
at 262,144 is the 256K context. KV cache at fp8, and GPU memory utilization at 0.8, are how the
weights and the conversation cache fit inside 128 gigabytes with room left for the operating system.
The speculative config makes the model draft a few tokens ahead and check them, which is where most
of the speed comes from. The reasoning parser, the tool call parser, and auto tool choice return
thinking and tool calls in a shape the harness understands. And max-num-seqs at 8 lets eight
requests run at once.

Now the part that broke. I launched the model from NVIDIA Sync, and every time Sync disconnected,
the model disappeared. It was not crashed. It was gone. I checked docker ps and the container was
simply not there. The recipe script stops and removes the container when it exits, so my model had
the life expectancy of my login session. The fix was to stop using it for launching and write my
own: detached, with a restart policy, so it survives disconnects and reboots alike.

First, the key. Generate it, then store it in a file only you can read.

Then the run script. Docker run, detached, with a restart policy of unless-stopped. Host networking,
GPU access, the model cache mounted in. And the serve command with those flags from a minute ago.

Verify it three ways. The container reports the restart policy you asked for. The logs show the
model loading. And curl hits the models endpoint and gets a 401. A 401 is the good answer here: the
API is up and asking for a key. Loading takes a few minutes, and the GPU settles at about 95 of the
128 gigabytes.

Then the test that actually matters. I disconnected Sync for twenty minutes. The container was still
up.

## CH07 Hardening the Spark

**Screen:** the audit as a two-column scoreboard. Four greens (my keys only, no failed logins, no
strangers, no mystery containers) and four reds (password SSH on, firewall off, API on every
interface, key visible in the process list). Each fix strikes a red in turn. Real captures for
audit + fixes; placeholders everywhere else.

**Say:**

The first thing I did was audit my own box, and I audited it before I trusted it. I checked who had
logged in, what was listening, what was running, what was scheduled, and which containers existed.

The good news. Every login was my own key from my own machines. No failed attempts. No strange
processes. No unknown users, cron jobs, or containers.

The bad news. Password SSH was still on. The firewall was off. The API listened on every interface.
And the API key was sitting in the process list for anyone who thought to look. I had also pasted
that key into a chat, so I rotated it. And on setup day my machines had connected over public IPv6
addresses, which was my cue to make sure nothing was reachable from outside.

Four fixes.

Fix one: keys only for SSH. Turn password authentication off, reload the daemon, verify it stuck.
Keep your current session open and test a second one before you close anything, because nothing
ends a hardening chapter faster than locking the author out.

Fix two: a firewall that denies everything except my LAN and my tailnet. Allow SSH first. Deny
incoming, allow outgoing, then four allow rules: SSH and the API from the LAN, and the same two over
the Tailscale interface. One gotcha. If you publish container ports with dash-p, Docker can bypass
the firewall. I use host networking with no published ports, so ufw applies.

Fix three: rotate the key and prove the old one is dead. Three curl calls. No key, old key, new key.
You want 401, 401, 200.

Fix four: patches that do not depend on me remembering. Unattended upgrades and fail2ban, installed
and enabled.

One thing I have not done yet. The key is still passed on the command line, so it shows up in the
process list for any local user. Moving it into an environment variable is next. On a one-user box
behind three locks the risk is low, and I would rather say so than hide it.

## CH08 Tailscale

**Screen:** tailnet admin page (redacted names/IPs), then the phone-on-cellular test. The
timeout-vs-refused lesson gets a `contrast` card: timeout = silently dropped, refused = nothing
listening.

**Say:**

The second router hides the Spark from my main network. Tailscale is the one door I cut through the
wall, and only my own devices have a key to it. Think of a private tunnel between two garages. Every
device gets a stable address that starts with 100, the traffic is encrypted, and there is no port
forwarding. Install it on the Spark and on every device that needs to reach it, then add the two
firewall rules from the last chapter.

Now, the hour I wasted. My harness could not reach the model over Tailscale and curl just hung. Two
causes. The firewall only allowed my LAN subnet, and my Mac was not actually on the tailnet. The
peer I could see was the one NVIDIA Sync made, not my Mac's own client.

The rule of thumb, and it is worth tattooing somewhere: a timeout means something is silently
dropping your packets. A refused connection means nothing is listening. They are different problems
and they have different fixes.

So, verify. Install the Mac client. Confirm the Mac has its own 100-address. Tailscale ping the
Spark. Curl the models endpoint, and a 401 means you are through.

Then make it stick. On the Mac, launch Tailscale at login and leave it connected. On the Spark, the
daemon should report enabled. In the admin console, disable key expiry on the Spark, because node
keys expire after a while and it breaks silently, on the one day you are traveling. And the final
test: phone on cellular hotspot, SSH to the Tailscale address, hostname comes back.

## CH09 The DeepSeek harness

**Screen:** harness settings (address + key fields, placeholders), then a real task running end to
end on the Mac, tokens streaming. Capture: real screen recording from the Mac through the tailnet
if feasible, else rendered UI.

**Say:**

This is the part I use every day, for everything. [CONFIRM: one line on what the harness is and why
you picked it]

It needs two things from the Spark: an address and a key. The address is the Tailscale one, port
8000, v1. The key is the one we generated in chapter six. When I moved from the LAN address to the
Tailscale address I changed one URL and it worked. The model name is whatever vLLM serves, in my
case Qwen3.8 Flash-Next FP4. Tool calling and thinking work because of those parser flags from
chapter six.

Before you blame the harness, test the endpoint on its own. One curl, one chat completion, five
words back. And yes, the URL says http, not https. That is fine here, because Tailscale already
encrypts the tunnel.

[CONFIRM: the exact setting names in the harness, for the on-screen settings shot]

## CH10 Memory with Obsidian, git and GitHub

**Screen:** Obsidian vault (real, on this Mac, names scrubbed as needed), GitHub private repo page,
same note on a second device. The filing-cabinet analogy as an `analogy` build: cabinet, receipts,
safe-deposit box.

**Say:**

A model forgets everything when the session ends, so memory has to live somewhere I control. Mine
lives in plain markdown files in an Obsidian vault called Buddhi, organized as Areas, Projects,
Resources, and Archives. Think of a filing cabinet where every change gets a dated receipt, plus a
second copy in a safe-deposit box. Obsidian is how I read and edit the notes. Git is the receipts:
history, undo, merging. GitHub is the safe-deposit box and the hub every device syncs through. The
harness reads and writes the same files I do, so what it learns is something I can open, read, and
correct.

[CONFIRM: which folder or instructions file the harness uses as memory]

How it syncs across devices: git moves the vault, and Obsidian is the window I use to see it on each
one. [CONFIRM: Obsidian Git plugin or Obsidian Sync, per device]

Set it up in five commands. Init. Gitignore the workspace files, the system files, and any env file.
Commit. Add the remote. Push. On a second device, clone once and then loop: pull, edit, commit,
push.

Two warnings. The repo must be private, and API keys never go in it. And one honesty. GitHub is the
one piece of this build that is not local. I chose that trade on purpose, for sync and history. If a
note is too sensitive for that, keep it in a folder that is gitignored.

## CH11 Keeping it healthy

**Screen:** calendar reminder card, then the weekly check running as terminal capture. The monthly
list as three rows.

**Say:**

Hardening is not a one-time job. Once a week I spend five minutes on it. Who is logged in, recent
logins, failed SSH attempts, what is listening, firewall status, container list, pending updates.
Once a month: apply updates, check firmware in the DGX Dashboard, and read the authorized keys file
for a key you do not recognize. And reboot once on purpose, to prove the model and the firewall come
back on their own. A recovery you have never tested is a hope, not a plan.

## CH12 Sovereignty

**Screen:** architecture animation returns, fully built this time. No face exists in this video, so
the end state of the map is the closing shot, then the checklist card, then CTA card.

**Say:**

So what did I actually get? A model that answers me, on hardware I own, behind locks I set, with
memory I can open in a text editor. But the real thing is bigger than that. Every prompt I write is
a thought. When my thoughts live in somebody else's database, they fall under their policies, their
breaches, and their price changes. When they live on a box on my desk, they stay in a room I locked.
Sovereignty does not mean disconnected. I use the internet all day. It means I decide who is inside.

Now the limits, stated plainly. I am not a security professional. I audited my own box, and that is
not a penetration test. The model I run is not the best one available. And GitHub holds a copy of my
notes. This is what worked for me. You should chart your own path.

There is a twelve-point checklist for the whole build. It is on screen now, and pinned in the repo.
Run it top to bottom before you call your setup done.

[CTA: links and repo with the full recipe]

---

## [CONFIRM] items to fill before TTS lock

1. CH02: the purchase price, as one spoken number.
2. CH05: subnet ranges and the router model for the diagram (placeholders on screen regardless).
3. CH06: the source and link of the published recipe, named once aloud.
4. CH09: one line on what the DeepSeek harness is and why you picked it.
5. CH09: exact setting names in the harness for the settings shot.
6. CH10: which folder / instructions file the harness uses as memory.
7. CH10: Obsidian Git plugin or Obsidian Sync, and on which devices.
8. CH12: CTA links (blog, GitHub, LinkedIn, X, repo URL).

## What v2 changed over v1

- Applied `universal-personality.md`: shorter sentences, judgments stated once, no performed
  enthusiasm, no bullet-reading cadence. The author's own lines (kitchen, fuel tank, three locks,
  thoughts in somebody's database) are kept because they are good and because they are his.
- Added a named-coercion line to CH02 (the silent model update is a policy made about you) and let
  CH12 keep its weight without stacking on top of it.
- CH05: "it was not isolating anything while pretending to" replaces the softer original phrasing.
- CH06: "the life expectancy of my login session"; flags paragraph now opens by saying why the
  viewer should care (that is where the money goes).
- CH08: the timeout/refused rule kept verbatim, given one honest gloss instead of two.
- CH11: "a recovery you have never tested is a hope, not a plan."
- The one permitted "not X" figure is spent in CH06 (not crashed, it was gone). Everywhere else it
  was cut.

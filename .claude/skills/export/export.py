#!/usr/bin/env python3
"""Promote the newest real render to one unambiguous final file, retire the
superseded drafts, and (optionally) reclaim scratch.

Two rules make this safe enough to trust, and both live HERE, in the script,
not in a prompt, so a future session cannot talk itself past them:

  1. Dry run by default. Nothing happens without --apply.
  2. Nothing newer than the deliverable is ever deleted, compared by mtime.

Never source footage. Never the outputs folder wholesale.

Usage:
  export.py <job-dir> [--apply] [--reclaim]

  --apply    promote, record deliverable.json, retire the drafts
  --reclaim  also clear the render caches and retire the lossless master
             (finished.mov) once the final MP4 has verified against it
"""
import os, re, sys, shutil, json, time, subprocess, array, math

# Matched by STEM, not by full name: a base cut carried as .mov (to keep audio lossless
# through to finishing) is the same durable artefact as one carried as .mp4, and naming
# only the .mp4 listed it for retirement.
KEEP_ALWAYS_STEMS = ('base-cut', 'transcript-cut', 'audio-plan', 'sections',
                     'deliverable', 'base-audio')


def _keep_always(name):
    stem = name.rsplit('.', 1)[0]
    return stem in KEEP_ALWAYS_STEMS


class _KeepAlways(tuple):
    """Behaves like the old tuple for `in` tests, but matches on stem."""
    def __contains__(self, name):
        return _keep_always(name)


KEEP_ALWAYS = _KeepAlways((
    'base-cut.mp4',            # the base cut. Reopening the job needs it
    'transcript-cut.json',     # remapped transcript
    'audio-plan.json',         # so a re-render re-applies the same plan
    'sections.json',
    'base-audio.wav',          # the voice alone: a music claim is fixed by remixing THIS
))                             # (with audio-plan.json) and muxing onto the final's video
# heavy, regenerable, and not the deliverable
RECLAIMABLE_DIRS = ('outputs/segments', 'outputs/face', 'graphics-build/parts')
# Render CACHES by contract: the pipeline writes only generated files here (renders,
# per-segment splices, deflicker command lists, HyperFrames' own work-* folders left
# by a killed render). They were never in the list above, so every shipped job kept
# them: ~45GB across 02-04 on 2026-09-24. holds_source() is too blunt for them (a
# generated .txt or a HyperFrames work .html reads as "source"), so they are guarded
# only against AUTHORED files, which the pipeline never writes into a cache.
CACHE_DIRS = ('graphics-build/renders', 'outputs/splice-work', 'outputs/screen-work',
              'outputs/review', 'graphics-build/previews')   # previews: the checkpoint's per-graphic clips
AUTHORED_EXT = ('.mjs', '.py', '.md', '.css', '.sh', '.swift', '.ts')
GENERATED_NAMES = ('copy-table.md',)   # written into previews/ by dom_checks.mjs at the checkpoint
RECLAIMABLE_FILES = ('outputs/th1080.mp4', 'outputs/sc1080.mp4', 'outputs/sc2160.mp4',
                     'outputs/base-assembled.mov', 'outputs/graphics-head.mp4',
                     'outputs/voice48.wav', 'outputs/concat.txt', 'outputs/segjobs.txt',
                     'graphics-build/ocr-bin-exe',                 # compiled from its source on demand
                     'outputs/demo-scene.mp4.key')   # a rebuild key, stale once the demo scene is gone
# Superseded drafts: every render in outputs/ that is neither the promoted final
# nor something KEEP_ALWAYS names. Each is regenerable from the base cut plus the
# scripts, and one of them is usually byte-identical to the final it was promoted
# from. The mtime guard below still applies to every one of them.
DRAFT_SUFFIXES = ('.mp4', '.mov', '.mkv')


def human(n):
    for u in ('B', 'KB', 'MB', 'GB'):
        if n < 1024:
            return f"{n:.0f}{u}"
        n /= 1024
    return f"{n:.1f}TB"


SOURCE_EXT = ('.html', '.mjs', '.js', '.json', '.py', '.md', '.css', '.srt', '.txt',
              '.ttf', '.otf', '.woff2')


def holds_source(p):
    """True if a reclaim target contains build source rather than heavy renders.

    RECLAIMABLE_DIRS names directories by convention, and the convention drifts:
    on 02-first-agent graphics-build/parts held the twelve generated HTML
    compositions, 112KB of reviewed source, not the ProRes renders the name
    implies. Deleting build source to reclaim kilobytes is never the trade, and
    hard rule 8 says the build source is durable.
    """
    if os.path.isfile(p):
        return p.endswith(SOURCE_EXT)
    for r, _, fs in os.walk(p):
        for f in fs:
            if f.endswith(SOURCE_EXT):
                return True
    return False


def holds_authored(p):
    for r, _, fs in os.walk(p):
        for f in fs:
            if f.endswith(AUTHORED_EXT) and f not in GENERATED_NAMES:
                return True
    return False


def tree_size(p):
    if os.path.isfile(p):
        return os.path.getsize(p)
    return sum(os.path.getsize(os.path.join(r, f))
               for r, _, fs in os.walk(p) for f in fs)



def _ff(*a):
    return subprocess.run(a, capture_output=True)


def quiet_floor_db(path, start, dur):
    """10th-percentile short-window RMS, in dBFS, over [start, start+dur).

    The percentile is the point: during speech pauses a music bed holds the level
    up off the noise floor, so the QUIET end of the distribution is what separates
    a mix that has a bed from one that does not. Mean level cannot see a bed at
    -30 LUFS under a -21 LUFS voice. It moves by tenths of a dB.
    """
    r = _ff('ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(dur), '-i', path,
            '-map', 'a:0', '-ac', '1', '-ar', '8000', '-f', 's16le', '-')
    pcm = array.array('h'); pcm.frombytes(r.stdout[:len(r.stdout) // 2 * 2])
    if not pcm:
        return None
    win, rms = 800, []                      # 100ms windows
    for i in range(0, len(pcm) - win, win):
        acc = sum(v * v for v in pcm[i:i + win]) / win
        rms.append(10 * math.log10(acc / (32768.0 ** 2) + 1e-12))
    if not rms:
        return None
    rms.sort()
    return rms[len(rms) // 10]


def music_is_present(path, plan, verbose=True):
    """Assert the render actually carries the music bed the plan describes.

    Gates the promotion on CONTENT, not on a filename or an mtime. A render that
    the plan names but that does not contain the bed is a stale or wrong file, and
    promoting it would ship the video silent under the hook and the close.
    """
    places = (plan.get('music') or {}).get('placements') or []
    if not places:
        return True, 'plan declares no music'
    spans = [(float(p['start']), float(p['start']) + float(p['trim'][1] - p['trim'][0]))
             for p in places]
    a0, a1 = spans[0]
    inside = (a0 + 5.0, min(20.0, max(5.0, a1 - a0 - 8.0)))
    # Measure where the TRACK is actually playing, not a fixed 5s in. On 05-agent-swarm the
    # bed opened with ~20s of near-silent cinematic intro (the track's own floor 7 dB below its
    # body), so the fixed window read -0.7 dB while 30-100s read +12.5 dB over the voice alone:
    # a false refusal. Pick the 15s window inside the first placement where the track's own
    # quiet floor is highest; the 4 dB threshold is unchanged.
    track = (plan.get('music') or {}).get('track')
    job = os.path.dirname(os.path.dirname(os.path.abspath(path)))
    tpath = os.path.join(job, track) if track else None
    if tpath and os.path.exists(tpath):
        t0 = float(places[0]['trim'][0]); best = None
        for off in range(0, max(1, int(a1 - a0 - 20)), 5):
            f = quiet_floor_db(tpath, t0 + off, 15.0)
            if f is not None and (best is None or f > best[0]):
                best = (f, off)
        if best:
            inside = (a0 + best[1], 15.0)
    dur = float(_ff('ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                    '-of', 'csv=p=0', path).stdout or 0)
    gap = None
    for t in range(int(spans[0][1]) + 30, int(dur) - 40, 20):
        if all(not (s - 10 < t < e + 10) for s, e in spans):
            gap = (float(t), 20.0); break
    if gap is None:
        return True, 'no music-free window to compare against'
    fi = quiet_floor_db(path, *inside)
    fo = quiet_floor_db(path, *gap)
    if fi is None or fo is None:
        return False, 'could not measure audio'
    if verbose:
        print(f"      music window {inside[0]:.0f}s floor {fi:.1f} dBFS | "
              f"music-free {gap[0]:.0f}s floor {fo:.1f} dBFS | delta {fi - fo:+.1f} dB")
    return (fi - fo) >= 4.0, f'bed lifts the quiet floor by {fi - fo:.1f} dB (need >= 4.0)'



def probe_codecs(path):
    out = _ff('ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,codec_name',
              '-of', 'csv=p=0', path).stdout.decode()
    v = a = '?'
    for line in out.strip().splitlines():
        name, kind = (line.split(',') + ['', ''])[:2]
        if kind == 'video':
            v = name
        elif kind == 'audio':
            a = name
    return v, a


def probe_height(path):
    """The delivery height of the master, for the final's name (rule 12/4): a name is a
    claim about the file. `2160p` was hardcoded for years and would have named a 1080p
    deliverable 2160p on any job whose source was 1080."""
    out = _ff('ffprobe', '-v', 'error', '-select_streams', 'v:0',
              '-show_entries', 'stream=height', '-of', 'csv=p=0', path).stdout.decode()
    try:
        return int(out.strip())
    except ValueError:
        raise SystemExit(f"cannot probe the video height of {path}; refusing to name the final")


def verify_promoted(src, final):
    """A remux is only correct if the picture survived it untouched and the sound
    is still there. Size cannot tell you that once the container changed."""
    def dur(p):
        return float(_ff('ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                         '-of', 'csv=p=0', p).stdout or 0)
    def vhash(p):
        r = _ff('ffmpeg', '-v', 'error', '-i', p, '-map', '0:v:0', '-c', 'copy',
                '-f', 'md5', '-')
        return r.stdout.decode().strip()
    ds, df = dur(src), dur(final)
    if abs(ds - df) > 0.05:
        print(f"      VERIFY FAIL: duration {ds:.3f} -> {df:.3f}")
        return False
    hs, hf = vhash(src), vhash(final)
    if hs != hf:
        print(f"      VERIFY FAIL: video stream changed in the remux")
        return False
    _, af = probe_codecs(final)
    if af == '?':
        print("      VERIFY FAIL: no audio stream in the promoted file")
        return False
    print(f"      verified: {df:.2f}s, video stream md5 identical, audio {af}")
    return True


def pick_deliverable(job, outdir, jobname, plan_path):
    """The deliverable is the file the finishing stage RECORDED, not the newest
    render by mtime and not the newest *.mp4.

    On 2026-08-31 the mtime picker filtered candidates to '.mp4', so it could not
    see finished.mov at all: it planned to promote graphics-pass.mp4 (no music, no
    sound effects) and to retire the only file that had them. Two earlier sessions
    had already hit the same .mov/.mp4 split and patched it for the keep-list only.
    A denylist of stems cannot fix this class of bug. Gating on what the plan knows can.
    """
    existing = [f for f in sorted(os.listdir(outdir)) if f.startswith(f'{jobname}-final')]
    if not existing:
        # A job folder renamed after it shipped (01-robotics-as-de became
        # 2.1-robotics-as-de) leaves the deliverable record as the only true
        # name. The prefix test alone misreads the shipped file as absent, and
        # with the plan's output retired too, reclaim refuses to run at all.
        dj0 = os.path.join(outdir, 'deliverable.json')
        if os.path.exists(dj0):
            shipped_name = json.load(open(dj0)).get('name', '')
            if shipped_name and os.path.exists(os.path.join(outdir, shipped_name)):
                existing = [shipped_name]
    plan = {}
    if os.path.exists(plan_path):
        plan = json.load(open(plan_path))
    named = plan.get('output')
    if named:
        src = os.path.join(job, named) if not os.path.isabs(named) else named
        if not os.path.exists(src):
            if existing:
                return None, 'already', existing[0]
            return None, None, (f"audio-plan.json names {named} as the finishing output, "
                                f"but it does not exist. Refusing to guess at another file.")
        ok, why = music_is_present(src, plan)
        if not ok:
            return None, None, (f"REFUSING TO PROMOTE {named}: {why}.\n"
                                f"The plan says this render carries a music bed and it does not. "
                                f"Re-run finishing; do not promote and do not reclaim.")
        return src, os.path.basename(src), f'named by audio-plan.json ({why})'

    # No plan output recorded (a job finished before this field existed). Fall back
    # to the newest render of ANY video extension, and say out loud that it is a guess.
    cands = [f for f in os.listdir(outdir)
             if f.endswith(DRAFT_SUFFIXES) and not f.startswith(f'{jobname}-final')
             and f not in KEEP_ALWAYS
             and f not in ('th1080.mp4', 'sc1080.mp4', 'sc2160.mp4', 'graphics-head.mp4')]
    if not cands:
        if existing:
            return None, 'already', existing[0]
        return None, None, 'no candidate renders found'
    newest = max(cands, key=lambda f: os.path.getmtime(os.path.join(outdir, f)))
    return (os.path.join(outdir, newest), newest,
            'GUESSED by mtime. audio-plan.json records no "output". Check this is right.')


def do_reclaim(job, deliverable_mtime, apply_, skip=()):
    """Caches, reclaimable renders and run logs. Guarded: never anything newer than the
    deliverable, never build source. Runs on an already-promoted job too.
    skip: paths main() already lists as RETIRE, so a dry run does not count them twice."""
    print("\nRECLAIM")
    outdir = os.path.join(job, 'outputs')
    total, seen = 0, set(skip)
    for rel in RECLAIMABLE_DIRS + RECLAIMABLE_FILES:
        p = os.path.join(job, rel)
        if rel in seen or not os.path.exists(p):
            continue
        seen.add(rel)
        # GUARD: never delete anything newer than the deliverable
        if os.path.getmtime(p) > deliverable_mtime:
            print(f"      SKIP {rel}: newer than the deliverable, never deleted")
            continue
        # GUARD: never sweep build source out of a reclaim target
        if holds_source(p):
            print(f"      SKIP {rel}: holds build source, not regenerable renders")
            continue
        sz = tree_size(p)
        total += sz
        print(f"      {rel}  ({human(sz)})")
        if apply_:
            shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    # caches: file by file, so one recent file does not keep 12GB of old renders
    for rel in CACHE_DIRS:
        p = os.path.join(job, rel)
        if not os.path.isdir(p):
            continue
        if holds_authored(p):
            print(f"      SKIP {rel}: holds authored files, not a cache")
            continue
        sz = kept = 0
        for r, _, fs in os.walk(p):
            for f in fs:
                fp = os.path.join(r, f)
                if f != '.DS_Store' and os.path.getmtime(fp) > deliverable_mtime:   # Finder metadata is not work
                    kept += 1
                    continue
                sz += os.path.getsize(fp)
                if apply_:
                    os.remove(fp)
        if apply_:
            # the cache dir itself goes too once empty (human 2026-09-30: emptied *-work
            # folders left behind read as an unfinished cleanup)
            for r, ds, fs in os.walk(p, topdown=False):
                if not os.listdir(r) or (os.listdir(r) == ['.DS_Store'] and kept == 0):
                    if os.path.exists(os.path.join(r, '.DS_Store')):
                        os.remove(os.path.join(r, '.DS_Store'))
                    os.rmdir(r)
        total += sz
        note = f", {kept} file(s) newer than the deliverable kept" if kept else ""
        print(f"      {rel}/  ({human(sz)}{note})")
    # run logs: build, render, gate and mix logs are scratch once the job ships. Top
    # level of outputs/ and graphics-build/ only; the mtime guard still applies.
    for d in ('outputs', 'graphics-build'):
        dp = os.path.join(job, d)
        for f in sorted(os.listdir(dp)) if os.path.isdir(dp) else []:
            fp = os.path.join(dp, f)
            # 2026-10-28 (02-data-profiling, human: "a bunch of .log and .key files"): a sidecar whose
            # render is gone (graphics-pass.mov.json, finished.mov.key after the master retires) is
            # scratch too; it describes a file that no longer exists
            orphan = (f.endswith('.key') or re.search(r'\.(mov|mp4)\.json$', f)) and \
                not os.path.exists(os.path.join(dp, re.sub(r'\.(key|json)$', '', f)))
            if (f.endswith('.log') or orphan) and os.path.isfile(fp) and os.path.getmtime(fp) <= deliverable_mtime:
                total += os.path.getsize(fp)
                print(f"      {d}/{f}")
                if apply_:
                    os.remove(fp)
    # ---- generic sweep: outputs/ is scratch unless the record or a keep family says otherwise ----
    # The named lists above match by convention, and the convention drifts. Closing out
    # 2.5-robotics-dq (2026-12-03) left 15GB behind that no list named: work-base/ (the
    # splice cache under a name the CACHE_DIRS list never saw), _inspect/_speck-*/
    # _box-montage*/judge-pngs-* scratch dirs, base-audio-v2..v7.wav (.wav is not a draft
    # suffix, so even the draft sweep cannot see old audio versions), and
    # demo-scene-oldinset.mp4.bak (.bak hides a render from DRAFT_SUFFIXES). The skill
    # contract says --reclaim "leaves nothing behind but the record", so implement that
    # literally: KEEP is the whitelist (resolve shipped through deliverable.json, never a
    # prefix), everything else in outputs/ goes. Same guards as everywhere else: never a
    # symlink (d8a6fa2), never newer than the deliverable, never a dir with authored files.
    dj2 = os.path.join(outdir, 'deliverable.json')
    jobname = os.path.basename(job)
    if not os.path.exists(dj2):
        print("      SKIP generic sweep: no deliverable.json. Refusing to sweep outputs/ "
              "without a record of what shipped.")
    else:
        rec = json.load(open(dj2))
        entries = sorted(os.listdir(outdir))
        shipped = set()
        for f in entries:
            fp = os.path.join(outdir, f)
            if os.path.isfile(fp) and not os.path.islink(fp) and (
                    f == rec['name'] or
                    (os.path.getsize(fp) == rec['bytes']
                     and abs(os.path.getmtime(fp) - rec['mtime']) < 2)):
                shipped.add(f)
        for o in rec.get('alsoShipped', []):
            if o.get('name') in entries:
                shipped.add(o['name'])

        # keep families: the durable records, versioned or not. A versioned name is kept
        # only while it is current (highest -vN) or a kept symlink points at it; the
        # superseded versions are drafts the draft sweep could never see (wrong suffix).
        FAMILY = re.compile(r'^(base-cut|base-audio|base-screen|transcript-cut|audio-plan'
                            r'|sections|deliverable)(?:-v(\d+))?(\.[^.]+)$')
        fam_of = {f: FAMILY.match(f) for f in entries}
        maxv = {}
        for f in entries:
            m = fam_of[f]
            if m and not os.path.islink(os.path.join(outdir, f)) \
                    and os.path.isfile(os.path.join(outdir, f)):
                k = (m.group(1), m.group(3))
                maxv[k] = max(maxv.get(k, -1), int(m.group(2) or -1))
        link_targets = {os.path.basename(os.path.realpath(os.path.join(outdir, f)))
                        for f in entries if os.path.islink(os.path.join(outdir, f))}
        # symlink targets are always kept here too: a stem-kept pointer (base-cut.mov)
        # must never dangle (rule 8: the job always reopens from the base cut).

        for f in entries:
            rel = f'outputs/{f}'
            p = os.path.join(outdir, f)
            if rel in seen or f == '.DS_Store' or os.path.islink(p):
                continue
            if f in shipped or f in ('transcript-readable.txt',):
                continue
            if f.endswith('.srt') or f.startswith('youtube-'):
                continue   # publish sidecar (the skill's keep list). 2026-12-11: the
                           # generic sweep retired 02-data-profiling.srt from outputs/,
                           # where publishing kept it before jobs grew a publish/ folder
            if f.startswith(f'{jobname}-final') or '-final-' in f:
                continue      # belt and braces: a final is never scratch
            m = fam_of[f]
            if m and (f in link_targets or
                      int(m.group(2) or -1) == maxv[(m.group(1), m.group(3))]):
                continue
            if os.path.getmtime(p) > deliverable_mtime:
                print(f"      SKIP {rel}: newer than the deliverable, never deleted")
                continue
            if os.path.isdir(p):
                if holds_authored(p):
                    print(f"      SKIP {rel}: holds authored files, not a cache")
                    continue
                # harder than the named RECLAIMABLE_DIRS guard: a dir whose own mtime is
                # old can still hold a file pulled yesterday (a frame pull for the
                # thumbnails lives here between runs). One recent file saves the dir.
                if any(os.path.getmtime(os.path.join(r, fn)) > deliverable_mtime
                       for r, _, fs in os.walk(p) for fn in fs):
                    print(f"      SKIP {rel}: holds a file newer than the deliverable")
                    continue
                sz = tree_size(p)
                total += sz
                print(f"      {rel}/  ({human(sz)})  scratch dir")
                if apply_:
                    shutil.rmtree(p)
            else:
                sz = os.path.getsize(p)
                total += sz
                print(f"      {rel}  ({human(sz)})  scratch")
                if apply_:
                    os.remove(p)
    print(f"      total reclaimable: {human(total)}")



def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        return 2
    job = args[0].rstrip('/')
    apply_ = '--apply' in args
    reclaim = '--reclaim' in args
    # The lossless master goes under --reclaim (human, 2026-09-24): once the final MP4
    # verifies against it, its picture is bit-identical and a music claim is fixed from
    # base-audio.wav (kept), so the master buys nothing a shipped job needs.
    drop_master = reclaim

    outdir = os.path.join(job, 'outputs')
    jobname = os.path.basename(job)

    plan_path = os.path.join(outdir, 'audio-plan.json')
    src, newest, how = pick_deliverable(job, outdir, jobname, plan_path)
    if src is None:
        if newest == 'already':
            if not reclaim:
                print(f"already promoted. {how} is the deliverable. Nothing to do.")
                return 0
            # 2026-09-30: --reclaim on a job whose master was already retired used to stop
            # here, so its caches and logs could never be cleaned
            print(f"already promoted. {how} is the deliverable.")
            print(f"{'APPLY' if apply_ else 'DRY RUN, nothing will change'}")
            do_reclaim(job, os.path.getmtime(os.path.join(outdir, how)), apply_)
            print("\napplied" if apply_ else
                  "\nnothing changed. re-run with --apply after reading the plan.")
            return 0
        print(how)
        return 1
    final = os.path.join(outdir, f'{jobname}-final-longform-{probe_height(src)}p.mp4')

    print(f"{'APPLY' if apply_ else 'DRY RUN, nothing will change'}")
    print(f"\nPROMOTE  {newest}  ({human(os.path.getsize(src))})")
    print(f"      how: {how}")
    print(f"      -> {os.path.basename(final)}")
    vcodec, acodec = probe_codecs(src)
    remux = not (src.endswith('.mp4') and acodec in ('aac',))
    if remux:
        print(f"      remux: {vcodec} video copied, {acodec} audio -> aac 320k, mp4 container")
        print(f"      (video stream is COPIED, so the picture is bit-identical)")

    deliverable_mtime = os.path.getmtime(src)

    print("\nKEEP")
    for f in sorted(os.listdir(outdir)):
        if f in KEEP_ALWAYS:
            print(f"      {f}")
    print("      transcript/ (transcript.json, cutsheet.json, the durable record)")
    print("      graphics-build/ source (scripts, cutsheet.json, parts/ compositions); renders/ is a cache")
    print("      raw/, audio/ (music and effects), assets/ (thumbnails): never touched")

    # PROMOTE FIRST. Nothing is deleted until the deliverable exists on disk and
    # has been size-verified against what it was promoted from.
    promoted_ok = False
    # A remix keeps the master's picture, so the video md5 still matches the old final and
    # verify_promoted passes on a file carrying the OLD mix. 2026-10-28, 02-data-profiling: the
    # music was lowered 1 dB after export and the re-export kept the louder final. A master
    # newer than the final is always promoted again.
    stale = os.path.exists(final) and os.path.getmtime(src) > os.path.getmtime(final)
    if stale:
        print("      the master is newer than the final (a remix): promoting again")
    if apply_ and os.path.exists(final) and not stale and verify_promoted(src, final):
        print("      already promoted and verified, not re-encoding")
        promoted_ok = True
    elif apply_:
        if remux:
            r = _ff('ffmpeg', '-v', 'error', '-y', '-i', src, '-map', '0:v:0', '-map', '0:a:0',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart',
                    final)
            if r.returncode != 0:
                print("PROMOTE FAILED:", r.stderr.decode()[:400])
                return 1
        else:
            shutil.copy2(src, final)
        promoted_ok = verify_promoted(src, final)
        if not promoted_ok:
            print("PROMOTE FAILED verification. Nothing will be retired.")
    # after EITHER branch: an already-promoted file used to skip the record entirely
    # (2026-09-23, 04-lightweight-ontology), leaving later runs no identity for it
    dj = os.path.join(outdir, 'deliverable.json')
    if apply_ and promoted_ok:
        # keep the other shipped files (a Short) across a re-record
        also = json.load(open(dj)).get('alsoShipped', []) if os.path.exists(dj) else []
        json.dump({'name': os.path.basename(final),
                   'bytes': os.path.getsize(final),
                   'mtime': os.path.getmtime(final),
                   'promotedFrom': os.path.basename(src),
                   'when': time.strftime('%Y-%m-%d %H:%M:%S'),
                   'alsoShipped': also,
                   '_why': ('identity of the shipped file. A later run resolves the '
                            'deliverable through this, not through a filename prefix. '
                            'On 2026-08-31 the promoted file lost its "02-" prefix to '
                            'something outside this pipeline and the prefix test '
                            'reclassified it as a superseded draft; only the mtime guard '
                            'kept it out of the delete list, and that was luck.')},
                  open(os.path.join(outdir, 'deliverable.json'), 'w'), indent=2)

    # Resolve the shipped file even if it was renamed outside this pipeline.
    shipped = set()
    if os.path.exists(dj):
        rec = json.load(open(dj))
        # other deliverables of the same job (2026-10-19, 01-robotics-as-de: the Short was
        # listed as a superseded draft and only the mtime guard kept it). By name, or by
        # size if it was renamed.
        for o in rec.get('alsoShipped', []):
            for f in os.listdir(outdir):
                fp = os.path.join(outdir, f)
                if os.path.isfile(fp) and (f == o['name'] or os.path.getsize(fp) == o['bytes']):
                    shipped.add(f)
        for f in os.listdir(outdir):
            fp = os.path.join(outdir, f)
            if not os.path.isfile(fp):
                continue
            if f == rec['name']:
                shipped.add(f)
            elif (os.path.getsize(fp) == rec['bytes']
                  and abs(os.path.getmtime(fp) - rec['mtime']) < 2):
                shipped.add(f)
                print(f"\nNOTE  {f} matches the shipped file {rec['name']} by size and "
                      f"mtime.\n      It was renamed outside this pipeline. Treating it as "
                      f"the deliverable and keeping it.")

    # Symlinks decide retirement too. On 2.5-robotics-dq the kept base-cut.mov is a
    # symlink to base-cut-v8.mov: stem-keeping the .mov while retiring the -v8 target
    # would have left a dangling link and destroyed the durable base cut, which the
    # contract says a job must always reopen from.
    link_targets = {}
    for f in os.listdir(outdir):
        fp = os.path.join(outdir, f)
        if os.path.islink(fp):
            link_targets.setdefault(os.path.basename(os.path.realpath(fp)), []).append(f)

    drafts = []
    for f in sorted(os.listdir(outdir)):
        if f in shipped:
            print(f"\nKEEP  {f}: shipped (deliverable.json)")
            continue
        if not f.endswith(DRAFT_SUFFIXES) or f in KEEP_ALWAYS:
            continue
        if f == os.path.basename(final):
            continue
        if f in link_targets:
            print(f"\nKEEP  {f}: a kept symlink ({', '.join(link_targets[f])}) points at it")
            continue
        if os.path.islink(os.path.join(outdir, f)):
            # A symlink is a contract pointer, not a heavy render. rebuild.sh keys on
            # outputs/base-screen.mp4; the first --apply retired that symlink even though
            # its -v8 target was kept (2.5-robotics-dq, 2026-12-03), breaking the demo
            # scene key path until it was recreated by hand. Pointer costs 0 bytes, so
            # it is never worth retiring; only its (real) target is a draft.
            continue
        # The file we promoted FROM is the lossless master. It is retired only under
        # --reclaim, and on --apply only after the final has verified against it; a plain
        # --apply (the close-out right after rendering) keeps it. The dry run lists it.
        if f == newest:
            if not drop_master:
                continue
        drafts.append(os.path.join('outputs', f))
    if drafts:
        print("\nRETIRE (superseded drafts)")
        for rel in drafts:
            print(f"      {rel}  ({human(tree_size(os.path.join(job, rel)))})")
        if not drop_master:
            print(f"      (the master {newest} is KEPT; --reclaim retires it once the final verifies)")
    elif not drop_master and newest:
        print(f"\n      (the master {newest} is KEPT; --reclaim retires it once the final verifies)")

    # RETIRE happens on --apply, after a verified promote. It used to happen only under
    # --reclaim, so a plain --apply printed "applied" and deleted nothing: 03 kept 16GB
    # of drafts after its close-out (found 2026-09-24).
    if apply_ and drafts:
        if not promoted_ok:
            print("\nRETIRE SKIPPED: the promote did not verify, nothing is deleted")
        else:
            for rel in drafts:
                p = os.path.join(job, rel)
                if os.path.getmtime(p) > deliverable_mtime:
                    print(f"      KEEP {rel}: newer than the deliverable, never deleted")
                    continue
                os.remove(p)
                print(f"      retired {rel}")
                if os.path.exists(p + '.key'):              # its incremental-rebuild key goes with it
                    os.remove(p + '.key')

    if reclaim:
        do_reclaim(job, deliverable_mtime, apply_, skip=drafts)
    print("\napplied" if apply_ else
          "\nnothing changed. re-run with --apply after reading the plan.")
    return 0


if __name__ == '__main__':
    sys.exit(main())

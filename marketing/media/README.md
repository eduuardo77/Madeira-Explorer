# Footage catalogue

Every video clip we own, made ready to edit and described in one file. The editor (and every
agent) picks shots from `catalog.json`, never from a folder of IMG_ names.

## Run it

```bash
python tools/media/ingest.py                # new and changed clips only
python tools/media/ingest.py --reanalyse    # redo the numbers and sheets, keep the clips
python tools/media/ingest.py --force        # re-encode everything
python tools/media/ingest.py --only iph-7514 stk-garajau
python -m unittest discover -s tools/media  # the pure logic's tests
```

Needs the ffmpeg full build (`winget install Gyan.FFmpeg`; found on PATH or in the WinGet
folder), numpy and Pillow. A first run over 28 clips takes roughly half an hour here (the 4K stock clips dominate); a rerun with nothing
new takes seconds, because a clip whose source hash has not changed is skipped.

New footage: iPhone clips go in `marketing/photos/` (`.MOV`), stock in
`marketing/footage/online/` with its row in `footage/SOURCES.md` (and the 4K copy in
`online/4k/<stock id>.mp4`, which is used when it exists). Then run the script.

## What it writes

| Path | In git | What |
| --- | --- | --- |
| `clips/<id>.mp4` | no | the mezzanine: SDR BT.709, H.264 High CRF 16, yuv420p, AAC 48 kHz, no metadata |
| `sheets/<id>.jpg` | no | 8 frames across the clip, time burned in each |
| `catalog.json` | yes | one entry per clip |
| `look/bruma.cube` | when it exists | the grade, applied after tone mapping (none yet; the script picks it up) |

iPhone video is HDR (HLG). It is tone mapped with libplacebo (BT.2390, on the GPU through
Vulkan); if that fails the zscale chain from the old `prep-photos.py` runs instead, and
`toneMap` says which one ran. Portrait sources become 1080x1920. Landscape sources stay whole at
up to 2160 tall, so the vertical crop is chosen in the edit, not here. 24 and 25 fps sources keep
their rate; everything else becomes 30.

**The GPS position never leaves this script.** It is read from the original, matched to the
nearest place in `content/pois.json`, and dropped: the catalogue holds the place, the
mezzanines hold no metadata (the script checks), and the originals stay out of git.

## The fields

Written by the script (rewritten on every run):

- `id`: `iph-<number>` for the lead's iPhone, `stk-<place>` for stock (the last four digits of
  the stock id are added when two clips share a place).
- `source`, `alternateSource` (the smaller stock copy when the 4K one was used), `sourceHash`.
- `mezzanine`, `sheet`: paths from the repo root.
- `durationS`, `fps` (as ffmpeg writes it, `30` or `25/1`), `fpsValue`, `sourceFps`.
- `orientation` (`portrait`, `landscape`), `width`, `height` of the mezzanine; `sourceWidth`,
  `sourceHeight` upright.
- `crop` (landscape only): `widthAt1920` is the frame's width once scaled to 1920 tall;
  `cropHeadroomPx` is how far a 1080x1920 window can travel across it; `cropScale` above 1 means
  the vertical crop is enlarged from the source (soft).
- `sourceCodec`, `sourceTransfer` (`arib-std-b67` is HLG), `toneMap`, `lut`, `hasAudio`,
  `createdAt`.
- `place`: `{id, name, distanceKm, source}` or null. `source` is `gps` (nearest place within
  1.5 km) or `SOURCES.md` (a stock clip whose description names a place; no distance).
- `analysis`:
  - `shots`: seconds where the picture cuts inside the clip (ffmpeg scdet, score 10 or more).
  - `meanMotion`: mean luma difference between frames 0.25 s apart (0 is a still).
  - `panSpeed`: the camera's intended move, median, in px per second at 1080 wide.
  - `shake`: the jitter left after a one second smoothing of the camera path, RMS px at 1080
    wide. Under about 3 is tripod or drone steady; over 8 is visibly handheld.
  - `shakeBySecond`, and `steadyRanges`: stretches of 1.5 s or more where every second's shake
    is under 6.
  - `blur`: ffmpeg blurdetect at 1080 wide; lower is sharper. Compare clips, do not read it alone.
  - `meanLuma`, `lumaLow`, `lumaHigh`: mean, 10th and 90th percentile luma (16 is black, 235
    white).
  - `loudnessLufs` (integrated, EBU R128), `lowFreqShare` (energy below 250 Hz), `audio`:
    `none`, `silent`, `wind` (three quarters of the energy below 250 Hz) or `ambient`.
- `duplicates` (top level): byte-identical files skipped, and the clip each one repeats.
- `missing: true`: the source is gone; the entry stays so nobody's notes are lost.

Written by people and agents (the script never overwrites them):

- `rating`: 1 to 3. 3 could open a Reel; 2 earns a place in a montage; 1 is soft, shaky or
  ordinary. Null until someone has looked.
- `tags`: shot size (`wide`, `medium`, `detail`), camera (`moving`, `locked`, `handheld`,
  `drone`), subjects (`road`, `sea`, `plane`, `levada`, `village`, `phone`, ...).
- `usableRanges`: `[[in, out], ...]` in seconds of the mezzanine, the parts worth cutting from.
- `notes`: anything the next editor should know.

## The second critic that hears (`tools/media/gemini_review.py`)

`qc.py` and the qc-reviewer agent see frames only. This script uploads a finished render to
Google Gemini, which watches it and hears it, then deletes the upload.

```bash
python tools/media/gemini_review.py review marketing/studio/out/<slug>.mp4 \
  --edit marketing/studio/edits/<slug>.json [--script marketing/studio/scripts/<slug>.md]
python tools/media/gemini_review.py compare <old.mp4> <new.mp4>   # run in both orders
python tools/media/gemini_review.py --dry-run review <video>       # prompt only, no key needed
```

- Key: `GEMINI_API_KEY`, else one line in `%USERPROFILE%\.bruma\gemini.key`, never in the repo.
- Writes `<slug>.gemini.json` beside the video (compare: `<a>.vs.<b>.gemini.json`). Exit 1 on
  FAIL, 2 with no key, 3 when the call or the answer failed.
- `compare` names a winner only when both orders agree; otherwise `tie / inconsistent`.
- Default model `gemini-3.8-flash` (free tier); `--model` changes it. Free use from the EEA is
  under Google's paid data terms, but send only our own renders.
- Tests: `python -m unittest discover -s tools/media`.

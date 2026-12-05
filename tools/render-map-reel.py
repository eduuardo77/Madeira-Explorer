"""The map Reel: Bruma's own video of a real stretch of days, with one headline (5 Dec 2026).

    python tools/render-map-reel.py      → marketing/trends/mapa-72-dias.mp4

The source is the video the app itself made on the lead's P30 (Movies/Bruma, 4 Dec), copied to
marketing/reels/source/film-2026-12-04.mp4: the roads are real and the place where the trips
start is already masked by the app (D-040). Nothing on the map is redrawn here.

The look follows the lead's reference, @madeirafunapp: one real clip, one quiet serif headline
held the whole time, no boxes. Here the headline sits in the empty sea under the island, in dark
ink, because white on the map's pale sea does not read.

⚠ D-114: the film's close counts places against the app's total ("x de N lugares"), from
15.25 s. The close is kept (it is the only moment the whole island shows lit), but from COVER_AT
that one line is painted over with the header's own background: the header's gradient runs top
to bottom only, so a strip from its clean left edge, stretched across, matches it. The film
stops at CUT, before the app's end card, and the Reel closes on the shared end shot.
"""

import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('reels', ROOT / 'tools' / 'render-reels.py')
reels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reels)

SOURCE = ROOT / 'marketing' / 'reels' / 'source' / 'film-2026-12-04.mp4'
FRAMES = ROOT / 'tools' / 'out' / 'trends-frames'
OUT = ROOT / 'marketing' / 'trends' / 'mapa-72-dias.mp4'
CUT = 18.0       # seconds of the film kept: the close, before the app's own end card fades in
COVER_AT = 15.2  # from here the close's figure line (with the place total) is painted over
LINE = (212, 62)  # its rows in the 1080 x 1920 frame: top, height

PAGE = """<!doctype html><meta charset="utf-8">
<style>
html, body { margin: 0; width: 1080px; height: 1920px; background: transparent; }
.h { position: absolute; left: 0; right: 0; top: 1395px; text-align: center; color: #0f2f3d;
     font-family: 'Sitka Banner', 'Sitka Display', Georgia, serif; }
.big { font-size: 92px; line-height: 1.05; letter-spacing: -0.5px; }
.mid { font-size: 58px; line-height: 1.18; margin-top: 18px; }
.en { font-family: 'Sitka Text', Georgia, serif; font-style: italic; font-size: 34px;
      margin-top: 26px; opacity: .72; }
</style>
<div class="h">
  <div class="big">72 dias na Madeira.</div>
  <div class="mid">Cada estrada percorrida,<br>desenhada sozinha no mapa 👇</div>
  <div class="en">72 days in Madeira.<br>Every road travelled, drawn on the map by itself.</div>
</div>
"""


def main():
    FRAMES.mkdir(parents=True, exist_ok=True)
    html = FRAMES / 'mapa-72-dias.html'
    html.write_text(PAGE, encoding='utf-8')
    png = FRAMES / 'mapa-72-dias.png'
    reels.run([reels.CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1080,1920',
               '--default-background-color=00000000', '--virtual-time-budget=3000', f'--screenshot={png}', html.as_uri()])
    film = FRAMES / 'mapa-72-dias-film.mp4'
    reels.run([reels.FFMPEG, '-y', '-t', f'{CUT}', '-i', str(SOURCE), '-loop', '1', '-i', str(png),
               '-filter_complex',
               f'[0:v]split[a][b];[b]crop=8:{LINE[1]}:0:{LINE[0]},scale=1080:{LINE[1]}[strip];'
               f"[a][strip]overlay=0:{LINE[0]}:enable='gte(t,{COVER_AT})'[m];"
               f'[m][1:v]overlay=0:0:shortest=1,fps=30,format=yuv420p[v]',
               '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-r', '30', str(film)])
    listing = FRAMES / 'mapa-72-dias.txt'
    listing.write_text(f"file '{film.as_posix()}'\nfile '{reels.END_SHOT.as_posix()}'\n", encoding='utf-8')
    reels.run([reels.FFMPEG, '-y', '-f', 'concat', '-safe', '0', '-i', str(listing), '-an', '-c:v', 'libx264',
               '-preset', 'slow', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p', '-r', '30',
               '-movflags', '+faststart', str(OUT)])
    print(f'{OUT.name}: {CUT + 3.6:.1f} s')


if __name__ == '__main__':
    main()

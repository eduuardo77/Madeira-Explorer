"""Voice over videos for TikTok and Reels: an AI voice, word by word captions (3 Dec 2026).

    python tools/prep-photos.py          # clean copies of the photos (no GPS)
    python tools/render-voice-reels.py   # all of them; or name some: render-voice-reels.py vo-app-pt

Every word spoken is in VIDEOS below; change the script there, never by editing the MP4s. The
voice is Microsoft's neural text to speech through the edge-tts package (pip install edge-tts):
it needs the internet, and it sends only the script lines below, nothing else. Each line is
spoken on its own, so its length sets how long its shot lasts and the captions can be timed
from the voice's own word boundaries.

Shots are the lead's photos (the same slow push as the trend videos), the emulator recordings
of the demo month (tools/out/demo-reel/clips, never the P30: D-016), or the shared end shot.
Captions are drawn the way TikTok's auto captions look, white with a black outline, a few
words at a time, kept clear of the bottom 420 px and the right 180 px.
"""

import asyncio
import importlib.util
import json
import pathlib
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('trends', ROOT / 'tools' / 'render-trends.py')
trends = importlib.util.module_from_spec(spec)
spec.loader.exec_module(trends)
reels, FPS = trends.reels, trends.FPS

CLIPS = ROOT / 'tools' / 'out' / 'demo-reel' / 'clips'
WORK = ROOT / 'tools' / 'out' / 'voice-frames'
OUT = ROOT / 'marketing' / 'trends'
FONT = r'C:\Windows\Fonts\segoeuib.ttf'
# Pacing (5 Dec 2026): the first cut ran every line 6 to 8% fast with the same 0.18 s after each,
# which the lead heard as AI. Now the voice runs at its own speed and each line can take its own
# pause, (text, shot, pause): a short breath between related lines, a longer beat before a reveal.
GAP = 0.35  # default silence after a line, seconds
BEAT = 0.8  # before a punchline or a new item

# Painted out of a recording, in its own pixels: the film's "Fazer o vídeo" button (T-329) is
# not in the Play version, as in render-demo-reel.py.
HIDE = {'film': 'delogo=x=680:y=140:w=350:h=95,'}
# A recording is 1080 x 2340; this keeps the app below the status bar and above the gesture bar.
CROP_Y = 150

# English moved to a conversational voice on 5 Dec (Sonia read like an announcer). Portuguese of
# Portugal has only Raquel and Duarte in this engine; samples in tools/out/voice-samples/.
PT_F, PT_M, EN_F = 'pt-PT-RaquelNeural', 'pt-PT-DuarteNeural', 'en-US-AndrewMultilingualNeural'


def photo(name):
    return ('photo', name)


def clip(name, t0, t1):
    return ('clip', name, t0, t1)


END = ('end',)

# Each video: voice, speaking rate, the hook drawn at the top of the first shot, and its lines:
# (what is said, what is shown while it is said). Rules as for every post: no counts of the
# app's places (D-114), never "works offline" or "nothing leaves your phone", no battery figure,
# demo data only, no dashes on screen.
VIDEOS = {
    # The app, sold straight: what it does, shown on its own screens.
    'vo-app-pt': {
        'voice': PT_F, 'rate': '+0%',
        'hook': 'A app que a Madeira não sabia que precisava',
        'lines': [
            ('Moras na Madeira ou vens de férias? Então ouve isto.', photo('IMG_2640'), BEAT),
            ('Esta app desenha no mapa cada estrada e cada levada por onde passas.', clip('map', 1.8, 8.0)),
            ('Ligas uma vez, e ela grava sozinha.', clip('map', 8.0, 11.4), BEAT),
            ('Chegas a um sítio que vale a visita, e o carimbo é teu.', clip('stamp', 3.8, 5.7)),
            ('Do Areeiro ao Porto Moniz, vais enchendo o passaporte.', clip('passport', 5.4, 17.9)),
            ('E no fim, vês a viagem inteira a acender no mapa.', clip('film', 5.0, 20.1), BEAT),
            ('Sem conta. A tua viagem nunca nos é enviada.', photo('IMG_4037')),
            ('Chama-se Bruma. Para Android, no Google Play.', END),
        ],
    },
    'vo-app-en': {
        'voice': EN_F, 'rate': '+0%',
        'hook': 'The Madeira app you did not know you needed',
        'lines': [
            ('Going to Madeira? Save this.', photo('IMG_2640'), BEAT),
            ('This app draws every road and every levada you travel on your own map.', clip('map', 1.8, 8.0)),
            ('Turn it on once, and it records by itself.', clip('map', 8.0, 11.4), BEAT),
            ('Reach a place worth going to, and the stamp is yours.', clip('stamp', 3.8, 5.7)),
            ('From the peaks to the natural pools, your passport fills up.', clip('passport', 5.4, 17.9)),
            ('And at the end, you watch your whole trip light up the island.', clip('film', 5.0, 20.1), BEAT),
            ('No account. Your trip is never sent to us.', photo('IMG_4037')),
            ('It is called Bruma. On Google Play, for Android.', END),
        ],
    },
    # Build in public: the honest number from Play Console, 2 to 29 Nov 2026.
    'vo-dia-1': {
        'voice': PT_M, 'rate': '+0%',
        'hook': 'Dia 1: 0 instalações',
        'lines': [
            ('Fiz uma app para a Madeira.', photo('IMG_7764')),
            ('Em novembro, a Google Play mostrou-a a trezentas e setenta e seis pessoas.', clip('passport', 5.4, 12.0), BEAT),
            ('Instalaram: zero.', photo('IMG_4037'), BEAT),
            ('Por isso, este é o dia um de tentar chegar às primeiras cem pessoas.', photo('IMG_3167')),
            ('A app desenha no mapa cada estrada e levada por onde passas.', clip('map', 1.8, 9.0)),
            ('E dá-te um carimbo em cada sítio que vale a visita.', clip('stamp', 3.8, 5.7), BEAT),
            ('Se és da Madeira, experimenta, e diz-me nos comentários o que falta.', clip('film', 5.0, 16.0)),
            ('Segue, para veres se lá chego.', END),
        ],
    },
    # A list with a voice: mistakes everyone makes, the last one is the app's.
    'vo-5-erros': {
        'voice': PT_F, 'rate': '+0%',
        'hook': '5 erros que toda a gente comete na Madeira',
        'lines': [
            ('Cinco erros que toda a gente comete na Madeira.', photo('IMG_2651'), BEAT),
            ('Um. Ficar só no Funchal. A ilha começa quando sais dele.', photo('IMG_8612'), BEAT),
            ('Dois. Subir ao Areeiro sem ver o tempo. Às vezes só há nuvens.', photo('IMG_4037'), BEAT),
            ('Três. Ir embora sem caminhar uma levada.', photo('IMG_2778'), BEAT),
            ('Quatro. Esquecer o Porto Santo.', photo('IMG_0145'), BEAT),
            ('Cinco. Não guardar por onde andaste.', clip('film', 5.0, 14.0)),
            ('O Bruma desenha cada estrada e levada no teu mapa. Qual destes já fizeste?', END),
        ],
    },
    'vo-5-mistakes-en': {
        'voice': EN_F, 'rate': '+0%',
        'hook': '5 mistakes everyone makes in Madeira',
        'lines': [
            ('Five mistakes everyone makes in Madeira.', photo('IMG_3167'), BEAT),
            ('One. Staying in Funchal. The island starts when you leave it.', photo('IMG_8612'), BEAT),
            ('Two. Driving up to Pico do Areeiro without checking the weather.', photo('IMG_4037'), BEAT),
            ('Three. Flying home without walking a single levada.', photo('IMG_2778'), BEAT),
            ('Four. Forgetting Porto Santo exists.', photo('IMG_0145'), BEAT),
            ('Five. Not keeping a record of where you went.', clip('film', 5.0, 14.0)),
            ('Bruma draws every road and levada you travel on your own map. Which one did you make?', END),
        ],
    },
}


async def speak(text, voice, rate, target):
    import edge_tts
    words = []
    com = edge_tts.Communicate(text, voice, rate=rate, boundary='WordBoundary')
    with open(target, 'wb') as f:
        async for chunk in com.stream():
            if chunk['type'] == 'audio':
                f.write(chunk['data'])
            elif chunk['type'] == 'WordBoundary':
                words.append((chunk['offset'] / 1e7, (chunk['offset'] + chunk['duration']) / 1e7, chunk['text']))
    return words


def duration(path):
    out = subprocess.run([reels.FFMPEG, '-i', str(path)], capture_output=True, text=True).stderr
    h, m, s = out.split('Duration: ')[1].split(',')[0].split(':')
    return int(h) * 3600 + int(m) * 60 + float(s)


def chunks(words, text):
    """Groups of up to three words, at most 18 letters, each with the voice's timing.

    A group also ends at a comma or full stop in the script, found by walking the script
    alongside the voice's words, so a caption never runs across two sentences."""
    groups, cur, pos = [], [], 0
    for w in words:
        if cur and (len(cur) == 3 or len(' '.join(c[2] for c in cur + [w])) > 18):
            groups.append(cur)
            cur = []
        cur.append(w)
        at = text.find(w[2], pos)
        if at >= 0:
            pos = at + len(w[2])
            if text[pos:pos + 1] in ('.', '?', '!', ',', ':'):
                groups.append(cur)
                cur = []
    if cur:
        groups.append(cur)
    return [(g[0][0], g[-1][1], ' '.join(c[2] for c in g)) for g in groups]


def caption_png(text, target):
    im = Image.new('RGBA', (1080, 1920), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    font = ImageFont.truetype(FONT, 84)
    w = d.textlength(text, font=font)
    if w > 820:
        font = ImageFont.truetype(FONT, int(84 * 820 / w))
        w = d.textlength(text, font=font)
    x = 90 + (810 - w) / 2
    d.text((x, 1300), text, font=font, fill='white', stroke_width=9, stroke_fill='black')
    im.save(target)


def hook_png(text, target):
    """The hook in TikTok's own text style: black words in white rounded boxes, line by line."""
    im = Image.new('RGBA', (1080, 1920), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    font = ImageFont.truetype(FONT, 64)
    lines, cur = [], ''
    for word in text.split():
        trial = f'{cur} {word}'.strip()
        if d.textlength(trial, font=font) > 760 and cur:
            lines.append(cur)
            cur = word
        else:
            cur = trial
    lines.append(cur)
    y = 300
    for line in lines:
        w = d.textlength(line, font=font)
        x = 90 + (810 - w) / 2
        d.rounded_rectangle((x - 22, y - 6, x + w + 22, y + 84), 16, fill='white')
        d.text((x, y), line, font=font, fill='#111')
        y += 94
    im.save(target)


def shot(vis, secs, target):
    if vis[0] == 'photo':
        trends.push(vis[1], secs, target)
        return
    if vis[0] == 'end':
        reels.run([reels.FFMPEG, '-y', '-loglevel', 'error', '-i', str(reels.END_SHOT), '-vf',
                   f'tpad=stop_mode=clone:stop_duration={secs},fps={FPS},format=yuv420p', '-t', f'{secs:.3f}',
                   *trends.ENC, str(target)])
        return
    _, name, t0, t1 = vis
    speed = (t1 - t0) / secs
    reels.run([reels.FFMPEG, '-y', '-loglevel', 'error', '-i', str(CLIPS / f'{name}.mp4'), '-vf',
               f'{HIDE.get(name, "")}fps={FPS},trim={t0}:{t1},setpts=(PTS-STARTPTS)/{speed:.4f},'
               f'crop=1080:1920:0:{CROP_Y},tpad=stop_mode=clone:stop_duration=1,format=yuv420p',
               '-t', f'{secs:.3f}', *trends.ENC, str(target)])


def render(vid, spec):
    work = WORK / vid
    work.mkdir(parents=True, exist_ok=True)
    timeline, caps, t = [], [], 0.0
    for k, (text, vis, *pause) in enumerate(spec['lines']):
        mp3 = work / f'line-{k:02d}.mp3'
        words = asyncio.run(speak(text, spec['voice'], spec['rate'], mp3))
        said = duration(mp3)
        secs = said + (pause[0] if pause else GAP)
        if vis == END:
            secs = max(secs + 0.6, 3.6)  # let the end shot land after the last word
        timeline.append((t, mp3, vis, secs))
        caps += [(t + a, t + b, w) for a, b, w in chunks(words, text)]
        t += secs
    total = t

    parts = []
    for k, (_, _, vis, secs) in enumerate(timeline):
        target = work / f'shot-{k:02d}.mp4'
        shot(vis, secs, target)
        parts.append(target)
    listing = work / 'shots.txt'
    listing.write_text(''.join(f"file '{p.as_posix()}'\n" for p in parts), encoding='utf-8')
    silent = work / 'silent.mp4'
    reels.run([reels.FFMPEG, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(listing),
               '-c', 'copy', str(silent)])

    # One transparent track holds the hook and every caption: an image per stretch of time where
    # nothing changes, joined by the concat demuxer. (An overlay input per caption took 9 GB.)
    # Captions run until the next one starts, or a beat after the last word, so they do not flicker.
    hook_end = timeline[0][3]
    hook = work / 'hook.png'
    hook_png(spec['hook'], hook)
    spans = []
    for i, (a, b, text) in enumerate(caps):
        end = caps[i + 1][0] if i + 1 < len(caps) and caps[i + 1][0] - b < 0.5 else b + 0.25
        png = work / f'cap-{i:03d}.png'
        caption_png(text, png)
        spans.append((a, end, png))
    cuts = sorted({0.0, hook_end, total, *(x for a, e, _ in spans for x in (a, e))})
    cuts = [c for c in cuts if c <= total]
    listing, cache = [], {}
    for k in range(len(cuts) - 1):
        mid = (cuts[k] + cuts[k + 1]) / 2
        layers = ([hook] if mid < hook_end else []) + [p for a, e, p in spans if a <= mid < e]
        key = tuple(layers)
        if key not in cache:
            im = Image.new('RGBA', (1080, 1920), (0, 0, 0, 0))
            for layer in layers:
                im.alpha_composite(Image.open(layer))
            cache[key] = work / f'layer-{len(cache):03d}.png'
            im.save(cache[key])
        listing.append(f"file '{cache[key].as_posix()}'\nduration {cuts[k + 1] - cuts[k]:.3f}\n")
    listing.append(f"file '{cache[key].as_posix()}'\n")
    track = work / 'captions.txt'
    track.write_text(''.join(listing), encoding='utf-8')
    captioned = work / 'captioned.mp4'
    reels.run([reels.FFMPEG, '-nostdin', '-y', '-loglevel', 'error', '-i', str(silent), '-f', 'concat', '-safe', '0',
               '-i', str(track), '-filter_complex', f'[1:v]fps={FPS},format=rgba[t];[0:v][t]overlay=0:0:eof_action=pass[v]',
               '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M',
               '-pix_fmt', 'yuv420p', '-r', str(FPS), '-t', f'{total:.3f}', str(captioned)])

    # The voice on its own pass: mixed into the same graph as the video, ffmpeg stalled at the
    # second line, waiting on audio the delays had not produced yet.
    inputs, chain = [], []
    for k, (start, mp3, _, _) in enumerate(timeline):
        inputs += ['-i', str(mp3)]
        ms = round(start * 1000)
        chain.append(f'[{k}:a]aresample=48000,adelay={ms}|{ms}[a{k}]')
    chain.append(''.join(f'[a{k}]' for k in range(len(timeline))) +
                 f'amix=inputs={len(timeline)}:normalize=0:duration=longest,apad=whole_dur={total:.3f},'
                 'loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]')
    voice = work / 'voice.m4a'
    reels.run([reels.FFMPEG, '-nostdin', '-y', '-loglevel', 'error', *inputs, '-filter_complex', ';'.join(chain),
               '-map', '[aout]', '-c:a', 'aac', '-b:a', '160k', '-t', f'{total:.3f}', str(voice)])
    out = OUT / f'{vid}.mp4'
    reels.run([reels.FFMPEG, '-nostdin', '-y', '-loglevel', 'error', '-i', str(captioned), '-i', str(voice),
               '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', str(out)])
    (work / 'captions.json').write_text(json.dumps(caps, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{out.name}: {total:.1f} s')


def main(only):
    WORK.mkdir(parents=True, exist_ok=True)
    for vid, spec in VIDEOS.items():
        if not only or vid in only:
            render(vid, spec)


if __name__ == '__main__':
    main(set(sys.argv[1:]))

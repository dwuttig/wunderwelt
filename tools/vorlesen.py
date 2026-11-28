#!/usr/bin/env python3
"""Nimmt alle Vorlesetexte einmal mit einer freien Offline-KI-Stimme (Piper) auf.

    pip install piper-tts
    python3 -m piper.download_voices --download-dir tools/stimmen de_DE-thorsten-high
    python3 tools/vorlesen.py            # nur neue oder geänderte Sätze
    python3 tools/vorlesen.py --alle     # alles neu aufnehmen

Braucht node und ffmpeg. Ergebnis: audio/<schlüssel>.mp3 je Satz und
audio/index.js mit der Liste. Sätze, die es nicht mehr gibt, werden gelöscht.
Die App liest Sätze ohne Aufnahme weiter mit der Gerätestimme vor.
"""
import json, os, subprocess, sys, tempfile, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(ROOT, 'audio')
VOICE_FILE = os.environ.get('WW_STIMME', os.path.join(ROOT, 'tools', 'stimmen', 'de_DE-thorsten-high.onnx'))
VOICE_NAME = 'Thorsten'
# etwas ruhiger als normal, damit Kinder gut folgen können
LENGTH_SCALE = 1.08


def sentences():
    out = subprocess.run(['node', os.path.join(ROOT, 'tools', 'vorlesen-texte.js')], check=True, capture_output=True, text=True).stdout
    return json.loads(out)


def main():
    redo = '--alle' in sys.argv
    wanted = sentences()
    os.makedirs(AUDIO, exist_ok=True)
    have = {f[:-4] for f in os.listdir(AUDIO) if f.endswith('.mp3')}
    todo = [k for k in wanted if redo or k not in have]
    print(f'{len(wanted)} Sätze, {len(todo)} neu aufzunehmen')
    if todo:
        from piper import PiperVoice, SynthesisConfig
        voice = PiperVoice.load(VOICE_FILE)
        config = SynthesisConfig(length_scale=LENGTH_SCALE, noise_scale=0.6, noise_w_scale=0.8)
        with tempfile.TemporaryDirectory() as tmp:
            for n, k in enumerate(todo, 1):
                wav = os.path.join(tmp, k + '.wav')
                with wave.open(wav, 'wb') as w:
                    voice.synthesize_wav(wanted[k], w, syn_config=config)
                # Mono-MP3 mit variabler Bitrate: klein und überall abspielbar
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav,
                                '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,apad=pad_dur=0.05',
                                '-ac', '1', '-ar', '22050', '-codec:a', 'libmp3lame', '-q:a', '7',
                                os.path.join(AUDIO, k + '.mp3')], check=True)
                if n % 50 == 0:
                    print(f'  {n}/{len(todo)}')
    for k in have - set(wanted):
        os.remove(os.path.join(AUDIO, k + '.mp3'))
    keys = sorted(wanted)
    with open(os.path.join(AUDIO, 'index.js'), 'w', encoding='utf-8') as f:
        f.write('/* Erzeugt von tools/vorlesen.py – nicht von Hand ändern. */\n')
        f.write('window.WW = window.WW || {};\n')
        f.write('WW.speechAudio = { voice: %s, files: {\n' % json.dumps(VOICE_NAME))
        for i in range(0, len(keys), 8):
            f.write('  ' + ' '.join(f"'{k}': 1," for k in keys[i:i + 8]) + '\n')
        f.write('} };\n')
    size = sum(os.path.getsize(os.path.join(AUDIO, k + '.mp3')) for k in keys)
    print(f'Fertig: {len(keys)} Dateien, {size / 1e6:.1f} MB')


if __name__ == '__main__':
    main()

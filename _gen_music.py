"""One-off generator for assets/music.mp3. Not part of the site."""
import math
import os
import struct
import subprocess
import wave

import imageio_ffmpeg

SR = 44100
BPM = 76
EIGHTH = 60 / BPM / 2

LEAD = [
    ("E5", 2), ("G5", 2), ("A5", 1), ("G5", 1), ("E5", 2),
    ("D5", 2), ("E5", 2), ("C5", 4),
    ("A4", 2), ("C5", 2), ("E5", 2), ("G5", 2),
    ("F5", 2), ("E5", 2), ("D5", 2), ("C5", 2),
    ("E5", 2), ("G5", 2), ("C6", 2), ("A5", 2),
    ("G5", 2), ("E5", 2), ("D5", 4),
    ("C5", 2), ("D5", 2), ("E5", 2), ("A4", 2),
    ("C5", 8),
]
BASS = ["A2", "F2", "C3", "G2", "A2", "F2", "C3", "C3"]
FREQ = {
    "C3": 130.81, "D3": 146.83, "F2": 87.31, "G2": 98.00, "A2": 110.00,
    "C4": 261.63, "A4": 440.00, "C5": 523.25, "D5": 587.33, "E5": 659.25,
    "F5": 698.46, "G5": 783.99, "A5": 880.00, "C6": 1046.50,
}

total_eighths = sum(n for _, n in LEAD)
N = int(SR * EIGHTH * total_eighths)
buf = [0.0] * N


def add_tone(start, freq, dur, vol, decay):
    length = int(dur * SR)
    for i in range(length):
        t = i / SR
        env = math.exp(-t * decay)
        sample = math.sin(2 * math.pi * freq * t) + 0.22 * math.sin(4 * math.pi * freq * t)
        idx = (start + i) % N
        buf[idx] += sample * env * vol


cursor = 0
for name, eighths in LEAD:
    add_tone(cursor, FREQ[name], eighths * EIGHTH * 0.95, 0.34, 5.2)
    cursor += int(eighths * EIGHTH * SR)

bar = int(8 * EIGHTH * SR)
for i, name in enumerate(BASS):
    add_tone(i * bar, FREQ[name], EIGHTH * 8 * 0.98, 0.16, 1.6)
    # quiet chord shimmer above the bass
    add_tone(i * bar, FREQ[name] * 4, EIGHTH * 6, 0.05, 2.2)

# Short fades so the loop point doesn't click.
fade = int(0.02 * SR)
peak = max(1e-6, max(abs(s) for s in buf))
scale = 0.62 / peak
for i in range(N):
    s = buf[i] * scale
    if i < fade:
        s *= i / fade
    if i > N - fade:
        s *= (N - i) / fade
    buf[i] = max(-1, min(1, s))

wav_path = os.path.join("assets", "_loop.wav")
mp3_path = os.path.join("assets", "music.mp3")
os.makedirs("assets", exist_ok=True)
with wave.open(wav_path, "w") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    frames = b"".join(struct.pack("<h", int(s * 32767)) for s in buf)
    w.writeframes(frames)

ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
subprocess.check_call([
    ffmpeg, "-y", "-i", wav_path,
    "-codec:a", "libmp3lame", "-qscale:a", "4",
    "-metadata", "title=Only Reya",
    "-metadata", "artist=original placeholder",
    mp3_path,
])
os.remove(wav_path)
print("wrote", mp3_path, os.path.getsize(mp3_path))

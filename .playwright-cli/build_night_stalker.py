import math
import os
import random
import struct
import subprocess
import wave

SR = 48000
DUR = 59.5
N = int(SR * DUR)


def clamp(x, lo=-0.95, hi=0.95):
    return lo if x < lo else (hi if x > hi else x)


def write_sound_layers(path):
    random.seed(309)
    L = [0.0] * N
    R = [0.0] * N

    # 1. Deep nocturnal D-minor abyssal drone across the 7 scenes (D1=36.71 Hz, A1=55.0 Hz, D2=73.42 Hz)
    # 0-6s First Night | 6-13s World of Darkness | 13-20.5s First Day (warm dawn brass pad)
    # 20.5-27.5s The Last One (sparse lonely hollow) | 27.5-36.5s Balanar reveal
    # 36.5-47s The Nightmare | 47-59.5s The Final Watcher -> fade into silence after 58.2s
    for i in range(N):
        t = i / SR
        fade_in = min(1.0, t / 1.1)

        if t < 6.0:
            amp = 0.22 + 0.08 * (t / 6.0)
        elif t < 13.0:
            amp = 0.28
        elif t < 20.5:
            amp = 0.30 + 0.06 * math.sin(math.pi * (t - 13.0) / 7.5)
        elif t < 27.5:
            amp = 0.14 + 0.05 * ((t - 20.5) / 7.0)  # Lonely hollow shadow
        elif t < 36.5:
            amp = 0.26 + 0.10 * ((t - 27.5) / 9.0)  # Balanar rising power
        elif t < 47.0:
            amp = 0.24 + 0.08 * math.sin((t - 36.5) * 0.9)
        elif t < 57.6:
            amp = 0.30 - 0.06 * ((t - 47.0) / 10.6)
        else:
            amp = max(0.0, 0.24 * math.exp(-2.2 * (t - 57.6)))

        amp *= fade_in

        f1, f2, f3 = 36.71, 55.00, 73.42
        sub = (
            0.56 * math.sin(2 * math.pi * f1 * t)
            + 0.30 * math.sin(2 * math.pi * f2 * t + 0.35)
            + 0.14 * math.sin(2 * math.pi * f3 * t + 0.85)
        )

        # Scene 03 (13.0-20.5s): First sunrise warm-ominous D-A-F# harmonic swell
        if 13.0 < t < 20.8:
            u = (t - 13.0) / 7.8
            dawn_env = math.sin(math.pi * max(0.0, min(1.0, u))) ** 1.15
            dawn_pad = (
                0.15 * math.sin(2 * math.pi * 146.83 * t)
                + 0.11 * math.sin(2 * math.pi * 185.00 * t + 0.3)
                + 0.12 * math.sin(2 * math.pi * 220.00 * t + 0.7)
            ) * dawn_env
        else:
            dawn_pad = 0.0

        # Scene 04 (20.5-27.5s) & Scene 06 (36.5-47s): Cold minor suspense shimmer
        if (20.5 < t < 27.5) or (36.5 < t < 47.0):
            cold_pad = (
                0.08 * math.sin(2 * math.pi * 146.83 * t)
                + 0.07 * math.sin(2 * math.pi * 174.61 * t + 0.5)
                + 0.05 * math.sin(2 * math.pi * 220.00 * t + 1.0)
            ) * 0.65
        else:
            cold_pad = 0.0

        val = amp * sub + dawn_pad + cold_pad
        pan = 0.08 * math.sin(0.28 * t)
        L[i] += val * (1.0 - pan)
        R[i] += val * (1.0 + pan)

    # 2. Cinematic sub-bass booms at key scene arrivals
    booms = [
        (0.15, 0.38, 48.0),   # First Night open
        (6.05, 0.34, 46.0),   # World of Darkness
        (13.05, 0.52, 54.0),  # First Day sunrise hit
        (20.55, 0.32, 42.0),  # Last One quiet hollow drop
        (27.55, 0.56, 50.0),  # Balanar reveal
        (36.55, 0.44, 46.0),  # Nightmare night returns
        (47.05, 0.48, 44.0),  # Final Watcher forest
        (56.80, 0.58, 42.0),  # "still watching" low sting before darkness
    ]
    for tb, amp, f0 in booms:
        i0 = int(tb * SR)
        i1 = min(N, int((tb + 1.7) * SR))
        ph = 0.0
        for i in range(i0, i1):
            dt = (i - i0) / SR
            f = f0 * math.exp(-2.4 * dt) + 25.0
            ph += 2 * math.pi * f / SR
            e = min(1.0, dt / 0.014) * math.exp(-2.6 * dt)
            s = amp * e * math.sin(ph)
            L[i] += s
            R[i] += s

    # 3. Wing unfurl & midnight glide turbulence (Scene 05 29.0-33.5s & Scene 06 40.0-45.5s)
    lp_l = 0.0
    lp_r = 0.0
    for win_start, win_end, peak in [(28.8, 33.4, 0.24), (40.2, 45.6, 0.22)]:
        for i in range(int(win_start * SR), int(win_end * SR)):
            t = i / SR
            u = (t - win_start) / (win_end - win_start)
            env = math.sin(math.pi * u) ** 0.85
            flap = 0.55 + 0.45 * math.sin(2 * math.pi * 0.85 * (t - win_start))
            lp_l = lp_l * 0.94 + random.uniform(-1.0, 1.0) * 0.06
            lp_r = lp_r * 0.94 + random.uniform(-1.0, 1.0) * 0.06
            L[i] += peak * env * flap * lp_l
            R[i] += peak * env * flap * lp_r

    # 4. Distant nocturnal calls (Scenes 01, 02, 06)
    calls = [
        (2.4, 3.2, 148.0, 106.0, 0.09, -0.26),
        (9.2, 3.6, 136.0, 96.0, 0.09, 0.28),
        (38.0, 3.8, 132.0, 90.0, 0.10, -0.22),
    ]
    for t0, dur, fa, fb, peak, pan in calls:
        i0 = int(t0 * SR)
        i1 = min(N, int((t0 + dur) * SR))
        ph = 0.0
        for i in range(i0, i1):
            u = (i - i0) / max(1, i1 - i0)
            freq = fa + (fb - fa) * (u ** 0.85) + 1.8 * math.sin(2 * math.pi * 2.0 * u)
            ph += 2 * math.pi * freq / SR
            e = math.sin(math.pi * u) ** 1.6
            s = (0.76 * math.sin(ph) + 0.24 * math.sin(ph * 1.5)) * e * peak
            L[i] += s * (1.0 - pan)
            R[i] += s * (1.0 + pan)

    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        frames = bytearray()
        for i in range(N):
            frames.extend(
                struct.pack("<hh", int(clamp(L[i]) * 32767), int(clamp(R[i]) * 32767))
            )
        wf.writeframes(frames)


write_sound_layers(".playwright-cli/ns_sound_layers.wav")
print("Generated ns_sound_layers.wav")

# Extract cold night atmospheric wind bed from existing rain ambience asset (deep-filtered wind)
subprocess.run([
    "ffmpeg", "-y", "-ss", "2", "-t", "95",
    "-i", "public/assets/aistudio/cozy_cabin_rain_2min_e118cb18.mp4",
    "-vn",
    "-af", "asetrate=48000*0.52,aresample=48000,lowpass=f=360,highpass=f=28,atrim=0:59.5,afade=t=in:st=0:d=1.2,afade=t=out:st=57.8:d=1.7,volume=0.85",
    "-ar", "48000", "-ac", "2",
    ".playwright-cli/ns_wind_bed.wav"
], check=True)

# Master score bed (-30 dB underneath narration)
subprocess.run([
    "ffmpeg", "-y",
    "-i", ".playwright-cli/ns_wind_bed.wav",
    "-i", ".playwright-cli/ns_sound_layers.wav",
    "-filter_complex",
    "[0:a]volume=0.45[wind];"
    "[1:a]aecho=0.8:0.75:90|190:0.30|0.18,volume=0.68[score];"
    "[wind][score]amix=inputs=2:duration=first:normalize=0,"
    "acompressor=threshold=-22dB:ratio=2.4:attack=10:release=220,"
    "volume=-6dB,"
    "afade=t=out:st=57.8:d=1.7[bed]",
    "-map", "[bed]", "-ar", "48000", "-ac", "2",
    ".playwright-cli/ns_bed.wav"
], check=True)
print("Mastered ns_bed.wav")

# Mix user's 7 voiceover MP3s at exact scene entry points over the atmospheric bed
voices = [
    ("public/assets/aistudio/01_first_night_c139f24f.mp3", 500),
    ("public/assets/aistudio/02_world_of_darkness_a3fed365.mp3", 6350),
    ("public/assets/aistudio/03_first_day_11bdfc4f.mp3", 13300),
    ("public/assets/aistudio/04_last_one_546a0df4.mp3", 20900),
    ("public/assets/aistudio/05_balanar_d52f8ab6.mp3", 27800),
    ("public/assets/aistudio/06_nightmare_8adc0f84.mp3", 36650),
    ("public/assets/aistudio/07_final_line_040df624.mp3", 47200),
]

voice_inputs = ["-i", ".playwright-cli/ns_bed.wav"]
filter_parts = ["[0:a]aresample=48000,aformat=sample_rates=48000:channel_layouts=stereo[bed]"]
mix_refs = []
for idx, (vpath, delay_ms) in enumerate(voices, start=1):
    voice_inputs.extend(["-i", vpath])
    filter_parts.append(
        f"[{idx}:a]aresample=48000,aformat=sample_rates=48000:channel_layouts=stereo,"
        f"highpass=f=75,lowpass=f=13800,acompressor=threshold=-20dB:ratio=2.8:attack=8:release=180,"
        f"loudnorm=I=-14:TP=-3:LRA=5,adelay={delay_ms}|{delay_ms}[v{idx}]"
    )
    mix_refs.append(f"[v{idx}]")

filter_parts.append(
    f"{''.join(mix_refs)}amix=inputs=7:duration=longest:normalize=0,"
    "alimiter=limit=-13.2dB:attack=5:release=120:level=disabled[voices]"
)
filter_parts.append(
    "[bed][voices]amix=inputs=2:duration=first:dropout_transition=3:normalize=0,"
    "alimiter=limit=-14.2dB:attack=5:release=140:level=disabled,"
    "afade=t=out:st=58.0:d=1.5[aout]"
)

subprocess.run([
    "ffmpeg", "-y",
    *voice_inputs,
    "-filter_complex", ";".join(filter_parts),
    "-map", "[aout]", "-ar", "48000", "-ac", "2",
    ".playwright-cli/ns_final_audio.wav"
], check=True)
print("Mastered ns_final_audio.wav with all 7 voices")

# Phrase-locked dark-fantasy Shorts subtitles matched to exact silencedetect cue windows of the 7 uploaded MP3s
ass_content = r"""[Script Info]
Title: Balanar - Night Stalker Lore Documentary
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 1
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: SubMain,DejaVu Serif,46,&H00EEF4F7,&H00EEF4F7,&HBB030A10,&H9902070A,1,0,0,0,100,100,0.6,0,3,18,0,2,80,80,430,1
Style: SubAccent,DejaVu Serif,52,&H009BE0FF,&H009BE0FF,&HCC030A10,&HAA02070A,1,0,0,0,100,100,1.2,0,3,20,0,2,80,80,445,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 1,0:00:00.50,0:00:02.50,SubMain,,0,0,0,,{\fad(150,150)}Before the sun ever rose,
Dialogue: 1,0:00:02.85,0:00:05.10,SubMain,,0,0,0,,{\fad(140,200)}the world belonged to the {\c&H0080D2FF&}NIGHT{\c}.
Dialogue: 1,0:00:06.35,0:00:08.85,SubMain,,0,0,0,,{\fad(150,150)}Ancient creatures ruled the {\c&H0080D2FF&}DARKNESS{\c},
Dialogue: 1,0:00:09.10,0:00:12.25,SubMain,,0,0,0,,{\fad(150,200)}hunting beneath a sky\Nthat had never known daylight.
Dialogue: 1,0:00:13.30,0:00:15.10,SubAccent,,0,0,0,,{\fad(140,160)}Then came the {\c&H0080D2FF&}FIRST DAY{\c}.
Dialogue: 1,0:00:15.50,0:00:19.95,SubMain,,0,0,0,,{\fad(150,220)}And when the sun appeared,\Nthe creatures of darkness\Nbegan to disappear.
Dialogue: 1,0:00:20.90,0:00:22.10,SubMain,,0,0,0,,{\fad(120,120)}One by one,
Dialogue: 1,0:00:22.30,0:00:23.30,SubMain,,0,0,0,,{\fad(120,140)}they vanished.
Dialogue: 1,0:00:23.85,0:00:24.80,SubMain,,0,0,0,,{\fad(120,140)}All of them…
Dialogue: 1,0:00:25.45,0:00:26.85,SubAccent,,0,0,0,,{\fad(120,220)}{\c&H0080D2FF&}EXCEPT ONE{\c}.
Dialogue: 1,0:00:27.80,0:00:29.85,SubMain,,0,0,0,,{\fad(150,150)}His name was {\c&H0080D2FF&}BALANAR{\c}.
Dialogue: 1,0:00:30.15,0:00:31.50,SubAccent,,0,0,0,,{\fad(140,160)}The {\c&H0080D2FF&}NIGHT STALKER{\c}.
Dialogue: 1,0:00:31.85,0:00:36.20,SubMain,,0,0,0,,{\fad(150,220)}The last living reminder of a world\Nwhere darkness ruled forever.
Dialogue: 1,0:00:36.65,0:00:39.00,SubMain,,0,0,0,,{\fad(140,140)}Now, when the sun disappears,
Dialogue: 1,0:00:39.15,0:00:41.65,SubMain,,0,0,0,,{\fad(140,160)}he returns to what he was born to be.
Dialogue: 1,0:00:41.90,0:00:43.50,SubMain,,0,0,0,,{\fad(140,160)}A creature of the {\c&H0080D2FF&}NIGHT{\c}.
Dialogue: 1,0:00:43.75,0:00:46.85,SubMain,,0,0,0,,{\fad(150,220)}A living {\c&H0080D2FF&}NIGHTMARE{\c}\Nwaiting in the darkness.
Dialogue: 1,0:00:47.20,0:00:51.40,SubMain,,0,0,0,,{\fad(160,180)}Children were once warned\Nthat the darkness held something terrible.
Dialogue: 1,0:00:51.85,0:00:52.80,SubAccent,,0,0,0,,{\fad(120,160)}They were right.
Dialogue: 1,0:00:53.20,0:00:55.30,SubMain,,0,0,0,,{\fad(140,160)}Because somewhere beyond the light,
Dialogue: 1,0:00:55.70,0:00:58.05,SubAccent,,0,0,0,,{\fad(140,220)}{\c&H0080D2FF&}NIGHT STALKER{\c}\NIS STILL WATCHING.
"""

with open(".playwright-cli/night_stalker.ass", "w") as f:
    f.write(ass_content)

# 15 controlled cinema shots across Scenes 01-07 + phrase-locked burned subtitles
# Total = 180 + 210 + 225 + 210 + 270 + 315 + 375 = 1785 frames = 59.50s @ 30fps
# Note: Final 42 frames (1.40s) are pure visual darkness as requested.
filter_script = """
[0:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=3[s1_a][s1_b][s7_a];
[1:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s2_a][s2_b];
[2:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s3_a][s3_b];
[3:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s4_a][s4_b];
[4:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=3[s5_a][s5_b][s7_b];
[5:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s6_a][s6_b];

[s1_a]zoompan=z='1.18+0.12*(on/90)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.86-0.34*(on/90))':d=90:s=1080x1920:fps=30,format=yuv420p[v0];
[s1_b]zoompan=z='1.30+0.18*(on/90)':x='iw*(0.52+0.12*(on/90))-(iw/zoom/2)':y='ih*(0.42-0.08*(on/90))-(ih/zoom/2)':d=90:s=1080x1920:fps=30,format=yuv420p[v1];

[s2_a]zoompan=z='1.18':x='(iw-iw/zoom)*(0.15+0.42*(on/105))':y='(ih-ih/zoom)*(0.66-0.18*(on/105))':d=105:s=1080x1920:fps=30,format=yuv420p[v2];
[s2_b]zoompan=z='1.22+0.16*(on/105)':x='iw*0.58-(iw/zoom/2)':y='(ih-ih/zoom)*(0.44-0.22*(on/105))':d=105:s=1080x1920:fps=30,format=yuv420p[v3];

[s3_a]zoompan=z='1.24':x='(iw-iw/zoom)*(0.75-0.35*(on/105))':y='(ih-ih/zoom)*(0.25+0.25*(on/105))':d=105:s=1080x1920:fps=30,format=yuv420p[v4];
[s3_b]zoompan=z='1.26+0.22*(on/120)':x='iw*0.66-(iw/zoom/2)':y='ih*0.56-(ih/zoom/2)':d=120:s=1080x1920:fps=30,format=yuv420p[v5];

[s4_a]zoompan=z='1.12':x='(iw-iw/zoom)*(0.82-0.44*(on/105))':y='ih*0.48-(ih/zoom/2)':d=105:s=1080x1920:fps=30,format=yuv420p[v6];
[s4_b]zoompan=z='1.28+0.44*(on/105)':x='iw*0.41-(iw/zoom/2)':y='ih*0.44-(ih/zoom/2)':d=105:s=1080x1920:fps=30,format=yuv420p[v7];

[s5_a]zoompan=z='1.18+0.12*(on/135)':x='iw*0.48-(iw/zoom/2)':y='(ih-ih/zoom)*(0.56-0.20*(on/135))':d=135:s=1080x1920:fps=30,format=yuv420p[v8];
[s5_b]zoompan=z='1.32+0.42*(on/135)':x='iw*0.44-(iw/zoom/2)':y='ih*0.36-(ih/zoom/2)':d=135:s=1080x1920:fps=30,format=yuv420p[v9];

[s6_a]zoompan=z='1.26':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.92-0.44*(on/150))':d=150:s=1080x1920:fps=30,format=yuv420p[v10];
[s6_b]zoompan=z='1.24+0.14*(on/165)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.44-0.26*(on/165))':d=165:s=1080x1920:fps=30,format=yuv420p[v11];

[s7_a]zoompan=z='2.05+0.35*(on/150)':x='iw*0.76-(iw/zoom/2)':y='ih*0.29-(ih/zoom/2)':d=150:s=1080x1920:fps=30,eq=brightness=-0.06:contrast=1.08:saturation=0.82,format=yuv420p[v12];
[s7_b]zoompan=z='1.48+0.68*(on/183)':x='iw*0.44-(iw/zoom/2)':y='ih*0.35-(ih/zoom/2)':d=183:s=1080x1920:fps=30,eq=brightness=-0.08:contrast=1.10:saturation=0.78,fade=t=out:st=5.30:d=0.80,format=yuv420p[v13];
color=c=black:s=1080x1920:r=30:d=1.40,format=yuv420p[v14];

[v0][v1][v2][v3][v4][v5][v6][v7][v8][v9][v10][v11][v12][v13][v14]concat=n=15:v=1:a=0,eq=contrast=1.05:saturation=0.92,vignette=PI/4.6,fade=t=in:st=0:d=0.5,subtitles=.playwright-cli/night_stalker.ass[vout]
""".strip()

with open(".playwright-cli/ns_filter.txt", "w") as f:
    f.write(filter_script)

os.makedirs("public/assets", exist_ok=True)
out_mp4 = "public/assets/calm-companion-night-stalker-balanar.mp4"
subprocess.run([
    "ffmpeg", "-y",
    "-i", "src/assets/images/ns_scene_01_first_night_1796388574777.jpg",
    "-i", "src/assets/images/ns_scene_02_world_of_darkness_1796388575376.jpg",
    "-i", "src/assets/images/ns_scene_03_first_day_1796388576394.jpg",
    "-i", "src/assets/images/ns_scene_04_last_one_1796388576311.jpg",
    "-i", "src/assets/images/ns_scene_05_balanar_1796388578150.jpg",
    "-i", "src/assets/images/ns_scene_06_nightmare_1796388578594.jpg",
    "-i", ".playwright-cli/ns_final_audio.wav",
    "-filter_complex_script", ".playwright-cli/ns_filter.txt",
    "-map", "[vout]", "-map", "6:a",
    "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-ar", "48000", "-b:a", "128k",
    "-movflags", "+faststart", "-shortest",
    out_mp4,
], check=True)

subprocess.run([
    "ffmpeg", "-y",
    "-i", "src/assets/images/ns_scene_05_balanar_1796388578150.jpg",
    "-vf", "scale=540:960",
    "-q:v", "3",
    "public/assets/calm-companion-night-stalker-poster.jpg"
], check=True)

print("Built", out_mp4, "bytes:", os.path.getsize(out_mp4))

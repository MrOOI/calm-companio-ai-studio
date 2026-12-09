import math
import random
import struct
import subprocess
import wave

SR = 48000
DUR = 60.0
N = int(SR * DUR)


def clamp(x, lo=-0.95, hi=0.95):
    return lo if x < lo else (hi if x > hi else x)


def write_sound_layers(path):
    random.seed(108)
    L = [0.0] * N
    R = [0.0] * N

    # 1. Dark Reef abyssal sub-drone (C#1 = 34.65 Hz, G#1 = 51.91 Hz, C#2 = 69.30 Hz)
    # Drops dramatically at 32.0s (Betrayal), swells into wide atmospheric tone at 41.0s (Freedom),
    # tightens into tense low note at 51.0s, drops to silence before sharp sting at 57.05s.
    for i in range(N):
        t = i / SR
        fade_in = min(1.0, t / 1.4)

        if t < 5.0:
            amp = 0.22 + 0.08 * (t / 5.0)
        elif t < 13.0:
            amp = 0.28
        elif t < 20.0:
            amp = 0.26 + 0.06 * ((t - 13.0) / 7.0)
        elif t < 32.0:
            amp = 0.36 + 0.06 * math.sin((t - 20.0) * 1.4)  # Escape drive
        elif t < 41.0:
            # Betrayal: sudden drop to hollow near-silence + cold sub pulse
            amp = 0.06 + 0.04 * ((t - 32.0) / 9.0)
        elif t < 51.0:
            # Freedom: rising emotional atmospheric swell
            u = (t - 41.0) / 10.0
            amp = 0.16 + 0.16 * math.sin(math.pi * min(1.0, u * 0.85))
        elif t < 56.8:
            amp = 0.24
        elif t < 57.05:
            amp = 0.02  # brief tense silence before cut-to-black sting
        else:
            amp = max(0.0, 0.14 * math.exp(-1.4 * (t - 57.05)))

        amp *= fade_in

        f1, f2, f3 = 34.65, 51.91, 69.30
        sub = (
            0.56 * math.sin(2 * math.pi * f1 * t)
            + 0.30 * math.sin(2 * math.pi * f2 * t + 0.3)
            + 0.14 * math.sin(2 * math.pi * f3 * t + 0.8)
        )

        # Wide atmospheric open-ocean chord (C#3-E3-G#3-B3 subtle cinematic pad) in Scene 6 (41-51s)
        if 40.8 < t < 51.4:
            u = (t - 40.8) / 10.6
            env_pad = (math.sin(math.pi * max(0.0, min(1.0, u))) ** 1.1)
            pad = (
                0.15 * math.sin(2 * math.pi * 138.59 * t)
                + 0.11 * math.sin(2 * math.pi * 164.81 * t + 0.4)
                + 0.12 * math.sin(2 * math.pi * 207.65 * t + 0.9)
                + 0.07 * math.sin(2 * math.pi * 246.94 * t + 1.2)
            ) * env_pad
        else:
            pad = 0.0

        val = amp * sub + pad
        pan = 0.09 * math.sin(0.32 * t)
        L[i] += val * (1.0 - pan)
        R[i] += val * (1.0 + pan)

    # 2. Muffled underwater metallic prison clangs & rattling chains (Scenes 1-3, and Gate Slam at 32.1s)
    metal_hits = [
        # (time, dur, base_freq, amp, pan)
        (1.6, 1.5, 195.0, 0.12, -0.35),
        (4.8, 1.6, 172.0, 0.16, 0.30),
        (7.4, 1.2, 238.0, 0.10, -0.40),
        (10.6, 1.4, 184.0, 0.11, 0.25),
        (15.2, 1.1, 215.0, 0.09, -0.20),
        (20.1, 1.8, 148.0, 0.24, 0.00),   # Escape gates burst open
        (22.4, 0.9, 260.0, 0.14, 0.35),   # Snapping chain
        (25.8, 1.0, 224.0, 0.13, -0.30),
        (32.08, 2.2, 128.0, 0.32, 0.00),  # Heavy bulkhead gate SLAM (Betrayal)
    ]
    for t0, dur, f0, peak, pan in metal_hits:
        i0 = int(t0 * SR)
        i1 = min(N, int((t0 + dur) * SR))
        for i in range(i0, i1):
            dt = (i - i0) / SR
            env = min(1.0, dt / 0.006) * math.exp(-3.2 * dt / max(dur, 0.3))
            # Inharmonic underwater damped steel ratios
            tone = (
                0.50 * math.sin(2 * math.pi * f0 * dt)
                + 0.32 * math.sin(2 * math.pi * (f0 * 1.41) * dt)
                + 0.18 * math.sin(2 * math.pi * (f0 * 2.13) * dt)
            ) * env * peak
            L[i] += tone * (1.0 - pan)
            R[i] += tone * (1.0 + pan)

    # 3. Eerie distant Dark Reef abyssal calls (at 6.5s, 17.5s, 36.5s, 46.5s)
    deep_calls = [
        (6.4, 3.8, 154.0, 108.0, 0.11, 0.30),
        (17.2, 3.4, 138.0, 98.0, 0.10, -0.28),
        (36.4, 3.6, 126.0, 86.0, 0.09, 0.22),
        (46.0, 4.4, 185.0, 142.0, 0.11, -0.18),
    ]
    for t0, dur, f_a, f_b, peak, pan in deep_calls:
        i0 = int(t0 * SR)
        i1 = min(N, int((t0 + dur) * SR))
        phase = 0.0
        for i in range(i0, i1):
            u = (i - i0) / max(1, (i1 - i0))
            freq = f_a + (f_b - f_a) * (u ** 0.85) + 2.0 * math.sin(2 * math.pi * 2.0 * u)
            phase += 2 * math.pi * freq / SR
            env = math.sin(math.pi * u) ** 1.6
            s = (0.78 * math.sin(phase) + 0.22 * math.sin(phase * 1.5)) * env * peak
            L[i] += s * (1.0 - pan)
            R[i] += s * (1.0 + pan)

    # 4. Heartbeat (Scenes 1 & 3) + Rising Escape Percussion (Scene 4) + Finale Bass Hits
    beats = []
    # Subtle tense heartbeat in Hook & Prisoner close-up
    for tb in [0.9, 2.3, 3.6, 13.4, 15.0, 16.6, 18.1, 19.3]:
        beats.append((tb, 0.22, 48.0))
        beats.append((tb + 0.27, 0.14, 42.0))

    # Rising escape percussion (20.2s - 31.6s)
    t_cur = 20.2
    while t_cur < 31.6:
        step = 0.56 if t_cur < 25.5 else 0.40
        beats.append((t_cur, 0.36, 58.0))
        t_cur += step

    for tb, amp, f0 in beats:
        i0 = int(tb * SR)
        i1 = min(N, int((tb + 0.42) * SR))
        ph = 0.0
        for i in range(i0, i1):
            dt = (i - i0) / SR
            f = f0 * math.exp(-3.2 * dt) + 26.0
            ph += 2 * math.pi * f / SR
            e = min(1.0, dt / 0.008) * math.exp(-7.8 * dt)
            s = amp * e * math.sin(ph)
            L[i] += s
            R[i] += s

    # Cinematic bass impacts at key story beats
    booms = [
        (0.15, 0.42, 50.0),   # Dark Reef open
        (3.30, 0.48, 54.0),   # "But one prisoner did."
        (20.05, 0.62, 60.0),  # "Then came the escape."
        (32.05, 0.58, 46.0),  # Gate slam / Betrayal drop
        (41.05, 0.44, 52.0),  # Freedom open ocean
        (54.30, 0.66, 48.0),  # "But they had released a predator."
        (57.05, 0.72, 64.0),  # Sharp cut-to-black SLARK hit
    ]
    for tb, amp, f0 in booms:
        i0 = int(tb * SR)
        i1 = min(N, int((tb + 1.6) * SR))
        ph = 0.0
        for i in range(i0, i1):
            dt = (i - i0) / SR
            f = f0 * math.exp(-2.6 * dt) + 27.0
            ph += 2 * math.pi * f / SR
            e = min(1.0, dt / 0.010) * math.exp(-2.7 * dt)
            s = amp * e * math.sin(ph)
            L[i] += s
            R[i] += s

    # 5. Underwater rushing water turbulence in Scene 4 Escape (20.0s - 32.0s)
    lp_l = 0.0
    lp_r = 0.0
    for i in range(int(20.0 * SR), int(32.0 * SR)):
        t = i / SR
        dt = t - 20.0
        rush = math.sin(math.pi * min(1.0, dt / 12.0)) ** 0.65
        surge = 0.55 + 0.45 * math.sin(2 * math.pi * 1.6 * dt)
        lp_l = lp_l * 0.93 + random.uniform(-1.0, 1.0) * 0.07
        lp_r = lp_r * 0.93 + random.uniform(-1.0, 1.0) * 0.07
        L[i] += 0.30 * rush * surge * lp_l
        R[i] += 0.30 * rush * surge * lp_r

    # 6. Sharp underwater predator swipe/sting at 57.05s ("SLARK")
    st_l = 0.0
    st_r = 0.0
    i0 = int(57.05 * SR)
    i1 = min(N, int(58.4 * SR))
    for i in range(i0, i1):
        dt = (i - i0) / SR
        env = min(1.0, dt / 0.008) * math.exp(-3.8 * dt)
        st_l = st_l * 0.85 + random.uniform(-1.0, 1.0) * 0.15
        st_r = st_r * 0.85 + random.uniform(-1.0, 1.0) * 0.15
        chirp = math.sin(2 * math.pi * (420.0 * math.exp(-4.5 * dt) + 85.0) * dt)
        L[i] += (0.28 * chirp + 0.25 * st_l) * env
        R[i] += (0.28 * chirp + 0.25 * st_r) * env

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


write_sound_layers(".playwright-cli/slark_sound_layers.wav")
print("Generated slark_sound_layers.wav")

# Extract pitch-shifted real water turbulence bed from existing rain asset
subprocess.run([
    "ffmpeg", "-y", "-ss", "3", "-t", "98",
    "-i", "public/assets/aistudio/cozy_cabin_rain_2min_e118cb18.mp4",
    "-vn",
    "-af", "asetrate=48000*0.60,aresample=48000,lowpass=f=440,highpass=f=32,atrim=0:60,afade=t=in:st=0:d=1.2,afade=t=out:st=58.2:d=1.8,volume=1.25",
    "-ar", "48000", "-ac", "2",
    ".playwright-cli/slark_ocean_bed.wav"
], check=True)

# Master audio with underwater chamber echo + strict -12.5 dB peak ceiling
subprocess.run([
    "ffmpeg", "-y",
    "-i", ".playwright-cli/slark_ocean_bed.wav",
    "-i", ".playwright-cli/slark_sound_layers.wav",
    "-filter_complex",
    "[0:a]volume=0.52[ocean];"
    "[1:a]aecho=0.8:0.75:85|180:0.32|0.20,volume=0.75[layers];"
    "[ocean][layers]amix=inputs=2:duration=first:normalize=0,"
    "acompressor=threshold=-20dB:ratio=2.5:attack=10:release=200,"
    "alimiter=limit=-12.5dB:attack=5:release=140:level=disabled,"
    "afade=t=out:st=58.6:d=1.4[aout]",
    "-map", "[aout]", "-ar", "48000", "-ac", "2",
    ".playwright-cli/slark_audio.wav"
], check=True)
print("Mastered slark_audio.wav")

# Subtitles & Title Cards (.ass) — Shorts safe area + emphasized lore keywords
ass_content = r"""[Script Info]
Title: Slark - The Only Prisoner Who Escaped Dark Reef
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 1
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TitleTop,DejaVu Serif,42,&H00A8D4EB,&H00A8D4EB,&HCC040B10,&HAA02070A,1,0,0,0,100,100,2.4,0,1,3,2,8,60,60,180,1
Style: SubMain,DejaVu Serif,46,&H00EEF4F7,&H00EEF4F7,&HBB030A10,&H9902070A,1,0,0,0,100,100,0.6,0,3,18,0,2,80,80,430,1
Style: SubHunt,DejaVu Serif,52,&H009BE0FF,&H009BE0FF,&HCC030A10,&HAA02070A,1,0,0,0,100,100,1.2,0,3,20,0,2,80,80,445,1
Style: RevealTitle,DejaVu Serif,78,&H00A8D4EB,&H00A8D4EB,&HCC030A10,&H00000000,1,0,0,0,100,100,4.5,0,1,4,3,5,60,60,0,1
Style: RevealSub,DejaVu Sans,30,&H00D4E4EC,&H00D4E4EC,&HCC030A10,&H00000000,1,0,0,0,100,100,3.2,0,1,2,2,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 2,0:00:00.25,0:00:04.75,TitleTop,,0,0,0,,{\fad(220,300)}THE ONLY ONE WHO ESCAPED
Dialogue: 1,0:00:00.35,0:00:03.20,SubMain,,0,0,0,,{\fad(180,180)}{\c&H0080D2FF&}DARK REEF{\c} was a prison\Nno one was supposed to escape.
Dialogue: 1,0:00:03.35,0:00:04.90,SubHunt,,0,0,0,,{\fad(120,200)}But one {\c&H0080D2FF&}PRISONER{\c} did.
Dialogue: 1,0:00:05.20,0:00:09.00,SubMain,,0,0,0,,{\fad(200,180)}Far beneath the sea, {\c&H0080D2FF&}DARK REEF{\c} held
Dialogue: 1,0:00:09.10,0:00:12.85,SubMain,,0,0,0,,{\fad(180,220)}some of the most dangerous\Ncreatures alive.
Dialogue: 1,0:00:13.15,0:00:16.25,SubMain,,0,0,0,,{\fad(200,180)}Among them was {\c&H0080D2FF&}SLARK{\c} —
Dialogue: 1,0:00:16.35,0:00:19.85,SubMain,,0,0,0,,{\fad(180,220)}a {\c&H0080D2FF&}PRISONER{\c} who learned to survive\Nby watching, waiting… and thinking.
Dialogue: 1,0:00:20.15,0:00:23.00,SubHunt,,0,0,0,,{\fad(120,180)}Then came the {\c&H0080D2FF&}ESCAPE{\c}.
Dialogue: 1,0:00:23.20,0:00:27.40,SubMain,,0,0,0,,{\fad(160,200)}{\c&H0080D2FF&}PRISONERS{\c} made their move.
Dialogue: 1,0:00:27.60,0:00:31.80,SubMain,,0,0,0,,{\fad(160,220)}Through collapsing tunnels,\N{\c&H0080D2FF&}SLARK{\c} vanished into the chaos.
Dialogue: 1,0:00:32.25,0:00:35.75,SubMain,,0,0,0,,{\fad(180,200)}But the {\c&H0080D2FF&}ESCAPE{\c} did not go as planned.
Dialogue: 1,0:00:36.00,0:00:40.75,SubMain,,0,0,0,,{\fad(200,250)}The others were left behind.
Dialogue: 1,0:00:41.30,0:00:44.95,SubMain,,0,0,0,,{\fad(220,180)}{\c&H0080D2FF&}SLARK{\c} escaped {\c&H0080D2FF&}DARK REEF{\c}…
Dialogue: 1,0:00:45.15,0:00:50.75,SubMain,,0,0,0,,{\fad(180,250)}and became a {\c&H0080D2FF&}FUGITIVE{\c} in a world\Nthat had forgotten him.
Dialogue: 1,0:00:51.15,0:00:54.10,SubMain,,0,0,0,,{\fad(200,200)}They thought they had lost a {\c&H0080D2FF&}PRISONER{\c}.
Dialogue: 1,0:00:54.35,0:00:56.90,SubHunt,,0,0,0,,{\fad(140,180)}But they had released a {\c&H0080D2FF&}PREDATOR{\c}.
Dialogue: 2,0:00:57.15,0:00:59.75,RevealTitle,,0,0,0,,{\pos(540,910)\fad(150,550)}SLARK
Dialogue: 2,0:00:57.25,0:00:59.75,RevealSub,,0,0,0,,{\pos(540,995)\fad(180,550)}THE SURVIVOR OF DARK REEF
"""

with open(".playwright-cli/slark.ass", "w") as f:
    f.write(ass_content)

# 15 dynamic camera shots across the 6 high-res 9:16 assets (exact 1800 frames = 60.00s @ 30fps)
# Scene 1 (0-5s):   72 + 78 = 150 frames
# Scene 2 (5-13s):  120 + 120 = 240 frames
# Scene 3 (13-20s): 105 + 105 = 210 frames
# Scene 4 (20-32s): 105 + 129 + 126 = 360 frames
# Scene 5 (32-41s): 126 + 144 = 270 frames
# Scene 6 (41-51s): 150 + 150 = 300 frames
# Scene 7 (51-60s): 174 + 96 = 270 frames
# Total = 1800 frames = 60.00s!
filter_script = """
[0:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s1_a][s1_b];
[1:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=4[s2_a][s2_b][s3_a][s3_b];
[2:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=3[s4_a][s4_b][s4_c];
[3:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s5_a][s5_b];
[4:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s6_a][s6_b];
[5:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s7_a][s7_b];

[s1_a]zoompan=z='1.18+0.14*(on/72)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.12+0.40*(on/72))':d=72:s=1080x1920:fps=30,format=yuv420p[v0];
[s1_b]zoompan=z='1.38+0.55*(on/78)':x='iw*0.50-(iw/zoom/2)':y='ih*0.77-(ih/zoom/2)':d=78:s=1080x1920:fps=30,format=yuv420p[v1];

[s2_a]zoompan=z='1.34':x='(iw-iw/zoom)*(0.25+0.42*(on/120))':y='(ih-ih/zoom)*(0.06+0.26*(on/120))':d=120:s=1080x1920:fps=30,format=yuv420p[v2];
[s2_b]zoompan=z='1.20+0.16*(on/120)':x='iw*0.48-(iw/zoom/2)':y='(ih-ih/zoom)*(0.30+0.22*(on/120))':d=120:s=1080x1920:fps=30,format=yuv420p[v3];

[s3_a]zoompan=z='1.82+0.32*(on/105)':x='iw*0.33-(iw/zoom/2)':y='ih*0.44-(ih/zoom/2)':d=105:s=1080x1920:fps=30,format=yuv420p[v4];
[s3_b]zoompan=z='1.72':x='(iw-iw/zoom)*(0.22+0.55*(on/105))':y='ih*0.64-(ih/zoom/2)':d=105:s=1080x1920:fps=30,format=yuv420p[v5];

[s4_a]zoompan=z='1.44-0.24*(on/105)':x='iw*0.52-(iw/zoom/2)+14*sin(on*1.6)*lt(on,18)':y='ih*0.38-(ih/zoom/2)+10*cos(on*1.9)*lt(on,18)':d=105:s=1080x1920:fps=30,format=yuv420p[v6];
[s4_b]zoompan=z='1.40+0.22*(on/129)':x='(iw-iw/zoom)*(0.38+0.32*(on/129))':y='(ih-ih/zoom)*(0.32+0.20*(on/129))':d=129:s=1080x1920:fps=30,format=yuv420p[v7];
[s4_c]zoompan=z='1.58+0.30*(on/126)':x='iw*0.62-(iw/zoom/2)':y='ih*0.47-(ih/zoom/2)':d=126:s=1080x1920:fps=30,format=yuv420p[v8];

[s5_a]zoompan=z='1.50-0.30*(on/126)':x='(iw-iw/zoom)*(0.44+0.06*(on/126))':y='(ih-ih/zoom)*(0.42+0.10*(on/126))':d=126:s=1080x1920:fps=30,format=yuv420p[v9];
[s5_b]zoompan=z='1.34+0.36*(on/144)':x='iw*0.62-(iw/zoom/2)':y='ih*0.50-(ih/zoom/2)':d=144:s=1080x1920:fps=30,format=yuv420p[v10];

[s6_a]zoompan=z='1.28':x='iw*0.52-(iw/zoom/2)':y='(ih-ih/zoom)*(0.72-0.38*(on/150))':d=150:s=1080x1920:fps=30,format=yuv420p[v11];
[s6_b]zoompan=z='1.36-0.32*(on/150)':x='iw*0.55-(iw/zoom/2)-0.05*iw*(on/150)':y='ih*0.44-(ih/zoom/2)':d=150:s=1080x1920:fps=30,format=yuv420p[v12];

[s7_a]zoompan=z='1.14+0.36*(on/174)':x='iw*0.48-(iw/zoom/2)':y='ih*0.45-(ih/zoom/2)':d=174:s=1080x1920:fps=30,format=yuv420p[v13];
[s7_b]zoompan=z='1.50+0.16*(on/96)':x='iw*0.48-(iw/zoom/2)':y='ih*0.44-(ih/zoom/2)':d=96:s=1080x1920:fps=30,format=yuv420p[v14];

[v0][v1][v2][v3][v4][v5][v6][v7][v8][v9][v10][v11][v12][v13][v14]concat=n=15:v=1:a=0,eq=contrast=1.06:saturation=1.04,vignette=PI/4.6,fade=t=in:st=0:d=0.6,fade=t=out:st=56.92:d=0.18,subtitles=.playwright-cli/slark.ass[vout]
""".strip()

with open(".playwright-cli/slark_filter.txt", "w") as f:
    f.write(filter_script)
print("Prepared Slark 15-shot 60s filter script")

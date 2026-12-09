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

def env_ad(t, t0, attack, decay):
    if t < t0 or t > t0 + attack + decay:
        return 0.0
    dt = t - t0
    if dt < attack:
        return dt / max(attack, 1e-4)
    return math.exp(-4.5 * (dt - attack) / max(decay, 1e-4))

def write_sound_layers(path):
    random.seed(42)
    L = [0.0] * N
    R = [0.0] * N

    # 1. Dark sub-bass abyssal drone (D1 = 36.71 Hz, A1 = 55.0 Hz, D2 = 73.42 Hz)
    # Swells during Scene 1-2, drops slightly for Scene 4 tension, surges in Scene 5, opens in Scene 6, deepens in Scene 7
    for i in range(N):
        t = i / SR
        if t > 58.6:
            fade_end = max(0.0, 1.0 - (t - 58.6) / 1.0)
        else:
            fade_end = 1.0
        fade_in = min(1.0, t / 1.8)

        # Intensity curve across scenes
        if t < 5.0:
            amp = 0.20 + 0.10 * (t / 5.0)
        elif t < 13.0:
            amp = 0.30
        elif t < 22.0:
            amp = 0.28 + 0.05 * math.sin((t - 13.0) * 0.6)
        elif t < 31.0:
            amp = 0.22 + 0.14 * ((t - 22.0) / 9.0)  # rising tension
        elif t < 42.0:
            amp = 0.40  # chase intensity
        elif t < 51.0:
            amp = 0.24  # lighter ethereal surface moment
        elif t < 58.5:
            amp = 0.34 * (1.0 - 0.35 * ((t - 51.0) / 7.5))
        else:
            amp = 0.05

        amp *= fade_in * fade_end

        # Sub fundamental + fifth + moody minor third shimmer in surface
        f1 = 36.71
        f2 = 55.0
        f3 = 73.42
        sub = (
            0.55 * math.sin(2 * math.pi * f1 * t)
            + 0.32 * math.sin(2 * math.pi * f2 * t + 0.4)
            + 0.15 * math.sin(2 * math.pi * f3 * t + 0.9)
        )
        # Subtle surface shimmer chord (D-F-A pad) only during Scene 6 (42-51s)
        if 41.5 < t < 51.5:
            surf_env = math.sin(math.pi * max(0.0, min(1.0, (t - 41.5) / 10.0)))
            shimmer = (
                0.16 * math.sin(2 * math.pi * 146.83 * t)
                + 0.11 * math.sin(2 * math.pi * 174.61 * t + 0.3)
                + 0.11 * math.sin(2 * math.pi * 220.00 * t + 0.7)
            ) * surf_env
        else:
            shimmer = 0.0

        val = amp * sub + shimmer
        # Gentle stereo drift
        pan = 0.08 * math.sin(0.25 * t)
        L[i] += val * (1.0 - pan)
        R[i] += val * (1.0 + pan)

    # 2. Distant leviathan / whale-like deep atmospheric calls (at 3.0s, 15.5s, 26.0s, 45.0s, 52.5s)
    whale_calls = [
        (3.2, 4.2, 165.0, 118.0, 0.16, -0.25),
        (15.2, 4.8, 148.0, 102.0, 0.15, 0.30),
        (25.5, 3.8, 132.0, 96.0, 0.14, -0.20),
        (44.5, 4.5, 196.0, 146.0, 0.13, 0.25),
        (52.2, 4.2, 142.0, 92.0, 0.17, 0.0),
    ]
    for t0, dur, f_start, f_end, peak, pan in whale_calls:
        i0 = int(t0 * SR)
        i1 = min(N, int((t0 + dur) * SR))
        phase = 0.0
        for i in range(i0, i1):
            u = (i - i0) / max(1, (i1 - i0))
            freq = f_start + (f_end - f_start) * (u ** 0.85) + 2.5 * math.sin(2 * math.pi * 2.2 * u)
            phase += 2 * math.pi * freq / SR
            env = math.sin(math.pi * u) ** 1.6
            tone = (0.75 * math.sin(phase) + 0.25 * math.sin(phase * 1.5)) * env * peak
            L[i] += tone * (1.0 - pan)
            R[i] += tone * (1.0 + pan)

    # 3. Heartbeat & cinematic war-pulse percussion
    # Slow double heartbeat in Scene 4 (22.5s - 30.5s), accelerating pulse in Scene 5 (31.0s - 41.5s)
    beats = []
    # Scene 4 double-pulse heartbeats
    for tb in [22.6, 24.4, 26.2, 27.8, 29.3, 30.3]:
        beats.append((tb, 0.28, 52.0))
        beats.append((tb + 0.28, 0.19, 46.0))
    # Scene 5 driving chase pulses
    t_cur = 31.0
    while t_cur < 41.5:
        beats.append((t_cur, 0.38, 62.0))
        t_cur += 0.55 if t_cur < 36.0 else 0.42
    # Big cinematic bass booms at major story transitions
    booms = [
        (0.15, 0.48, 54.0),   # Hook open
        (5.00, 0.50, 50.0),   # Slardar reveal
        (13.0, 0.42, 48.0),   # Sunken Cities
        (31.0, 0.65, 58.0),   # Launch into The Hunt
        (42.0, 0.40, 52.0),   # Rise to surface
        (51.0, 0.52, 46.0),   # Return to abyss
        (55.6, 0.68, 44.0),   # "Slardar is watching."
    ]
    for tb, amp, f0 in beats:
        i0 = int(tb * SR)
        i1 = min(N, int((tb + 0.45) * SR))
        ph = 0.0
        for i in range(i0, i1):
            dt = (i - i0) / SR
            f = f0 * math.exp(-3.0 * dt) + 26.0
            ph += 2 * math.pi * f / SR
            e = min(1.0, dt / 0.008) * math.exp(-7.5 * dt)
            s = amp * e * math.sin(ph)
            L[i] += s
            R[i] += s

    for tb, amp, f0 in booms:
        i0 = int(tb * SR)
        i1 = min(N, int((tb + 1.8) * SR))
        ph = 0.0
        for i in range(i0, i1):
            dt = (i - i0) / SR
            f = f0 * math.exp(-2.2 * dt) + 28.0
            ph += 2 * math.pi * f / SR
            e = min(1.0, dt / 0.015) * math.exp(-2.4 * dt)
            s = amp * e * math.sin(ph)
            L[i] += s
            R[i] += s

    # 4. Underwater rush / bubble turbulence swell during Scene 5 chase (31.0s - 42.0s)
    lp_l = 0.0
    lp_r = 0.0
    for i in range(int(30.8 * SR), int(42.5 * SR)):
        t = i / SR
        dt = t - 30.8
        rush_env = math.sin(math.pi * min(1.0, dt / 11.7)) ** 0.7
        # Filtered noise whoosh modulated by tail strokes
        stroke = 0.55 + 0.45 * math.sin(2 * math.pi * 1.45 * dt)
        nl = random.uniform(-1.0, 1.0)
        nr = random.uniform(-1.0, 1.0)
        lp_l = lp_l * 0.94 + nl * 0.06
        lp_r = lp_r * 0.94 + nr * 0.06
        L[i] += 0.28 * rush_env * stroke * lp_l
        R[i] += 0.28 * rush_env * stroke * lp_r

    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        frames = bytearray()
        for i in range(N):
            lv = int(clamp(L[i]) * 32767)
            rv = int(clamp(R[i]) * 32767)
            frames.extend(struct.pack("<hh", lv, rv))
        wf.writeframes(frames)

write_sound_layers(".playwright-cli/slardar_sound_layers.wav")
print("Generated slardar_sound_layers.wav")

# Extract real water/rain bed from existing cabin rain MP4, pitch down 35% & lowpass for deep abyssal water current
subprocess.run([
    "ffmpeg", "-y", "-ss", "2", "-t", "95",
    "-i", "public/assets/aistudio/cozy_cabin_rain_2min_e118cb18.mp4",
    "-vn",
    "-af", "asetrate=48000*0.65,aresample=48000,lowpass=f=420,highpass=f=32,atrim=0:60,afade=t=in:st=0:d=1.5,afade=t=out:st=58.2:d=1.8,volume=1.35",
    "-ar", "48000", "-ac", "2",
    ".playwright-cli/slardar_ocean_bed.wav"
], check=True)

# Mix ocean bed + cinematic layers with cavernous underwater reverb & strict -12.5 dB ceiling
subprocess.run([
    "ffmpeg", "-y",
    "-i", ".playwright-cli/slardar_ocean_bed.wav",
    "-i", ".playwright-cli/slardar_sound_layers.wav",
    "-filter_complex",
    "[0:a]volume=0.55[ocean];"
    "[1:a]aecho=0.8:0.75:90|190:0.35|0.22,volume=0.72[layers];"
    "[ocean][layers]amix=inputs=2:duration=first:normalize=0,"
    "acompressor=threshold=-20dB:ratio=2.5:attack=12:release=220,"
    "alimiter=limit=-12.5dB:attack=5:release=140:level=disabled,"
    "afade=t=out:st=58.5:d=1.5[aout]",
    "-map", "[aout]", "-ar", "48000", "-ac", "2",
    ".playwright-cli/slardar_audio.wav"
], check=True)
print("Mastered slardar_audio.wav")

# Subtitles & Title Cards (.ass) — Shorts safe area (center-lower safe zone, MarginV=420+)
ass_content = r"""[Script Info]
Title: Slardar - Guardian of the Deep
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 1
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TitleTop,DejaVu Serif,44,&H00A8D4EB,&H00A8D4EB,&HCC040B10,&HAA02070A,1,0,0,0,100,100,2.5,0,1,3,2,8,60,60,180,1
Style: SubMain,DejaVu Serif,48,&H00EEF4F7,&H00EEF4F7,&HBB030A10,&H9902070A,1,0,0,0,100,100,0.6,0,3,18,0,2,85,85,430,1
Style: SubHunt,DejaVu Serif,54,&H009BE0FF,&H009BE0FF,&HCC030A10,&HAA02070A,1,0,0,0,100,100,1.2,0,3,20,0,2,85,85,445,1
Style: RevealTitle,DejaVu Serif,60,&H00A8D4EB,&H00A8D4EB,&HCC030A10,&H00000000,1,0,0,0,100,100,2.2,0,1,4,3,2,60,60,515,1
Style: RevealSub,DejaVu Sans,30,&H00D4E4EC,&H00D4E4EC,&HCC030A10,&H00000000,1,0,0,0,100,100,3.2,0,1,2,2,2,60,60,445,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 2,0:00:00.25,0:00:04.80,TitleTop,,0,0,0,,{\fad(250,350)}THE GUARDIAN OF THE DEEP
Dialogue: 1,0:00:00.35,0:00:04.85,SubMain,,0,0,0,,{\fad(200,250)}Deep beneath the ocean lies a world\Nmost surface-dwellers will never see.
Dialogue: 1,0:00:05.15,0:00:09.00,SubMain,,0,0,0,,{\fad(200,200)}And guarding it is {\c&H0080D2FF&}SLARDAR{\c} —
Dialogue: 1,0:00:09.10,0:00:12.85,SubMain,,0,0,0,,{\fad(200,250)}one of the mysterious {\c&H0080D2FF&}DEEP ONES{\c}.
Dialogue: 1,0:00:13.15,0:00:17.40,SubMain,,0,0,0,,{\fad(200,200)}His people protect vast {\c&H0080D2FF&}SUNKEN CITIES{\c}
Dialogue: 1,0:00:17.50,0:00:21.85,SubMain,,0,0,0,,{\fad(200,250)}and ancient {\c&H0080D2FF&}TREASURES{\c}\Nburied beneath the deepest seas.
Dialogue: 1,0:00:22.15,0:00:25.20,SubMain,,0,0,0,,{\fad(200,200)}But the depths are not safe.
Dialogue: 1,0:00:25.25,0:00:30.85,SubMain,,0,0,0,,{\fad(200,250)}Greedy sorcerers from the surface\Nsend thieves into the darkness\Nto steal what was never theirs.
Dialogue: 1,0:00:31.15,0:00:35.80,SubMain,,0,0,0,,{\fad(150,150)}And when something escapes\Nthe Sunken Treasury…
Dialogue: 1,0:00:35.95,0:00:41.80,SubHunt,,0,0,0,,{\fad(120,250)}{\c&H0080D2FF&}SLARDAR{\c} BECOMES THE HUNTER.
Dialogue: 1,0:00:42.15,0:00:46.30,SubMain,,0,0,0,,{\fad(250,200)}Sometimes, he rises into the world above —
Dialogue: 1,0:00:46.45,0:00:50.85,SubMain,,0,0,0,,{\fad(200,250)}even though the light itself\Nis painful to him.
Dialogue: 1,0:00:51.00,0:00:54.30,SubMain,,0,0,0,,{\fad(220,250)}Because beneath the waves, the treasures\Nare not the only secrets being protected.
Dialogue: 1,0:00:54.65,0:00:56.85,SubHunt,,0,0,0,,{\fad(160,250)}{\c&H0080D2FF&}SLARDAR{\c} IS WATCHING.
Dialogue: 2,0:00:57.05,0:00:59.65,RevealTitle,,0,0,0,,{\fad(300,500)}SLARDAR
Dialogue: 2,0:00:57.20,0:00:59.65,RevealSub,,0,0,0,,{\fad(300,500)}GUARDIAN OF THE DEEP  ·  DOTA 2 LORE
"""

with open(".playwright-cli/slardar.ass", "w") as f:
    f.write(ass_content)

# 14 dynamic camera shots across the 7 scenes (single image input each -> 2160x3840 1:1 SAR -> exact frame count)
# Total frames:
#   Scene 1 (0-5s):   66 + 84 = 150
#   Scene 2 (5-13s):  120 + 120 = 240
#   Scene 3 (13-22s): 135 + 135 = 270
#   Scene 4 (22-31s): 135 + 135 = 270
#   Scene 5 (31-42s): 120 + 105 + 105 = 330
#   Scene 6 (42-51s): 135 + 135 = 270
#   Scene 7 (51-60s): 270
#   Sum = 1800 frames = 60.00 seconds @ 30fps!

filter_script = """
[0:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s1_a][s1_b];
[1:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s2_a][s2_b];
[2:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s3_a][s3_b];
[3:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s4_a][s4_b];
[4:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=3[s5_a][s5_b][s5_c];
[5:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s6_a][s6_b];
[6:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1[s7_a];

[s1_a]zoompan=z='1.12+0.12*(on/66)':x='iw/2-(iw/zoom/2)':y='(ih-ih/zoom)*(0.25+0.30*(on/66))':d=66:s=1080x1920:fps=30,format=yuv420p[v0];
[s1_b]zoompan=z='1.55+0.35*(on/84)':x='iw*0.51-(iw/zoom/2)':y='ih*0.72-(ih/zoom/2)':d=84:s=1080x1920:fps=30,format=yuv420p[v1];

[s2_a]zoompan=z='1.28':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.82-0.55*(on/120))':d=120:s=1080x1920:fps=30,format=yuv420p[v2];
[s2_b]zoompan=z='1.52+0.20*(on/120)':x='iw*0.50-(iw/zoom/2)':y='ih*0.37-(ih/zoom/2)':d=120:s=1080x1920:fps=30,format=yuv420p[v3];

[s3_a]zoompan=z='1.22+0.08*(on/135)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.12+0.52*(on/135))':d=135:s=1080x1920:fps=30,format=yuv420p[v4];
[s3_b]zoompan=z='1.48+0.20*(on/135)':x='iw*0.48-(iw/zoom/2)':y='ih*0.79-(ih/zoom/2)':d=135:s=1080x1920:fps=30,format=yuv420p[v5];

[s4_a]zoompan=z='1.42+0.14*(on/135)':x='iw*0.50-(iw/zoom/2)':y='ih*0.70-(ih/zoom/2)':d=135:s=1080x1920:fps=30,format=yuv420p[v6];
[s4_b]zoompan=z='1.55+0.25*(on/135)':x='iw*0.50-(iw/zoom/2)':y='ih*0.38-(ih/zoom/2)':d=135:s=1080x1920:fps=30,format=yuv420p[v7];

[s5_a]zoompan=z='1.18+0.28*(on/120)':x='iw*0.48-(iw/zoom/2)+16*sin(on*1.5)*lt(on,22)':y='ih*0.44-(ih/zoom/2)+12*cos(on*1.8)*lt(on,22)':d=120:s=1080x1920:fps=30,format=yuv420p[v8];
[s5_b]zoompan=z='1.52':x='(iw-iw/zoom)*(0.35+0.55*(on/105))':y='(ih-ih/zoom)*(0.32+0.42*(on/105))':d=105:s=1080x1920:fps=30,format=yuv420p[v9];
[s5_c]zoompan=z='1.62+0.26*(on/105)':x='iw*0.46-(iw/zoom/2)+8*sin(on*1.9)*lt(on,16)':y='ih*0.36-(ih/zoom/2)':d=105:s=1080x1920:fps=30,format=yuv420p[v10];

[s6_a]zoompan=z='1.22':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.75-0.62*(on/135))':d=135:s=1080x1920:fps=30,format=yuv420p[v11];
[s6_b]zoompan=z='1.55+0.15*(on/135)':x='iw*0.50-(iw/zoom/2)':y='ih*0.37-(ih/zoom/2)':d=135:s=1080x1920:fps=30,format=yuv420p[v12];

[s7_a]zoompan=z='1.55-0.55*(on/270)':x='iw*0.54-(iw/zoom/2)-0.04*iw*(on/270)':y='ih*0.41-(ih/zoom/2)+0.09*ih*(on/270)':d=270:s=1080x1920:fps=30,format=yuv420p[v13];

[v0][v1][v2][v3][v4][v5][v6][v7][v8][v9][v10][v11][v12][v13]concat=n=14:v=1:a=0,eq=contrast=1.06:saturation=1.05,vignette=PI/4.6,subtitles=.playwright-cli/slardar.ass,fade=t=in:st=0:d=0.6,fade=t=out:st=58.5:d=1.5[vout]
""".strip()

with open(".playwright-cli/slardar_filter.txt", "w") as f:
    f.write(filter_script)
print("Prepared Slardar 14-shot 60s filter script")

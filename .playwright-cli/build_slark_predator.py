import math
import os
import random
import struct
import subprocess
import wave

SR = 48000
DUR = 52.0
N = int(SR * DUR)


def clamp(x, lo=-0.95, hi=0.95):
    return lo if x < lo else (hi if x > hi else x)


def write_sound_layers(path):
    random.seed(208)
    L = [0.0] * N
    R = [0.0] * N

    # 1. Dark Reef abyssal sub-drone aligned to exact 52s cut beats:
    #    0-5s Hook, 5-12s Dark Reef, 12-19s Prisoner, 19-26.5s Escape surge,
    #    26.5-34.5s Betrayal hollow drop, 34.5-43s Open ocean swell,
    #    43-49s Predator lock, 49.05s Cut-to-black sting & tail decay
    for i in range(N):
        t = i / SR
        fade_in = min(1.0, t / 1.1)

        if t < 5.0:
            amp = 0.22 + 0.08 * (t / 5.0)
        elif t < 12.0:
            amp = 0.28
        elif t < 19.0:
            amp = 0.26 + 0.07 * ((t - 12.0) / 7.0)
        elif t < 26.5:
            amp = 0.37 + 0.06 * math.sin((t - 19.0) * 1.6)
        elif t < 34.5:
            amp = 0.06 + 0.05 * ((t - 26.5) / 8.0)
        elif t < 43.0:
            u = (t - 34.5) / 8.5
            amp = 0.16 + 0.17 * math.sin(math.pi * min(1.0, u * 0.86))
        elif t < 48.85:
            amp = 0.26
        elif t < 49.05:
            amp = 0.02
        else:
            amp = max(0.0, 0.16 * math.exp(-1.35 * (t - 49.05)))

        amp *= fade_in

        f1, f2, f3 = 34.65, 51.91, 69.30
        sub = (
            0.56 * math.sin(2 * math.pi * f1 * t)
            + 0.30 * math.sin(2 * math.pi * f2 * t + 0.3)
            + 0.14 * math.sin(2 * math.pi * f3 * t + 0.8)
        )

        # Open ocean harmonic chord in Scene 6 (34.5-43.0s)
        if 34.3 < t < 43.3:
            u = (t - 34.3) / 9.0
            env_pad = math.sin(math.pi * max(0.0, min(1.0, u))) ** 1.1
            pad = (
                0.15 * math.sin(2 * math.pi * 138.59 * t)
                + 0.11 * math.sin(2 * math.pi * 164.81 * t + 0.4)
                + 0.12 * math.sin(2 * math.pi * 207.65 * t + 0.9)
                + 0.07 * math.sin(2 * math.pi * 246.94 * t + 1.2)
            ) * env_pad
        else:
            pad = 0.0

        val = amp * sub + pad
        pan = 0.09 * math.sin(0.35 * t)
        L[i] += val * (1.0 - pan)
        R[i] += val * (1.0 + pan)

    # 2. Underwater metallic prison clangs & gate slam at 26.5s
    metal_hits = [
        (1.4, 1.4, 195.0, 0.12, -0.35),
        (4.7, 1.5, 172.0, 0.16, 0.30),
        (7.2, 1.2, 238.0, 0.10, -0.40),
        (10.2, 1.3, 184.0, 0.11, 0.25),
        (14.5, 1.1, 215.0, 0.09, -0.20),
        (19.02, 1.7, 148.0, 0.24, 0.00),  # Escape gates shatter
        (21.4, 0.9, 260.0, 0.14, 0.35),
        (24.0, 1.0, 224.0, 0.13, -0.30),
        (26.48, 2.2, 126.0, 0.34, 0.00),  # Heavy bulkhead gate SLAM (Betrayal)
    ]
    for t0, dur, f0, peak, pan in metal_hits:
        i0 = int(t0 * SR)
        i1 = min(N, int((t0 + dur) * SR))
        for i in range(i0, i1):
            dt = (i - i0) / SR
            env = min(1.0, dt / 0.006) * math.exp(-3.2 * dt / max(dur, 0.3))
            tone = (
                0.50 * math.sin(2 * math.pi * f0 * dt)
                + 0.32 * math.sin(2 * math.pi * (f0 * 1.41) * dt)
                + 0.18 * math.sin(2 * math.pi * (f0 * 2.13) * dt)
            ) * env * peak
            L[i] += tone * (1.0 - pan)
            R[i] += tone * (1.0 + pan)

    # 3. Eerie Dark Reef distant leviathan calls
    deep_calls = [
        (6.0, 3.6, 154.0, 108.0, 0.11, 0.30),
        (15.2, 3.2, 138.0, 98.0, 0.10, -0.28),
        (30.4, 3.4, 126.0, 86.0, 0.09, 0.22),
        (38.0, 4.2, 185.0, 142.0, 0.11, -0.18),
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

    # 4. Tension heartbeats & escape percussion (19.1s - 26.2s)
    beats = []
    for tb in [0.8, 2.1, 3.4, 12.3, 13.8, 15.3, 16.8, 18.1]:
        beats.append((tb, 0.22, 48.0))
        beats.append((tb + 0.27, 0.14, 42.0))

    t_cur = 19.1
    while t_cur < 26.2:
        step = 0.52 if t_cur < 22.8 else 0.38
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

    # 5. Sub-bass impact hits on script beats
    booms = [
        (0.12, 0.42, 50.0),
        (3.10, 0.48, 54.0),
        (19.00, 0.64, 60.0),
        (26.46, 0.60, 46.0),
        (34.50, 0.44, 52.0),
        (46.15, 0.66, 48.0),
        (49.05, 0.74, 64.0),
    ]
    for tb, amp, f0 in booms:
        i0 = int(tb * SR)
        i1 = min(N, int((tb + 1.5) * SR))
        ph = 0.0
        for i in range(i0, i1):
            dt = (i - i0) / SR
            f = f0 * math.exp(-2.6 * dt) + 27.0
            ph += 2 * math.pi * f / SR
            e = min(1.0, dt / 0.010) * math.exp(-2.7 * dt)
            s = amp * e * math.sin(ph)
            L[i] += s
            R[i] += s

    # 6. Escape turbulence water rush (19.0s - 26.5s)
    lp_l = 0.0
    lp_r = 0.0
    for i in range(int(19.0 * SR), int(26.5 * SR)):
        t = i / SR
        dt = t - 19.0
        rush = math.sin(math.pi * min(1.0, dt / 7.5)) ** 0.65
        surge = 0.55 + 0.45 * math.sin(2 * math.pi * 1.8 * dt)
        lp_l = lp_l * 0.93 + random.uniform(-1.0, 1.0) * 0.07
        lp_r = lp_r * 0.93 + random.uniform(-1.0, 1.0) * 0.07
        L[i] += 0.30 * rush * surge * lp_l
        R[i] += 0.30 * rush * surge * lp_r

    # 7. Predator sting at 49.05s ("SLARK")
    st_l = 0.0
    st_r = 0.0
    i0 = int(49.05 * SR)
    i1 = min(N, int(50.6 * SR))
    for i in range(i0, i1):
        dt = (i - i0) / SR
        env = min(1.0, dt / 0.008) * math.exp(-3.6 * dt)
        st_l = st_l * 0.85 + random.uniform(-1.0, 1.0) * 0.15
        st_r = st_r * 0.85 + random.uniform(-1.0, 1.0) * 0.15
        chirp = math.sin(2 * math.pi * (440.0 * math.exp(-4.5 * dt) + 88.0) * dt)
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


write_sound_layers(".playwright-cli/slark_pred_layers.wav")
print("Generated slark_pred_layers.wav")

subprocess.run([
    "ffmpeg", "-y", "-ss", "3", "-t", "88",
    "-i", "public/assets/aistudio/cozy_cabin_rain_2min_e118cb18.mp4",
    "-vn",
    "-af", "asetrate=48000*0.60,aresample=48000,lowpass=f=440,highpass=f=32,atrim=0:52,afade=t=in:st=0:d=1.0,afade=t=out:st=50.4:d=1.6,volume=1.25",
    "-ar", "48000", "-ac", "2",
    ".playwright-cli/slark_pred_ocean.wav"
], check=True)

subprocess.run([
    "ffmpeg", "-y",
    "-i", ".playwright-cli/slark_pred_ocean.wav",
    "-i", ".playwright-cli/slark_pred_layers.wav",
    "-filter_complex",
    "[0:a]volume=0.52[ocean];"
    "[1:a]aecho=0.8:0.75:85|180:0.32|0.20,volume=0.75[layers];"
    "[ocean][layers]amix=inputs=2:duration=first:normalize=0,"
    "acompressor=threshold=-20dB:ratio=2.5:attack=10:release=200,"
    "alimiter=limit=-12.5dB:attack=5:release=140:level=disabled,"
    "afade=t=out:st=50.6:d=1.4[aout]",
    "-map", "[aout]", "-ar", "48000", "-ac", "2",
    ".playwright-cli/slark_pred_audio.wav"
], check=True)
print("Mastered slark_pred_audio.wav")

# Exact user-provided 8-line script subtitles
ass_content = r"""[Script Info]
Title: Slark - The Only Prisoner Who Escaped Dark Reef (Predator Cut)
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
Style: RevealTitle,DejaVu Serif,80,&H00A8D4EB,&H00A8D4EB,&HCC030A10,&H00000000,1,0,0,0,100,100,4.5,0,1,4,3,5,60,60,0,1
Style: RevealSub,DejaVu Sans,30,&H00D4E4EC,&H00D4E4EC,&HCC030A10,&H00000000,1,0,0,0,100,100,3.2,0,1,2,2,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 2,0:00:00.20,0:00:04.70,TitleTop,,0,0,0,,{\fad(200,280)}THE ONLY ONE WHO ESCAPED
Dialogue: 1,0:00:00.30,0:00:03.05,SubMain,,0,0,0,,{\fad(160,160)}{\c&H0080D2FF&}DARK REEF{\c} was a prison\Nno one was supposed to escape.
Dialogue: 1,0:00:03.15,0:00:04.75,SubHunt,,0,0,0,,{\fad(120,180)}But one {\c&H0080D2FF&}PRISONER{\c} did.
Dialogue: 1,0:00:05.05,0:00:08.35,SubMain,,0,0,0,,{\fad(180,160)}Far beneath the sea,\Nthe {\c&H0080D2FF&}DARK REEF{\c} held
Dialogue: 1,0:00:08.45,0:00:11.75,SubMain,,0,0,0,,{\fad(160,200)}some of the most dangerous\Ncreatures alive.
Dialogue: 1,0:00:12.05,0:00:14.95,SubMain,,0,0,0,,{\fad(180,160)}Among them was {\c&H0080D2FF&}SLARK{\c} —
Dialogue: 1,0:00:15.05,0:00:18.75,SubMain,,0,0,0,,{\fad(160,200)}a {\c&H0080D2FF&}PRISONER{\c} who learned to survive\Nby watching, waiting… and thinking.
Dialogue: 1,0:00:19.05,0:00:22.15,SubHunt,,0,0,0,,{\fad(120,160)}Then came the {\c&H0080D2FF&}ESCAPE{\c}…
Dialogue: 1,0:00:22.30,0:00:26.25,SubMain,,0,0,0,,{\fad(140,200)}{\c&H0080D2FF&}PRISONERS{\c} made their move.
Dialogue: 1,0:00:26.60,0:00:30.25,SubMain,,0,0,0,,{\fad(180,180)}But the {\c&H0080D2FF&}ESCAPE{\c} did not go as planned…
Dialogue: 1,0:00:30.40,0:00:34.15,SubMain,,0,0,0,,{\fad(180,220)}The others were left behind.
Dialogue: 1,0:00:34.60,0:00:38.00,SubMain,,0,0,0,,{\fad(200,160)}{\c&H0080D2FF&}SLARK{\c} escaped {\c&H0080D2FF&}DARK REEF{\c}…
Dialogue: 1,0:00:38.15,0:00:42.65,SubMain,,0,0,0,,{\fad(160,220)}and became a {\c&H0080D2FF&}FUGITIVE{\c} in a world\Nthat had forgotten him.
Dialogue: 1,0:00:43.10,0:00:46.00,SubMain,,0,0,0,,{\fad(180,180)}They thought they had lost a {\c&H0080D2FF&}PRISONER{\c}.
Dialogue: 1,0:00:46.20,0:00:48.95,SubHunt,,0,0,0,,{\fad(120,160)}But they had released a {\c&H0080D2FF&}PREDATOR{\c}.
Dialogue: 2,0:00:49.15,0:00:51.75,RevealTitle,,0,0,0,,{\pos(540,910)\fad(140,520)}SLARK
Dialogue: 2,0:00:49.25,0:00:51.75,RevealSub,,0,0,0,,{\pos(540,995)\fad(160,520)}THE PREDATOR OF DARK REEF
"""

with open(".playwright-cli/slark_predator.ass", "w") as f:
    f.write(ass_content)

# 15 dynamic camera shots = exact 1560 frames (52.00s @ 30fps)
# 0: slark_hook_dark_reef_1796187963110.jpg   -> 72 + 78 = 150 frames (0-5s)
# 1: slark_prison_corridor_1796187958829.jpg  -> 105 + 105 + 105 + 105 = 420 frames (5-19s)
# 2: slark_escape_chaos_1796187958510.jpg     -> 105 + 120 = 225 frames (19-26.5s)
# 3: slark_betrayal_gate_1796187959316.jpg    -> 120 + 120 = 240 frames (26.5-34.5s)
# 4: slark_open_ocean_1796187960680.jpg       -> 127 + 128 = 255 frames (34.5-43s)
# 5: slark_final_predator_1796187961822.jpg   -> 96 + 84 + 90 = 270 frames (43-52s)
# Total = 150 + 420 + 225 + 240 + 255 + 270 = 1560 frames (52.00s)
filter_script = """
[0:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s1_a][s1_b];
[1:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=4[s2_a][s2_b][s3_a][s3_b];
[2:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s4_a][s4_b];
[3:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s5_a][s5_b];
[4:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s6_a][s6_b];
[5:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=3[s7_a][s7_b][s7_c];

[s1_a]zoompan=z='1.18+0.16*(on/72)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.12+0.42*(on/72))':d=72:s=1080x1920:fps=30,format=yuv420p[v0];
[s1_b]zoompan=z='1.42+0.58*(on/78)':x='iw*0.50-(iw/zoom/2)':y='ih*0.77-(ih/zoom/2)':d=78:s=1080x1920:fps=30,format=yuv420p[v1];

[s2_a]zoompan=z='1.34':x='(iw-iw/zoom)*(0.25+0.42*(on/105))':y='(ih-ih/zoom)*(0.06+0.26*(on/105))':d=105:s=1080x1920:fps=30,format=yuv420p[v2];
[s2_b]zoompan=z='1.22+0.16*(on/105)':x='iw*0.48-(iw/zoom/2)':y='(ih-ih/zoom)*(0.30+0.22*(on/105))':d=105:s=1080x1920:fps=30,format=yuv420p[v3];

[s3_a]zoompan=z='1.85+0.34*(on/105)':x='iw*0.33-(iw/zoom/2)':y='ih*0.44-(ih/zoom/2)':d=105:s=1080x1920:fps=30,format=yuv420p[v4];
[s3_b]zoompan=z='1.74':x='(iw-iw/zoom)*(0.22+0.55*(on/105))':y='ih*0.64-(ih/zoom/2)':d=105:s=1080x1920:fps=30,format=yuv420p[v5];

[s4_a]zoompan=z='1.46-0.26*(on/105)':x='iw*0.52-(iw/zoom/2)+15*sin(on*1.6)*lt(on,18)':y='ih*0.38-(ih/zoom/2)+10*cos(on*1.9)*lt(on,18)':d=105:s=1080x1920:fps=30,format=yuv420p[v6];
[s4_b]zoompan=z='1.44+0.32*(on/120)':x='(iw-iw/zoom)*(0.36+0.36*(on/120))':y='(ih-ih/zoom)*(0.30+0.24*(on/120))':d=120:s=1080x1920:fps=30,format=yuv420p[v7];

[s5_a]zoompan=z='1.52-0.30*(on/120)':x='(iw-iw/zoom)*(0.44+0.06*(on/120))':y='(ih-ih/zoom)*(0.42+0.10*(on/120))':d=120:s=1080x1920:fps=30,format=yuv420p[v8];
[s5_b]zoompan=z='1.34+0.38*(on/120)':x='iw*0.62-(iw/zoom/2)':y='ih*0.50-(ih/zoom/2)':d=120:s=1080x1920:fps=30,format=yuv420p[v9];

[s6_a]zoompan=z='1.28':x='iw*0.52-(iw/zoom/2)':y='(ih-ih/zoom)*(0.74-0.40*(on/127))':d=127:s=1080x1920:fps=30,format=yuv420p[v10];
[s6_b]zoompan=z='1.36-0.32*(on/128)':x='iw*0.55-(iw/zoom/2)-0.05*iw*(on/128)':y='ih*0.44-(ih/zoom/2)':d=128:s=1080x1920:fps=30,format=yuv420p[v11];

[s7_a]zoompan=z='1.18+0.34*(on/96)':x='iw*0.48-(iw/zoom/2)':y='ih*0.45-(ih/zoom/2)':d=96:s=1080x1920:fps=30,format=yuv420p[v12];
[s7_b]zoompan=z='1.52+0.18*(on/84)':x='iw*0.48-(iw/zoom/2)':y='ih*0.44-(ih/zoom/2)':d=84:s=1080x1920:fps=30,format=yuv420p[v13];
[s7_c]zoompan=z='1.70':x='iw*0.48-(iw/zoom/2)':y='ih*0.44-(ih/zoom/2)':d=90:s=1080x1920:fps=30,format=yuv420p[v14];

[v0][v1][v2][v3][v4][v5][v6][v7][v8][v9][v10][v11][v12][v13][v14]concat=n=15:v=1:a=0,eq=contrast=1.07:saturation=1.05,vignette=PI/4.5,fade=t=in:st=0:d=0.5,fade=t=out:st=48.92:d=0.16,subtitles=.playwright-cli/slark_predator.ass[vout]
""".strip()

with open(".playwright-cli/slark_predator_filter.txt", "w") as f:
    f.write(filter_script)

os.makedirs("public/assets", exist_ok=True)
out_mp4 = "public/assets/calm-companion-slark-predator-cut.mp4"
subprocess.run([
    "ffmpeg", "-y",
    "-i", "src/assets/images/slark_hook_dark_reef_1796187963110.jpg",
    "-i", "src/assets/images/slark_prison_corridor_1796187958829.jpg",
    "-i", "src/assets/images/slark_escape_chaos_1796187958510.jpg",
    "-i", "src/assets/images/slark_betrayal_gate_1796187959316.jpg",
    "-i", "src/assets/images/slark_open_ocean_1796187960680.jpg",
    "-i", "src/assets/images/slark_final_predator_1796187961822.jpg",
    "-i", ".playwright-cli/slark_pred_audio.wav",
    "-filter_complex_script", ".playwright-cli/slark_predator_filter.txt",
    "-map", "[vout]", "-map", "6:a",
    "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-ar", "48000", "-b:a", "128k",
    "-movflags", "+faststart", "-shortest",
    out_mp4,
], check=True)

# Export high-contrast poster thumbnail from Slark Escape / Predator scene
subprocess.run([
    "ffmpeg", "-y",
    "-i", "src/assets/images/slark_escape_chaos_1796187958510.jpg",
    "-vf", "scale=540:960",
    "-q:v", "3",
    "public/assets/calm-companion-slark-predator-poster.jpg"
], check=True)

print("Built", out_mp4, "bytes:", os.path.getsize(out_mp4))

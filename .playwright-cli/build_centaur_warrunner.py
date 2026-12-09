import math
import os
import random
import struct
import subprocess
import wave

SR = 48000
DUR = 66.8
N = int(SR * DUR)


def clamp(x, lo=-0.95, hi=0.95):
    return lo if x < lo else (hi if x > hi else x)


def write_sound_layers(path):
    random.seed(417)
    L = [0.0] * N
    R = [0.0] * N

    # 1. Deep Druud desert war-drone across 7 scenes (D1=36.71Hz, A1=55.0Hz, D2=73.42Hz)
    # 0.0-6.4 Hook (empty) | 6.4-13.8 Clans | 13.8-22.6 Omexe | 22.6-30.9 Bradwarden
    # 30.9-42.2 Champion | 42.2-51.4 Empty Victory | 51.4-66.8 The Warrunner
    for i in range(N):
        t = i / SR
        fade_in = min(1.0, t / 0.9)

        if t < 6.4:
            amp = 0.22 + 0.05 * (t / 6.4)
        elif t < 13.8:
            amp = 0.28
        elif t < 22.6:
            amp = 0.34 + 0.06 * math.sin(math.pi * (t - 13.8) / 8.8)
        elif t < 30.9:
            amp = 0.32 + 0.06 * ((t - 22.6) / 8.3)
        elif t < 42.2:
            amp = 0.38 + 0.08 * math.sin(math.pi * (t - 30.9) / 11.3)
        elif t < 51.4:
            amp = 0.14 + 0.03 * math.sin(math.pi * (t - 42.2) / 9.2)  # Hollow quiet silence
        elif t < 64.9:
            amp = 0.28 + 0.10 * ((t - 51.4) / 13.5)
        else:
            amp = max(0.0, 0.34 * math.exp(-2.3 * (t - 64.9)))

        amp *= fade_in

        f1, f2, f3 = 36.71, 55.00, 73.42
        sub = (
            0.56 * math.sin(2 * math.pi * f1 * t)
            + 0.30 * math.sin(2 * math.pi * f2 * t + 0.4)
            + 0.14 * math.sin(2 * math.pi * f3 * t + 0.9)
        )

        # Scene 03 (13.8-22.6s) & Scene 05 (30.9-42.2s): Bronze Omexe horn fifth harmonic
        if (13.8 < t < 22.6) or (30.9 < t < 42.2):
            brass = (
                0.14 * math.sin(2 * math.pi * 146.83 * t)
                + 0.10 * math.sin(2 * math.pi * 220.00 * t + 0.3)
                + 0.07 * math.sin(2 * math.pi * 293.66 * t + 0.7)
            ) * 0.75
        else:
            brass = 0.0

        # Scene 06 (42.2-51.4s): Sparse mournful hollow minor interval
        if 42.2 < t < 51.4:
            u = (t - 42.2) / 9.2
            env6 = math.sin(math.pi * u) ** 0.9
            hollow = (
                0.08 * math.sin(2 * math.pi * 146.83 * t)
                + 0.06 * math.sin(2 * math.pi * 174.61 * t + 0.5)
            ) * env6
        else:
            hollow = 0.0

        # Scene 07 (51.4-65.5s): Rising heroic fifth over sunset horizon
        if 51.4 < t < 65.8:
            u = min(1.0, (t - 51.4) / 14.0)
            heroic_env = math.sin(math.pi * u * 0.92)
            heroic = (
                0.13 * math.sin(2 * math.pi * 146.83 * t)
                + 0.09 * math.sin(2 * math.pi * 220.00 * t + 0.4)
                + 0.05 * math.sin(2 * math.pi * 110.00 * t + 0.2)
            ) * heroic_env
        else:
            heroic = 0.0

        val = amp * sub + brass + hollow + heroic
        pan = 0.08 * math.sin(0.25 * t)
        L[i] += val * (1.0 - pan)
        R[i] += val * (1.0 + pan)

    # 2. Heavy cinematic war-drum / sub-bass hits at scene entries + rhythmic Sparring pulse in Sc02 & Sc04
    booms = [
        (0.10, 0.38, 46.0),   # Hook open
        (6.42, 0.42, 52.0),   # Clans
        (13.82, 0.52, 56.0),  # Omexe reveal
        (22.62, 0.54, 54.0),  # Bradwarden enters
        (30.92, 0.58, 58.0),  # Champion belt
        (42.22, 0.34, 42.0),  # Empty victory drop
        (51.42, 0.48, 50.0),  # Leaves Omexe
        (63.30, 0.60, 48.0),  # "...the Centaur Warrunner."
    ]
    # Add rhythmic centaur war-drums during Clans (7.2-13.2s) and Arena Walk (23.2-30.2s)
    for t_drum in [7.4, 8.6, 9.8, 11.0, 12.2, 23.4, 24.7, 26.0, 27.3, 28.6, 29.9, 53.0, 54.6, 56.2, 57.8, 59.4, 61.0]:
        booms.append((t_drum, 0.28, 60.0))

    for tb, amp, f0 in booms:
        i0 = int(tb * SR)
        i1 = min(N, int((tb + 1.45) * SR))
        ph = 0.0
        for i in range(i0, i1):
            dt = (i - i0) / SR
            f = f0 * math.exp(-3.0 * dt) + 27.0
            ph += 2 * math.pi * f / SR
            e = min(1.0, dt / 0.012) * math.exp(-3.1 * dt)
            s = amp * e * math.sin(ph)
            L[i] += s
            R[i] += s

    # 3. Warm distant bronze horn swells in Omexe (15.0s) & Champion Belt (34.8s)
    horns = [
        (14.8, 3.6, 110.0, 146.83, 0.11, -0.22),
        (34.6, 4.2, 110.0, 146.83, 0.12, 0.20),
        (58.0, 4.4, 146.83, 164.81, 0.10, 0.0),
    ]
    for t0, dur, fa, fb, peak, pan in horns:
        i0 = int(t0 * SR)
        i1 = min(N, int((t0 + dur) * SR))
        ph = 0.0
        for i in range(i0, i1):
            u = (i - i0) / max(1, i1 - i0)
            freq = fa + (fb - fa) * (min(1.0, u * 1.8) ** 0.7)
            ph += 2 * math.pi * freq / SR
            e = math.sin(math.pi * u) ** 1.3
            s = (0.72 * math.sin(ph) + 0.22 * math.sin(ph * 2.0) + 0.06 * math.sin(ph * 3.0)) * e * peak
            L[i] += s * (1.0 - pan)
            R[i] += s * (1.0 + pan)

    # 4. Subtle desert grit / dust wind turbulence in Hook & Sunset departure
    lp_l = 0.0
    lp_r = 0.0
    for win_start, win_end, peak in [(0.5, 5.8, 0.12), (43.0, 50.8, 0.14), (52.0, 64.5, 0.16)]:
        for i in range(int(win_start * SR), int(win_end * SR)):
            t = i / SR
            u = (t - win_start) / (win_end - win_start)
            env = math.sin(math.pi * u) ** 0.85
            lp_l = lp_l * 0.94 + random.uniform(-1.0, 1.0) * 0.06
            lp_r = lp_r * 0.94 + random.uniform(-1.0, 1.0) * 0.06
            L[i] += peak * env * lp_l
            R[i] += peak * env * lp_r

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


write_sound_layers(".playwright-cli/cw_sound_layers.wav")
print("Generated cw_sound_layers.wav")

# Extract dry desert canyon wind bed from existing rain ambience (bandpassed sandy wind)
subprocess.run([
    "ffmpeg", "-y", "-ss", "2", "-t", "105",
    "-i", "public/assets/aistudio/cozy_cabin_rain_2min_e118cb18.mp4",
    "-vn",
    "-af", f"asetrate=48000*0.56,aresample=48000,lowpass=f=420,highpass=f=35,atrim=0:{DUR},afade=t=in:st=0:d=1.0,afade=t=out:st={DUR-1.6}:d=1.6,volume=0.82",
    "-ar", "48000", "-ac", "2",
    ".playwright-cli/cw_wind_bed.wav"
], check=True)

# Master desert score bed (~ -30 dB underneath voiceover)
subprocess.run([
    "ffmpeg", "-y",
    "-i", ".playwright-cli/cw_wind_bed.wav",
    "-i", ".playwright-cli/cw_sound_layers.wav",
    "-filter_complex",
    "[0:a]volume=0.40[wind];"
    "[1:a]aecho=0.8:0.74:85|175:0.28|0.16,volume=0.68[score];"
    "[wind][score]amix=inputs=2:duration=first:normalize=0,"
    "acompressor=threshold=-22dB:ratio=2.4:attack=10:release=220,"
    "volume=-6dB,"
    f"afade=t=out:st={DUR-1.6}:d=1.6[bed]",
    "-map", "[bed]", "-ar", "48000", "-ac", "2",
    ".playwright-cli/cw_bed.wav"
], check=True)
print("Mastered cw_bed.wav")

# Mix user's 7 uploaded voiceover MP3 files at exact scene entry points over the Druud score bed
voices = [
    ("public/assets/aistudio/scene_1_36a3589a.mp3", 250),
    ("public/assets/aistudio/scene_2_3e713927.mp3", 6550),
    ("public/assets/aistudio/scene_3_7bbca982.mp3", 13950),
    ("public/assets/aistudio/scene_4_92490e44.mp3", 22750),
    ("public/assets/aistudio/scene_5_d1c34d0b.mp3", 31050),
    ("public/assets/aistudio/scene_6_0e380ecb.mp3", 42350),
    ("public/assets/aistudio/scene_7_f9114048.mp3", 51600),
]

voice_inputs = ["-i", ".playwright-cli/cw_bed.wav"]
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
    f"afade=t=out:st={DUR-1.5}:d=1.5[aout]"
)

subprocess.run([
    "ffmpeg", "-y",
    *voice_inputs,
    "-filter_complex", ";".join(filter_parts),
    "-map", "[aout]", "-ar", "48000", "-ac", "2",
    ".playwright-cli/cw_final_audio.wav"
], check=True)
print("Mastered cw_final_audio.wav with all 7 voices")

# Phrase-locked dark-fantasy Shorts subtitles matched to exact silencedetect windows of all 7 uploaded MP3s
ass_content = r"""[Script Info]
Title: Bradwarden - The Centaur Warrunner Lore Documentary
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 1
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: SubMain,DejaVu Serif,46,&H00F4EFEA,&H00F4EFEA,&HBB0A0705,&H99070504,1,0,0,0,100,100,0.6,0,3,18,0,2,80,80,430,1
Style: SubAccent,DejaVu Serif,52,&H0058B8FF,&H0058B8FF,&HCC0A0705,&HAA070504,1,0,0,0,100,100,1.2,0,3,20,0,2,80,80,445,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 1,0:00:00.25,0:00:03.70,SubMain,,0,0,0,,{\fad(150,150)}What happens when a warrior\Ndefeats every opponent…
Dialogue: 1,0:00:03.90,0:00:06.20,SubMain,,0,0,0,,{\fad(140,200)}and has nothing left to {\c&H0058B8FF&}CONQUER{\c}?
Dialogue: 1,0:00:06.55,0:00:08.55,SubMain,,0,0,0,,{\fad(140,140)}In the harsh lands of {\c&H0058B8FF&}DRUUD{\c},
Dialogue: 1,0:00:08.70,0:00:13.55,SubMain,,0,0,0,,{\fad(150,200)}the centaurs believed there was no greater art\Nthan the art of {\c&H0058B8FF&}COMBAT{\c}.
Dialogue: 1,0:00:13.95,0:00:15.70,SubMain,,0,0,0,,{\fad(130,130)}For thousands of years,
Dialogue: 1,0:00:15.80,0:00:18.00,SubMain,,0,0,0,,{\fad(130,150)}their clans gathered at {\c&H0058B8FF&}OMEXE{\c},
Dialogue: 1,0:00:18.25,0:00:22.40,SubMain,,0,0,0,,{\fad(150,220)}an ancient arena where only the {\c&H0058B8FF&}STRONGEST{\c}\Ncould earn glory.
Dialogue: 1,0:00:22.75,0:00:24.90,SubAccent,,0,0,0,,{\fad(140,160)}Among them stood {\c&H0058B8FF&}BRADWARDEN{\c}.
Dialogue: 1,0:00:25.15,0:00:27.85,SubMain,,0,0,0,,{\fad(140,140)}He entered the arena\Nagain and again,
Dialogue: 1,0:00:27.95,0:00:30.65,SubMain,,0,0,0,,{\fad(140,200)}defeating challenger\Nafter challenger.
Dialogue: 1,0:00:31.05,0:00:34.60,SubMain,,0,0,0,,{\fad(150,150)}Soon, no warrior remained\Nwho could match him.
Dialogue: 1,0:00:34.80,0:00:38.00,SubMain,,0,0,0,,{\fad(150,150)}The arena named him\Nits greatest {\c&H0058B8FF&}CHAMPION{\c},
Dialogue: 1,0:00:38.10,0:00:41.95,SubMain,,0,0,0,,{\fad(150,220)}and awarded him the legendary\N{\c&H0058B8FF&}GREAT BELT OF OMEXE{\c}.
Dialogue: 1,0:00:42.35,0:00:45.70,SubMain,,0,0,0,,{\fad(150,150)}But victory brought\Nan unexpected silence.
Dialogue: 1,0:00:45.90,0:00:47.90,SubMain,,0,0,0,,{\fad(140,140)}He had conquered the arena…
Dialogue: 1,0:00:48.05,0:00:51.10,SubMain,,0,0,0,,{\fad(150,220)}yet found no worthy challenge\Nleft within it.
Dialogue: 1,0:00:51.60,0:00:54.30,SubMain,,0,0,0,,{\fad(150,150)}So Bradwarden left {\c&H0058B8FF&}OMEXE{\c} behind.
Dialogue: 1,0:00:54.50,0:00:57.60,SubMain,,0,0,0,,{\fad(150,160)}His new goal was greater\Nthan becoming champion.
Dialogue: 1,0:00:57.80,0:00:61.90,SubMain,,0,0,0,,{\fad(150,180)}He would prove himself the greatest fighter\Nwho had ever lived.
Dialogue: 1,0:00:62.10,0:00:63.25,SubMain,,0,0,0,,{\fad(120,120)}He became…
Dialogue: 1,0:00:63.30,0:00:65.30,SubAccent,,0,0,0,,{\fad(140,260)}the {\c&H0058B8FF&}CENTAUR WARRUNNER{\c}.
"""

with open(".playwright-cli/centaur_warrunner.ass", "w") as f:
    f.write(ass_content)

# 14 controlled dark-fantasy cinema shots across Scenes 01-07
# Frame counts @ 30fps:
# Sc01 (0.0-6.4s): 96 + 96 = 192
# Sc02 (6.4-13.8s): 102 + 120 = 222
# Sc03 (13.8-22.6s): 126 + 138 = 264
# Sc04 (22.6-30.9s): 120 + 129 = 249
# Sc05 (30.9-42.2s): 162 + 177 = 339
# Sc06 (42.2-51.4s): 126 + 150 = 276
# Sc07 (51.4-66.8s): 195 + 237 + 30(black) = 462
# Total = 2004 frames = 66.80s
filter_script = """
[0:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=3[s1_a][s1_b][s6_b];
[1:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s2_a][s2_b];
[2:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s3_a][s3_b];
[3:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s4_a][s4_b];
[4:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=3[s5_a][s5_b][s6_a];
[5:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s7_a][s7_b];

[s1_a]zoompan=z='1.06+0.20*(on/96)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.25+0.25*(on/96))':d=96:s=1080x1920:fps=30,format=yuv420p[v0];
[s1_b]zoompan=z='1.45+0.55*(on/96)':x='iw*0.50-(iw/zoom/2)':y='ih*0.51-(ih/zoom/2)':d=96:s=1080x1920:fps=30,format=yuv420p[v1];

[s2_a]zoompan=z='1.22':x='(iw-iw/zoom)*(0.12+0.68*(on/102))':y='(ih-ih/zoom)*(0.18+0.34*(on/102))':d=102:s=1080x1920:fps=30,format=yuv420p[v2];
[s2_b]zoompan=z='1.18+0.26*(on/120)':x='iw*0.50-(iw/zoom/2)':y='ih*0.58-(ih/zoom/2)':d=120:s=1080x1920:fps=30,format=yuv420p[v3];

[s3_a]zoompan=z='1.12+0.18*(on/126)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.12+0.30*(on/126))':d=126:s=1080x1920:fps=30,format=yuv420p[v4];
[s3_b]zoompan=z='1.30+0.32*(on/138)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.45+0.12*(on/138))':d=138:s=1080x1920:fps=30,format=yuv420p[v5];

[s4_a]zoompan=z='2.10':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.96-0.46*(on/120))':d=120:s=1080x1920:fps=30,format=yuv420p[v6];
[s4_b]zoompan=z='2.10-0.75*(on/129)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.38-0.12*(on/129))':d=129:s=1080x1920:fps=30,format=yuv420p[v7];

[s5_a]zoompan=z='2.35-0.25*(on/162)':x='iw*0.48-(iw/zoom/2)':y='ih*0.55-(ih/zoom/2)':d=162:s=1080x1920:fps=30,format=yuv420p[v8];
[s5_b]zoompan=z='1.55-0.38*(on/177)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.48-0.18*(on/177))':d=177:s=1080x1920:fps=30,format=yuv420p[v9];

[s6_a]zoompan=z='1.65+0.25*(on/126)':x='iw*0.50-(iw/zoom/2)':y='ih*0.38-(ih/zoom/2)':d=126:s=1080x1920:fps=30,colorbalance=rs=-0.09:gs=-0.03:bs=0.10,eq=brightness=-0.06:contrast=1.08:saturation=0.52,format=yuv420p[v10];
[s6_b]zoompan=z='2.25-1.10*(on/150)':x='iw*0.50-(iw/zoom/2)':y='ih*0.51-(ih/zoom/2)':d=150:s=1080x1920:fps=30,colorbalance=rs=-0.10:gs=-0.04:bs=0.12,eq=brightness=-0.08:contrast=1.10:saturation=0.45,format=yuv420p[v11];

[s7_a]zoompan=z='2.20-0.20*(on/195)':x='iw*(0.62-0.06*(on/195))-(iw/zoom/2)':y='(ih-ih/zoom)*(0.86-0.24*(on/195))':d=195:s=1080x1920:fps=30,format=yuv420p[v12];
[s7_b]zoompan=z='1.68-0.64*(on/237)':x='iw*0.54-(iw/zoom/2)':y='(ih-ih/zoom)*(0.52-0.18*(on/237))':d=237:s=1080x1920:fps=30,fade=t=out:st=7.00:d=0.90,format=yuv420p[v13];
color=c=black:s=1080x1920:r=30:d=1.00,format=yuv420p[v14];

[v0][v1][v2][v3][v4][v5][v6][v7][v8][v9][v10][v11][v12][v13][v14]concat=n=15:v=1:a=0,eq=contrast=1.04:saturation=0.95,vignette=PI/4.8,fade=t=in:st=0:d=0.45,subtitles=.playwright-cli/centaur_warrunner.ass[vout]
""".strip()

with open(".playwright-cli/cw_filter.txt", "w") as f:
    f.write(filter_script)

os.makedirs("public/assets", exist_ok=True)
out_mp4 = "public/assets/calm-companion-centaur-warrunner-bradwarden.mp4"
subprocess.run([
    "ffmpeg", "-y",
    "-i", "src/assets/images/cw_scene_01_empty_hook_1796644780989.jpg",
    "-i", "src/assets/images/cw_scene_02_centaur_clans_1796644781229.jpg",
    "-i", "src/assets/images/cw_scene_03_omexe_arena_1796644779921.jpg",
    "-i", "src/assets/images/cw_scene_04_bradwarden_enter_1796644785231.jpg",
    "-i", "src/assets/images/cw_scene_05_champion_belt_1796644783370.jpg",
    "-i", "src/assets/images/cw_scene_07_warrunner_sunset_1796644784740.jpg",
    "-i", ".playwright-cli/cw_final_audio.wav",
    "-filter_complex_script", ".playwright-cli/cw_filter.txt",
    "-map", "[vout]", "-map", "6:a",
    "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-ar", "48000", "-b:a", "128k",
    "-movflags", "+faststart", "-shortest",
    out_mp4,
], check=True)

subprocess.run([
    "ffmpeg", "-y",
    "-i", "src/assets/images/cw_scene_05_champion_belt_1796644783370.jpg",
    "-vf", "scale=540:960",
    "-q:v", "3",
    "public/assets/calm-companion-centaur-poster.jpg"
], check=True)

print("Built", out_mp4, "bytes:", os.path.getsize(out_mp4))

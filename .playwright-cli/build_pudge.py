import math
import os
import random
import struct
import subprocess
import wave

SR = 48000
DUR = 66.5
N = int(SR * DUR)


def clamp(x, lo=-0.95, hi=0.95):
    return lo if x < lo else (hi if x > hi else x)


def write_sound_layers(path):
    random.seed(613)
    L = [0.0] * N
    R = [0.0] * N

    # 1. Cursed misty battlefield drone across 7 scenes (C#1=34.65Hz, G#1=51.91Hz, D2=73.42Hz)
    for i in range(N):
        t = i / SR
        fade_in = min(1.0, t / 1.0)

        if t < 7.2:
            amp = 0.22 + 0.05 * (t / 7.2)
        elif t < 17.2:
            amp = 0.27
        elif t < 25.7:
            amp = 0.30 + 0.08 * ((t - 17.2) / 8.5)
        elif t < 33.4:
            amp = 0.28 + 0.04 * math.sin((t - 25.7) * 1.1)
        elif t < 42.4:
            amp = 0.26 + 0.06 * ((t - 33.4) / 9.0)
        elif t < 52.5:
            amp = 0.30 + 0.10 * ((t - 42.4) / 10.1)  # Creeping tension during close-up
        elif t < 64.6:
            amp = 0.34 - 0.06 * ((t - 52.5) / 12.1)
        else:
            amp = max(0.0, 0.28 * math.exp(-2.4 * (t - 64.6)))

        amp *= fade_in

        f1, f2, f3 = 34.65, 51.91, 73.42
        sub = (
            0.58 * math.sin(2 * math.pi * f1 * t)
            + 0.28 * math.sin(2 * math.pi * f2 * t + 0.4)
            + 0.14 * math.sin(2 * math.pi * f3 * t + 0.9)
        )

        # Scene 02 & Scene 06 cold hollow minor dissonance shimmer
        if (7.2 < t < 17.2) or (42.4 < t < 52.5):
            shimmer = (
                0.08 * math.sin(2 * math.pi * 138.59 * t)
                + 0.07 * math.sin(2 * math.pi * 146.83 * t + 0.5)
                + 0.05 * math.sin(2 * math.pi * 207.65 * t + 1.0)
            ) * 0.65
        else:
            shimmer = 0.0

        val = amp * sub + shimmer
        pan = 0.07 * math.sin(0.24 * t)
        L[i] += val * (1.0 - pan)
        R[i] += val * (1.0 + pan)

    # 2. Heavy nocturnal iron/sub-bass impacts at key scene reveals & title hits
    booms = [
        (0.12, 0.36, 44.0),   # Hook night battlefield
        (7.22, 0.38, 46.0),   # Cursed land
        (17.22, 0.48, 50.0),  # Butcher mist reveal
        (23.20, 0.54, 48.0),  # "Pudge. The Butcher."
        (25.72, 0.36, 46.0),  # Endless work
        (33.42, 0.34, 44.0),  # Carrion birds
        (42.42, 0.44, 46.0),  # Something darker
        (52.52, 0.46, 48.0),  # Final battlefield legend
        (57.75, 0.50, 46.0),  # "They call him Pudge."
        (63.65, 0.60, 42.0),  # "...fear him."
    ]
    for tb, amp, f0 in booms:
        i0 = int(tb * SR)
        i1 = min(N, int((tb + 1.65) * SR))
        ph = 0.0
        for i in range(i0, i1):
            dt = (i - i0) / SR
            f = f0 * math.exp(-2.6 * dt) + 24.0
            ph += 2 * math.pi * f / SR
            e = min(1.0, dt / 0.014) * math.exp(-2.8 * dt)
            s = amp * e * math.sin(ph)
            L[i] += s
            R[i] += s

    # 3. Subtle wet-stone blade honing & iron chain friction in Scene 05 (37.4-41.8s)
    # Kept quiet and eerie in background beneath the narrator
    for hs, dur, f_base, pan in [
        (37.6, 1.3, 620.0, -0.25),
        (39.4, 1.5, 690.0, 0.25),
    ]:
        i0 = int(hs * SR)
        i1 = min(N, int((hs + dur) * SR))
        ph = 0.0
        for i in range(i0, i1):
            u = (i - i0) / max(1, i1 - i0)
            freq = f_base + 140.0 * math.sin(math.pi * u)
            ph += 2 * math.pi * freq / SR
            env = (math.sin(math.pi * u) ** 1.4) * 0.032
            sh = env * (0.65 * math.sin(ph) + 0.35 * math.sin(ph * 1.498))
            L[i] += sh * (1.0 - pan)
            R[i] += sh * (1.0 + pan)

    # 4. Distant ghostly battlefield mist gusts
    lp_l = 0.0
    lp_r = 0.0
    for win_start, win_end, peak in [(0.4, 6.8, 0.13), (17.5, 25.0, 0.15), (53.0, 64.5, 0.16)]:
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


write_sound_layers(".playwright-cli/pudge_sound_layers.wav")
print("Generated pudge_sound_layers.wav")

# Extract cold battlefield night wind ambience
subprocess.run([
    "ffmpeg", "-y", "-ss", "2", "-t", "105",
    "-i", "public/assets/aistudio/cozy_cabin_rain_2min_e118cb18.mp4",
    "-vn",
    "-af", f"asetrate=48000*0.50,aresample=48000,lowpass=f=340,highpass=f=28,atrim=0:{DUR},afade=t=in:st=0:d=1.0,afade=t=out:st={DUR-1.6}:d=1.6,volume=0.80",
    "-ar", "48000", "-ac", "2",
    ".playwright-cli/pudge_wind_bed.wav"
], check=True)

# Master score bed (~ -30 dB underneath voiceover)
subprocess.run([
    "ffmpeg", "-y",
    "-i", ".playwright-cli/pudge_wind_bed.wav",
    "-i", ".playwright-cli/pudge_sound_layers.wav",
    "-filter_complex",
    "[0:a]volume=0.42[wind];"
    "[1:a]aecho=0.8:0.75:95|195:0.28|0.16,volume=0.68[score];"
    "[wind][score]amix=inputs=2:duration=first:normalize=0,"
    "acompressor=threshold=-22dB:ratio=2.4:attack=10:release=220,"
    "volume=-6dB,"
    f"afade=t=out:st={DUR-1.6}:d=1.6[bed]",
    "-map", "[bed]", "-ar", "48000", "-ac", "2",
    ".playwright-cli/pudge_bed.wav"
], check=True)
print("Mastered pudge_bed.wav")

# Mix user's 7 uploaded Pudge voiceover MP3 files at exact scene timestamps
voices = [
    ("public/assets/aistudio/scene_1_9f75b017.mp3", 250),
    ("public/assets/aistudio/scene_2_67463393.mp3", 7350),
    ("public/assets/aistudio/scene_3_e453afbf.mp3", 17350),
    ("public/assets/aistudio/scene_4_92be0d32.mp3", 25900),
    ("public/assets/aistudio/scene_5_c1929dcb.mp3", 33600),
    ("public/assets/aistudio/scene_6_991a5f02.mp3", 42600),
    ("public/assets/aistudio/scene_7_6cb560fd.mp3", 52700),
]

voice_inputs = ["-i", ".playwright-cli/pudge_bed.wav"]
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
    ".playwright-cli/pudge_final_audio.wav"
], check=True)
print("Mastered pudge_final_audio.wav with all 7 voices")

# Phrase-locked dark-fantasy Shorts subtitles matched to exact silencedetect cues of all 7 MP3s
ass_content = r"""[Script Info]
Title: Pudge - The Butcher of the Endless Carnage
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 1
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: SubMain,DejaVu Serif,46,&H00ECEFE6,&H00ECEFE6,&HBB060B09,&H99040806,1,0,0,0,100,100,0.6,0,3,18,0,2,80,80,430,1
Style: SubAccent,DejaVu Serif,52,&H0068B9E8,&H0068B9E8,&HCC060B09,&HAA040806,1,0,0,0,100,100,1.2,0,3,20,0,2,80,80,445,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 1,0:00:00.25,0:00:03.70,SubMain,,0,0,0,,{\fad(150,150)}In a land where the dead\Nnever return to the earth,
Dialogue: 1,0:00:03.90,0:00:06.95,SubMain,,0,0,0,,{\fad(140,200)}one figure works endlessly\Nthrough the {\c&H0068B9E8&}NIGHT{\c}.
Dialogue: 1,0:00:07.35,0:00:11.55,SubMain,,0,0,0,,{\fad(150,150)}Far south of Quoidge lies the\N{\c&H0068B9E8&}FIELDS OF ENDLESS CARNAGE{\c},
Dialogue: 1,0:00:11.65,0:00:14.85,SubMain,,0,0,0,,{\fad(140,140)}a place where countless\Nfallen warriors remain,
Dialogue: 1,0:00:14.95,0:00:16.95,SubAccent,,0,0,0,,{\fad(140,220)}and {\c&H0068B9E8&}NOTHING CAN DECAY{\c}.
Dialogue: 1,0:00:17.35,0:00:21.65,SubMain,,0,0,0,,{\fad(150,160)}And through this forgotten battlefield\Nmoves a mysterious figure.
Dialogue: 1,0:00:21.75,0:00:23.15,SubMain,,0,0,0,,{\fad(120,120)}His name is…
Dialogue: 1,0:00:23.25,0:00:24.20,SubAccent,,0,0,0,,{\fad(120,120)}{\c&H0068B9E8&}PUDGE{\c}.
Dialogue: 1,0:00:24.30,0:00:25.55,SubAccent,,0,0,0,,{\fad(120,220)}The {\c&H0068B9E8&}BUTCHER{\c}.
Dialogue: 1,0:00:25.90,0:00:28.45,SubMain,,0,0,0,,{\fad(140,140)}While others would flee\Nfrom such a place,
Dialogue: 1,0:00:28.55,0:00:30.20,SubMain,,0,0,0,,{\fad(120,120)}Pudge works through the night,
Dialogue: 1,0:00:30.25,0:00:33.25,SubMain,,0,0,0,,{\fad(140,200)}clearing the battlefield\Nwith tireless precision.
Dialogue: 1,0:00:33.60,0:00:37.10,SubMain,,0,0,0,,{\fad(150,150)}Carrion birds follow him,\Nwaiting for their meals.
Dialogue: 1,0:00:37.20,0:00:42.15,SubMain,,0,0,0,,{\fad(150,220)}And with every passing age,\Nhis skill with the {\c&H0068B9E8&}BUTCHER'S BLADES{\c}\Ngrows sharper.
Dialogue: 1,0:00:42.60,0:00:46.15,SubMain,,0,0,0,,{\fad(150,150)}But over time, his work\Nbecame more than a duty.
Dialogue: 1,0:00:46.25,0:00:49.05,SubMain,,0,0,0,,{\fad(140,140)}Pudge developed a {\c&H0068B9E8&}HUNGER{\c}\Nfor what he handled.
Dialogue: 1,0:00:49.15,0:00:52.25,SubMain,,0,0,0,,{\fad(150,220)}A hunger that would never\Ntruly disappear.
Dialogue: 1,0:00:52.70,0:00:57.70,SubMain,,0,0,0,,{\fad(150,160)}Now, wherever war leaves its mark,\Nfear follows in his shadow.
Dialogue: 1,0:00:57.80,0:00:59.55,SubMain,,0,0,0,,{\fad(130,130)}They call him {\c&H0068B9E8&}PUDGE{\c}.
Dialogue: 1,0:00:59.65,0:01:00.85,SubAccent,,0,0,0,,{\fad(130,150)}The {\c&H0068B9E8&}BUTCHER{\c}.
Dialogue: 1,0:01:00.90,0:01:03.65,SubMain,,0,0,0,,{\fad(140,140)}And even those who no longer\Nfear death…
Dialogue: 1,0:01:03.70,0:01:05.10,SubAccent,,0,0,0,,{\fad(140,260)}{\c&H0068B9E8&}FEAR HIM{\c}.
"""

with open(".playwright-cli/pudge.ass", "w") as f:
    f.write(ass_content)

# 12 controlled nocturnal horror shots across Scenes 01-07
# Frame counts @ 30fps:
# Sc01 (0.0-7.2s): 216f
# Sc02 (7.2-17.2s): 144 + 156 = 300f
# Sc03 (17.2-25.7s): 129 + 126 = 255f
# Sc04 (25.7-33.4s): 231f
# Sc05 (33.4-42.4s): 114 (user ravens) + 156 (blades/hands) = 270f
# Sc06 (42.4-52.5s): 303f
# Sc07 (52.5-66.5s): 153 + 231 + 36(black) = 420f
# Total = 1995 frames = 66.50s
filter_script = """
[0:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s1][s7_b];
[1:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s2_a][s2_b];
[2:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s3_a][s7_a];
[3:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1[s4];
[4:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1[s5_a];
[5:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1[s5_b];
[6:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1[s6];

[s1]zoompan=z='1.04+0.36*(on/216)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.66-0.14*(on/216))':d=216:s=1080x1920:fps=30,format=yuv420p[v0];

[s2_a]zoompan=z='1.18+0.10*(on/144)':x='(iw-iw/zoom)*(0.18+0.34*(on/144))':y='(ih-ih/zoom)*(0.24+0.26*(on/144))':d=144:s=1080x1920:fps=30,format=yuv420p[v1];
[s2_b]zoompan=z='1.28+0.18*(on/156)':x='(iw-iw/zoom)*(0.52-0.22*(on/156))':y='(ih-ih/zoom)*(0.56+0.18*(on/156))':d=156:s=1080x1920:fps=30,format=yuv420p[v2];

[s3_a]zoompan=z='1.08+0.26*(on/129)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.48-0.12*(on/129))':d=129:s=1080x1920:fps=30,format=yuv420p[v3];
[s3_a_face]nullsrc=s=2x2[dummy];
[s7_a]split=2[s3_b_src][s7_a_src];

[s3_b_src]zoompan=z='1.34+0.42*(on/126)':x='iw*0.52-(iw/zoom/2)':y='ih*0.33-(ih/zoom/2)':d=126:s=1080x1920:fps=30,format=yuv420p[v4];

[s4]zoompan=z='1.16+0.18*(on/231)':x='(iw-iw/zoom)*(0.25+0.45*(on/231))':y='(ih-ih/zoom)*(0.52-0.08*(on/231))':d=231:s=1080x1920:fps=30,format=yuv420p[v5];

[s5_a]zoompan=z='1.14+0.14*(on/114)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.20+0.32*(on/114))':d=114:s=1080x1920:fps=30,colorbalance=rs=-0.06:gs=-0.01:bs=0.06,eq=contrast=1.06:saturation=0.72,format=yuv420p[v6];
[s5_b]zoompan=z='1.18+0.28*(on/156)':x='iw*0.48-(iw/zoom/2)':y='(ih-ih/zoom)*(0.56+0.14*(on/156))':d=156:s=1080x1920:fps=30,format=yuv420p[v7];

[s6]zoompan=z='1.10+0.46*(on/303)':x='iw*0.50-(iw/zoom/2)':y='ih*0.42-(ih/zoom/2)':d=303:s=1080x1920:fps=30,eq=brightness='if(gt(t,4),-0.08*(t-4)/6.1,0)':contrast=1.08:saturation=0.88,format=yuv420p[v8];

[s7_a_src]zoompan=z='1.44-0.30*(on/153)':x='iw*0.50-(iw/zoom/2)':y='ih*0.44-(ih/zoom/2)':d=153:s=1080x1920:fps=30,colorbalance=rs=-0.05:gs=0.0:bs=0.05,eq=saturation=0.82,format=yuv420p[v9];
[s7_b]zoompan=z='1.62-0.58*(on/231)':x='iw*0.50-(iw/zoom/2)':y='ih*0.50-(ih/zoom/2)':d=231:s=1080x1920:fps=30,fade=t=out:st=6.80:d=0.90,format=yuv420p[v10];
color=c=black:s=1080x1920:r=30:d=1.20,format=yuv420p[v11];

[v0][v1][v2][v3][v4][v5][v6][v7][v8][v9][v10][v11]concat=n=12:v=1:a=0,eq=contrast=1.04:saturation=0.94,vignette=PI/4.6,fade=t=in:st=0:d=0.45,subtitles=.playwright-cli/pudge.ass[vout]
""".strip()

# Notice we clean up the filter graph cleanly without unused pads ([s3_a_face] / [dummy] above shouldn't be there):
filter_script = """
[0:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s1][s7_b];
[1:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s2_a][s2_b];
[2:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=3[s3_a][s3_b][s7_a];
[3:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1[s4];
[4:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1[s5_a];
[5:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1[s5_b];
[6:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1[s6];

[s1]zoompan=z='1.04+0.36*(on/216)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.66-0.14*(on/216))':d=216:s=1080x1920:fps=30,format=yuv420p[v0];

[s2_a]zoompan=z='1.18+0.10*(on/144)':x='(iw-iw/zoom)*(0.18+0.34*(on/144))':y='(ih-ih/zoom)*(0.24+0.26*(on/144))':d=144:s=1080x1920:fps=30,format=yuv420p[v1];
[s2_b]zoompan=z='1.28+0.18*(on/156)':x='(iw-iw/zoom)*(0.52-0.22*(on/156))':y='(ih-ih/zoom)*(0.56+0.18*(on/156))':d=156:s=1080x1920:fps=30,format=yuv420p[v2];

[s3_a]zoompan=z='1.08+0.26*(on/129)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.48-0.12*(on/129))':d=129:s=1080x1920:fps=30,format=yuv420p[v3];
[s3_b]zoompan=z='1.34+0.42*(on/126)':x='iw*0.52-(iw/zoom/2)':y='ih*0.33-(ih/zoom/2)':d=126:s=1080x1920:fps=30,format=yuv420p[v4];

[s4]zoompan=z='1.16+0.18*(on/231)':x='(iw-iw/zoom)*(0.25+0.45*(on/231))':y='(ih-ih/zoom)*(0.52-0.08*(on/231))':d=231:s=1080x1920:fps=30,format=yuv420p[v5];

[s5_a]zoompan=z='1.14+0.14*(on/114)':x='iw*0.50-(iw/zoom/2)':y='(ih-ih/zoom)*(0.20+0.32*(on/114))':d=114:s=1080x1920:fps=30,colorbalance=rs=-0.06:gs=-0.01:bs=0.06,eq=contrast=1.06:saturation=0.72,format=yuv420p[v6];
[s5_b]zoompan=z='1.18+0.28*(on/156)':x='iw*0.48-(iw/zoom/2)':y='(ih-ih/zoom)*(0.56+0.14*(on/156))':d=156:s=1080x1920:fps=30,format=yuv420p[v7];

[s6]zoompan=z='1.10+0.46*(on/303)':x='iw*0.50-(iw/zoom/2)':y='ih*0.42-(ih/zoom/2)':d=303:s=1080x1920:fps=30,vignette=PI/4.0,eq=brightness=-0.05:contrast=1.10:saturation=0.86,format=yuv420p[v8];

[s7_a]zoompan=z='1.44-0.30*(on/153)':x='iw*0.50-(iw/zoom/2)':y='ih*0.44-(ih/zoom/2)':d=153:s=1080x1920:fps=30,colorbalance=rs=-0.05:gs=0.0:bs=0.05,eq=saturation=0.82,format=yuv420p[v9];
[s7_b]zoompan=z='1.62-0.58*(on/231)':x='iw*0.50-(iw/zoom/2)':y='ih*0.50-(ih/zoom/2)':d=231:s=1080x1920:fps=30,fade=t=out:st=6.80:d=0.90,format=yuv420p[v10];
color=c=black:s=1080x1920:r=30:d=1.20,format=yuv420p[v11];

[v0][v1][v2][v3][v4][v5][v6][v7][v8][v9][v10][v11]concat=n=12:v=1:a=0,eq=contrast=1.04:saturation=0.94,vignette=PI/4.6,fade=t=in:st=0:d=0.45,subtitles=.playwright-cli/pudge.ass[vout]
""".strip()

with open(".playwright-cli/pudge_filter.txt", "w") as f:
    f.write(filter_script)

os.makedirs("public/assets", exist_ok=True)
out_mp4 = "public/assets/calm-companion-pudge-endless-carnage.mp4"
subprocess.run([
    "ffmpeg", "-y",
    "-i", "src/assets/images/pudge_scene_01_hook_1796749657383.jpg",
    "-i", "src/assets/images/pudge_scene_02_cursed_fields_1796749657250.jpg",
    "-i", "src/assets/images/pudge_scene_03_butcher_appears_1796749658735.jpg",
    "-i", "src/assets/images/pudge_scene_04_endless_work_1796749659933.jpg",
    "-i", "public/assets/aistudio/image_69689f93.png",
    "-i", "src/assets/images/pudge_scene_05_blades_tools_1796749660398.jpg",
    "-i", "src/assets/images/pudge_scene_06_darker_face_1796749665571.jpg",
    "-i", ".playwright-cli/pudge_final_audio.wav",
    "-filter_complex_script", ".playwright-cli/pudge_filter.txt",
    "-map", "[vout]", "-map", "7:a",
    "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-ar", "48000", "-b:a", "128k",
    "-movflags", "+faststart", "-shortest",
    out_mp4,
], check=True)

subprocess.run([
    "ffmpeg", "-y",
    "-i", "src/assets/images/pudge_scene_03_butcher_appears_1796749658735.jpg",
    "-vf", "scale=540:960",
    "-q:v", "3",
    "public/assets/calm-companion-pudge-poster.jpg"
], check=True)

print("Built", out_mp4, "bytes:", os.path.getsize(out_mp4))

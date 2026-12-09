# Builds 16-shot 1080x1920 @ 30fps dynamic origin Short (125s = 2m 05s)
# IMPORTANT: Inputs are single still frames (NO -loop 1), scaled to 2160x3840 (2x HD, SAR 1:1)
# so every zoompan d=N emits EXACTLY N frames with native 1080x1920 sharpness.

ass_content = r"""[Script Info]
Title: Sad Beginnings Ep 01 v2 - Rigwarl
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 1
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: HookBig,DejaVu Serif,56,&H00B8D5E6,&H00B8D5E6,&HBB06100D,&HAA040A08,1,0,0,0,100,100,0.8,0,3,22,0,2,70,120,470,1
Style: TopTag,DejaVu Sans,24,&H44B8D5E6,&H00B8D5E6,&H99081410,&H00000000,1,0,0,0,100,100,3,0,1,2,1,8,80,80,100,1
Style: Story,DejaVu Serif,46,&H00E1ECF2,&H00E1ECF2,&H77081310,&H99040A08,0,0,0,0,100,100,0.4,0,3,18,0,2,80,130,435,1
Style: RevealTitle,DejaVu Serif,68,&H00B8D5E6,&H00B8D5E6,&HBB06100D,&H00000000,1,0,0,0,100,100,2,0,1,4,3,2,60,60,520,1
Style: RevealSub,DejaVu Sans,36,&H00E1ECF2,&H00E1ECF2,&HBB06100D,&H00000000,0,0,0,0,100,100,1.5,0,1,3,2,2,60,60,445,1
Style: RevealBrand,DejaVu Sans,28,&H00B8C0B3,&H00B8C0B3,&HBB06100D,&H00000000,1,0,0,0,100,100,3,0,1,2,1,2,60,60,385,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 1,0:00:00.15,0:00:02.15,HookBig,,0,0,0,,{\fad(120,120)}TEN MEN COULDN'T DROP HIM.
Dialogue: 1,0:00:02.25,0:00:04.25,HookBig,,0,0,0,,{\fad(120,120)}ONE WINTER NIGHT\NBROKE EVERYTHING.
Dialogue: 1,0:00:04.35,0:00:06.35,HookBig,,0,0,0,,{\fad(120,250)}WHO IS THIS SURVIVOR?\NWAIT FOR THE END.
Dialogue: 0,0:00:06.50,0:01:54.00,TopTag,,0,0,0,,{\fad(500,500)}SAD BEGINNINGS  ·  EPISODE 01
Dialogue: 1,0:00:06.60,0:00:12.40,Story,,0,0,0,,{\fad(300,300)}Before anyone feared him…\Nhe was just a boy on the muddy borders of Slom.
Dialogue: 1,0:00:12.80,0:00:18.60,Story,,0,0,0,,{\fad(300,300)}Warmth wasn't given there.\NIt was earned with split lips and bruised knuckles.
Dialogue: 1,0:00:19.00,0:00:25.20,Story,,0,0,0,,{\fad(300,300)}He never picked fights out of cruelty.\NHe guarded rowdy frontier taverns for copper coin.
Dialogue: 1,0:00:25.60,0:00:31.80,Story,,0,0,0,,{\fad(300,300)}Swallowing insults for bread and hearth fire —\Nyet refusing to ever turn his back.
Dialogue: 1,0:00:32.20,0:00:38.50,Story,,0,0,0,,{\fad(300,300)}Until a blizzard tore open the wooden door…
Dialogue: 1,0:00:39.00,0:00:45.60,Story,,0,0,0,,{\fad(300,300)}And in stepped a towering giant\Nfrom the frozen northern Barrier.
Dialogue: 1,0:00:46.20,0:00:52.40,Story,,0,0,0,,{\fad(300,250)}No cheering crowd. No fair rules.\NJust cold steel and monstrous weight.
Dialogue: 1,0:00:52.70,0:00:58.60,HookBig,,0,0,0,,{\fad(100,350)}ONE CRUSHING BLOW\NSHATTERED HIS RIBS.
Dialogue: 1,0:00:59.20,0:01:06.80,Story,,0,0,0,,{\fad(350,350)}For the first time in his life…\Nhe did not get back up.
Dialogue: 1,0:01:07.40,0:01:15.20,Story,,0,0,0,,{\fad(350,350)}Dragged into the freezing mud.\NThrown outside behind a locked door.
Dialogue: 1,0:01:15.80,0:01:23.60,Story,,0,0,0,,{\fad(350,350)}Even the tavern he bled for\Nforgot his name before midnight.
Dialogue: 1,0:01:24.40,0:01:32.80,Story,,0,0,0,,{\fad(350,350)}Most men vanish after a night like that.\NThey bury their pride in the dark.
Dialogue: 1,0:01:33.40,0:01:42.40,Story,,0,0,0,,{\fad(350,350)}Instead, he forged every scar into iron…\Nand built an armored ridge across his spine.
Dialogue: 1,0:01:43.00,0:01:51.60,Story,,0,0,0,,{\fad(350,350)}Because real strength isn't never falling —\Nit's standing back up when the world breaks you.
Dialogue: 1,0:01:52.20,0:01:56.80,HookBig,,0,0,0,,{\fad(250,250)}THAT BROKEN TAVERN BRAWLER…
Dialogue: 2,0:01:57.00,0:02:04.40,RevealTitle,,0,0,0,,{\fad(500,800)}RIGWARL — BRISTLEBACK
Dialogue: 2,0:01:57.40,0:02:04.40,RevealSub,,0,0,0,,{\fad(500,800)}Dota 2 Hero Origins  ·  Episode 01
Dialogue: 2,0:01:57.90,0:02:04.40,RevealBrand,,0,0,0,,{\fad(500,800)}CALM COMPANION  ·  SAD BEGINNINGS
"""

with open(".playwright-cli/bristle_v2.ass", "w") as f:
    f.write(ass_content)

# Sources (single image each -> 2160x3840 9:16 square pixels):
# 0: scene_one (rain steps)
# 1: scene_two (tavern hearth)
# 2: scene_three (northern giant doorway)
# 3: scene_four (kneeling mud outside CLOSED door)
# 4: scene_five (forging iron spines)
# 5: scene_six (dawn reveal)
#
# Total frames = 66+63+66 + 180+195+195+195 + 195+210+210 + 195+375+375 + 420+420+390 = 3750 frames (125.0s)

filter_script = """
[0:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s0_a][s0_b];
[1:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=2[s1_a][s1_b];
[2:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=4[s2_h][s2_a][s2_b][s2_c];
[3:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=4[s3_h][s3_a][s3_b][s3_c];
[4:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1,split=3[s4_h][s4_a][s4_b];
[5:v]scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,crop=2160:3840,setsar=1[s5_a];

[s3_h]zoompan=z='1.65+0.25*(on/66)':x='iw*0.60-(iw/zoom/2)':y='ih*0.43-(ih/zoom/2)':d=66:s=1080x1920:fps=30,format=yuv420p[v0];
[s2_h]zoompan=z='1.70+0.25*(on/63)':x='iw*0.33-(iw/zoom/2)':y='ih*0.30-(ih/zoom/2)':d=63:s=1080x1920:fps=30,format=yuv420p[v1];
[s4_h]zoompan=z='1.65+0.20*(on/66)':x='iw*0.58-(iw/zoom/2)':y='ih*0.33-(ih/zoom/2)':d=66:s=1080x1920:fps=30,format=yuv420p[v2];

[s0_a]zoompan=z='1.0+0.08*(on/180)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=180:s=1080x1920:fps=30,format=yuv420p[v3];
[s0_b]zoompan=z='1.65+0.15*(on/195)':x='iw*0.60-(iw/zoom/2)':y='ih*0.44-(ih/zoom/2)':d=195:s=1080x1920:fps=30,format=yuv420p[v4];
[s1_a]zoompan=z='1.0+0.08*(on/195)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=195:s=1080x1920:fps=30,format=yuv420p[v5];
[s1_b]zoompan=z='1.65+0.12*(on/195)':x='iw*0.52-(iw/zoom/2)':y='ih*0.36-(ih/zoom/2)':d=195:s=1080x1920:fps=30,format=yuv420p[v6];

[s2_a]zoompan=z='1.0+0.08*(on/195)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=195:s=1080x1920:fps=30,format=yuv420p[v7];
[s2_b]zoompan=z='1.55':x='(iw-iw/zoom)*(0.20+0.65*(on/210))':y='(ih-ih/zoom)*(0.28+0.25*(on/210))':d=210:s=1080x1920:fps=30,format=yuv420p[v8];
[s2_c]zoompan=z='1.45+0.35*(on/210)':x='iw*0.68-(iw/zoom/2)':y='ih*0.48-(ih/zoom/2)':d=210:s=1080x1920:fps=30,format=yuv420p[v9];

[s3_a]zoompan=z='1.42-0.14*(on/195)':x='iw*0.56-(iw/zoom/2)+18*sin(on*1.5)*lt(on,18)':y='ih*0.45-(ih/zoom/2)+12*cos(on*1.8)*lt(on,18)':d=195:s=1080x1920:fps=30,format=yuv420p[v10];
[s3_b]zoompan=z='1.12-0.12*(on/375)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=375:s=1080x1920:fps=30,format=yuv420p[v11];
[s3_c]zoompan=z='1.55':x='(iw-iw/zoom)*(0.12+0.62*(on/375))':y='(ih-ih/zoom)*(0.22+0.26*(on/375))':d=375:s=1080x1920:fps=30,format=yuv420p[v12];

[s4_a]zoompan=z='1.38':x='iw*0.46-(iw/zoom/2)':y='(ih-ih/zoom)*(0.80-0.60*(on/420))':d=420:s=1080x1920:fps=30,format=yuv420p[v13];
[s4_b]zoompan=z='1.52+0.12*(on/420)':x='iw*0.54-(iw/zoom/2)':y='ih*0.34-(ih/zoom/2)':d=420:s=1080x1920:fps=30,format=yuv420p[v14];
[s5_a]zoompan=z='1.45-0.45*(on/390)':x='iw*0.52-(iw/zoom/2)':y='ih*0.26-(ih/zoom/2)+0.24*ih*(on/390)':d=390:s=1080x1920:fps=30,format=yuv420p[v15];

[v0][v1][v2][v3][v4][v5][v6][v7][v8][v9][v10][v11][v12][v13][v14][v15]concat=n=16:v=1:a=0,eq=contrast=1.04:saturation=1.06,vignette=PI/4.8,subtitles=.playwright-cli/bristle_v2.ass,fade=t=in:st=0:d=0.4,fade=t=out:st=122.5:d=2.5[vout]
""".strip()

with open(".playwright-cli/bristle_v2_filter.txt", "w") as f:
    f.write(filter_script)
print("Prepared fixed single-frame 2x-HD 16-shot edit script")

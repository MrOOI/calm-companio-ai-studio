import { VideoCutId } from './voiceSync';

export interface ScriptCue {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
  text: string;
  breakAfterSec?: number;
}

export interface GeneratedVideoSpec {
  indexLabel: string;
  cut: VideoCutId;
  shortLabel: string;
  heading: string;
  category: 'YouTube Short' | 'Long-Form / Trailer';
  aspect: 'vertical' | 'landscape';
  specsLine: string;
  baseFilename: string;
  posterSrc: string;
  exactBytes?: number;
  fallbackSizeLabel?: string;
  bedLabel: string;
  hasEmbeddedVoice?: boolean;
  voicePromptLabel: string;
  masteringTitle: string;
  highlights: Array<{ label: string; detail: string }>;
  elevenLabsPrompt?: string;
  elevenLabsSettings?: string;
  cues?: ScriptCue[];
  script?: string;
  recommendedTitle: string;
  recommendedPlaylist: string;
}

export function formatCueTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe - mins * 60;
  return `${mins}:${secs.toFixed(2).padStart(5, '0')}`;
}

function formatSrtTimestamp(seconds: number): string {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const hrs = Math.floor(totalMs / 3600000);
  const mins = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(
    secs
  ).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function buildElevenLabsScript(cues: ScriptCue[]): string {
  return cues
    .map((cue, idx) => {
      if (idx < cues.length - 1 && cue.breakAfterSec) {
        return `${cue.text}\n\n<break time="${cue.breakAfterSec.toFixed(1)}s" />`;
      }
      return cue.text;
    })
    .join('\n');
}

export function buildSrtSubtitles(cues: ScriptCue[]): string {
  return cues
    .map(
      (cue, idx) =>
        `${idx + 1}\n${formatSrtTimestamp(cue.startSec)} --> ${formatSrtTimestamp(
          cue.endSec
        )}\n${cue.text}\n`
    )
    .join('\n');
}

const SLARK_CUES: ScriptCue[] = [
  {
    id: 'k1',
    label: 'The Hook',
    startSec: 0.35,
    endSec: 4.95,
    text: 'Dark Reef was a prison no one was supposed to escape... But one prisoner did.',
    breakAfterSec: 0.8,
  },
  {
    id: 'k2',
    label: 'Dark Reef',
    startSec: 5.2,
    endSec: 12.85,
    text: 'Far beneath the sea, Dark Reef held some of the most dangerous creatures alive.',
    breakAfterSec: 0.8,
  },
  {
    id: 'k3',
    label: 'The Prisoner',
    startSec: 13.15,
    endSec: 19.85,
    text: 'Among them was Slark — a prisoner who learned to survive by watching, waiting... and thinking.',
    breakAfterSec: 0.8,
  },
  {
    id: 'k4',
    label: 'The Escape',
    startSec: 20.15,
    endSec: 31.8,
    text: 'Then came the escape. Prisoners made their move. Through collapsing tunnels, Slark vanished into the chaos.',
    breakAfterSec: 0.9,
  },
  {
    id: 'k5',
    label: 'Betrayal',
    startSec: 32.25,
    endSec: 40.8,
    text: 'But the escape did not go as planned. The others were left behind.',
    breakAfterSec: 0.9,
  },
  {
    id: 'k6',
    label: 'Freedom',
    startSec: 41.3,
    endSec: 50.8,
    text: 'Slark escaped Dark Reef... and became a fugitive in a world that had forgotten him.',
    breakAfterSec: 0.8,
  },
  {
    id: 'k7a',
    label: 'The Prisoner Lost',
    startSec: 51.15,
    endSec: 54.15,
    text: 'They thought they had lost a prisoner.',
    breakAfterSec: 0.7,
  },
  {
    id: 'k7b',
    label: 'The Predator',
    startSec: 54.35,
    endSec: 56.95,
    text: 'But they had released a predator.',
  },
];

const SLARK_PREDATOR_CUES: ScriptCue[] = [
  {
    id: 'k1',
    label: 'The Hook',
    startSec: 0.3,
    endSec: 4.75,
    text: 'Dark Reef was a prison no one was supposed to escape... But one prisoner did.',
    breakAfterSec: 0.8,
  },
  {
    id: 'k2',
    label: 'Dark Reef',
    startSec: 5.05,
    endSec: 11.75,
    text: 'Far beneath the sea, the Dark Reef held some of the most dangerous creatures alive.',
    breakAfterSec: 0.8,
  },
  {
    id: 'k3',
    label: 'The Prisoner',
    startSec: 12.05,
    endSec: 18.75,
    text: 'Among them was Slark — a prisoner who learned to survive by watching, waiting... and thinking.',
    breakAfterSec: 0.8,
  },
  {
    id: 'k4',
    label: 'The Escape',
    startSec: 19.05,
    endSec: 26.25,
    text: 'Then came the escape... Prisoners made their move.',
    breakAfterSec: 0.8,
  },
  {
    id: 'k5',
    label: 'Betrayal',
    startSec: 26.6,
    endSec: 34.15,
    text: 'But the escape did not go as planned... The others were left behind.',
    breakAfterSec: 0.9,
  },
  {
    id: 'k6',
    label: 'Freedom',
    startSec: 34.6,
    endSec: 42.65,
    text: 'Slark escaped Dark Reef... and became a fugitive in a world that had forgotten him.',
    breakAfterSec: 0.8,
  },
  {
    id: 'k7a',
    label: 'The Prisoner Lost',
    startSec: 43.1,
    endSec: 46.0,
    text: 'They thought they had lost a prisoner.',
    breakAfterSec: 0.7,
  },
  {
    id: 'k7b',
    label: 'The Predator',
    startSec: 46.2,
    endSec: 48.95,
    text: 'But they had released a predator.',
  },
];

const NIGHT_STALKER_CUES: ScriptCue[] = [
  {
    id: 'ns1',
    label: 'The First Night',
    startSec: 0.5,
    endSec: 5.8,
    text: 'Before the sun ever rose, the world belonged to the night.',
    breakAfterSec: 0.8,
  },
  {
    id: 'ns2',
    label: 'World of Darkness',
    startSec: 6.35,
    endSec: 12.8,
    text: 'Ancient creatures ruled the darkness, hunting beneath a sky that had never known daylight.',
    breakAfterSec: 0.8,
  },
  {
    id: 'ns3',
    label: 'The First Day',
    startSec: 13.3,
    endSec: 20.3,
    text: 'Then came the first day. And when the sun appeared, the creatures of darkness began to disappear.',
    breakAfterSec: 0.8,
  },
  {
    id: 'ns4',
    label: 'The Last One',
    startSec: 20.9,
    endSec: 27.3,
    text: 'One by one, they vanished. All of them... except one.',
    breakAfterSec: 0.8,
  },
  {
    id: 'ns5',
    label: 'Balanar',
    startSec: 27.8,
    endSec: 36.3,
    text: 'His name was Balanar. The Night Stalker. The last living reminder of a world where darkness ruled forever.',
    breakAfterSec: 0.8,
  },
  {
    id: 'ns6',
    label: 'The Nightmare',
    startSec: 36.65,
    endSec: 46.9,
    text: 'Now, when the sun disappears, he returns to what he was born to be. A creature of the night. A living nightmare waiting in the darkness.',
    breakAfterSec: 0.8,
  },
  {
    id: 'ns7',
    label: 'The Final Watcher',
    startSec: 47.2,
    endSec: 58.2,
    text: 'Children were once warned that the darkness held something terrible. They were right. Because somewhere beyond the light, Night Stalker is still watching.',
  },
];

const CENTAUR_CUES: ScriptCue[] = [
  {
    id: 'cw1',
    label: 'The Hook',
    startSec: 0.25,
    endSec: 6.2,
    text: 'What happens when a warrior defeats every opponent... and has nothing left to conquer?',
    breakAfterSec: 0.4,
  },
  {
    id: 'cw2',
    label: 'The Centaur Clans',
    startSec: 6.55,
    endSec: 13.55,
    text: 'In the harsh lands of Druud, the centaurs believed there was no greater art than the art of combat.',
    breakAfterSec: 0.4,
  },
  {
    id: 'cw3',
    label: 'The Arena of Omexe',
    startSec: 13.95,
    endSec: 22.4,
    text: 'For thousands of years, their clans gathered at Omexe, an ancient arena where only the strongest could earn glory.',
    breakAfterSec: 0.4,
  },
  {
    id: 'cw4',
    label: 'Bradwarden',
    startSec: 22.75,
    endSec: 30.65,
    text: 'Among them stood Bradwarden. He entered the arena again and again, defeating challenger after challenger.',
    breakAfterSec: 0.4,
  },
  {
    id: 'cw5',
    label: 'The Champion',
    startSec: 31.05,
    endSec: 41.95,
    text: 'Soon, no warrior remained who could match him. The arena named him its greatest champion, and awarded him the legendary Great Belt of Omexe.',
    breakAfterSec: 0.4,
  },
  {
    id: 'cw6',
    label: 'The Empty Victory',
    startSec: 42.35,
    endSec: 51.1,
    text: 'But victory brought an unexpected silence. He had conquered the arena... yet found no worthy challenge left within it.',
    breakAfterSec: 0.5,
  },
  {
    id: 'cw7',
    label: 'The Warrunner',
    startSec: 51.6,
    endSec: 65.25,
    text: 'So Bradwarden left Omexe behind. His new goal was greater than becoming champion. He would prove himself the greatest fighter who had ever lived. He became... the Centaur Warrunner.',
  },
];

const PUDGE_CUES: ScriptCue[] = [
  {
    id: 'p1',
    label: 'The Hook',
    startSec: 0.25,
    endSec: 7.0,
    text: 'In a land where the dead never return to the earth, one figure works endlessly through the night.',
    breakAfterSec: 0.4,
  },
  {
    id: 'p2',
    label: 'The Cursed Land',
    startSec: 7.35,
    endSec: 16.95,
    text: 'Far south of Quoidge lies the Fields of Endless Carnage, a place where countless fallen warriors remain, and nothing can decay.',
    breakAfterSec: 0.4,
  },
  {
    id: 'p3',
    label: 'The Butcher Appears',
    startSec: 17.35,
    endSec: 25.5,
    text: 'And through this forgotten battlefield moves a mysterious figure. His name is Pudge. The Butcher.',
    breakAfterSec: 0.4,
  },
  {
    id: 'p4',
    label: 'His Endless Work',
    startSec: 25.9,
    endSec: 33.25,
    text: 'While others would flee from such a place, Pudge works through the night, clearing the battlefield with tireless precision.',
    breakAfterSec: 0.4,
  },
  {
    id: 'p5',
    label: 'The Birds and the Blades',
    startSec: 33.6,
    endSec: 42.15,
    text: "Carrion birds follow him, waiting for their meals. And with every passing age, his skill with the butcher's blades grows sharper.",
    breakAfterSec: 0.4,
  },
  {
    id: 'p6',
    label: 'Something Darker',
    startSec: 42.6,
    endSec: 52.25,
    text: 'But over time, his work became more than a duty. Pudge developed a hunger for what he handled. A hunger that would never truly disappear.',
    breakAfterSec: 0.5,
  },
  {
    id: 'p7',
    label: 'The Legend',
    startSec: 52.7,
    endSec: 65.0,
    text: 'Now, wherever war leaves its mark, fear follows in his shadow. They call him Pudge. The Butcher. And even those who no longer fear death... fear him.',
  },
];

const ENCHANTRESS_CUES: ScriptCue[] = [
  {
    id: 'e1',
    label: 'The Hook',
    startSec: 0.3,
    endSec: 5.95,
    text: 'What if the forest could speak... and only one soul in the world could hear it?',
    breakAfterSec: 0.4,
  },
  {
    id: 'e2',
    label: 'Aiushtha',
    startSec: 6.35,
    endSec: 16.35,
    text: 'Her name is Aiushtha. Known as the Enchantress, she wanders through ancient forests, bringing laughter, friendship, and healing wherever she goes.',
    breakAfterSec: 0.4,
  },
  {
    id: 'e3',
    label: 'A World in Danger',
    startSec: 16.8,
    endSec: 27.45,
    text: 'But the natural world is suffering. Wars consume forests to build ships and siege engines. Even peaceful kingdoms cut down trees for homes and fire.',
    breakAfterSec: 0.4,
  },
  {
    id: 'e4',
    label: 'The Forgotten Creatures',
    startSec: 27.85,
    endSec: 37.2,
    text: 'Among the trees live countless small creatures. Their homes disappear, their voices go unheard, and few remember they even exist.',
    breakAfterSec: 0.4,
  },
  {
    id: 'e5',
    label: 'The One Who Listens',
    startSec: 37.6,
    endSec: 46.15,
    text: 'But Aiushtha listens. She gathers their stories, befriends the creatures of the woods, and carries their hopes beyond the forest.',
    breakAfterSec: 0.4,
  },
  {
    id: 'e6',
    label: 'More Than Innocence',
    startSec: 46.55,
    endSec: 55.85,
    text: 'Her gentle spirit is more than simple kindness. Nature itself answers her call, as woodland spirits bring healing to those around her.',
    breakAfterSec: 0.4,
  },
  {
    id: 'e7',
    label: 'The Enchantress',
    startSec: 56.3,
    endSec: 67.3,
    text: 'She does not seek glory or kingdoms. She believes a little joy can change the world. And wherever the forest needs a voice... Aiushtha will be there.',
  },
];

const SLARDAR_CUES: ScriptCue[] = [
  {
    id: 's1',
    label: 'The Hook',
    startSec: 0.35,
    endSec: 4.95,
    text: 'Deep beneath the ocean lies a world most surface-dwellers will never see.',
    breakAfterSec: 0.8,
  },
  {
    id: 's2',
    label: 'Who Is Slardar',
    startSec: 5.15,
    endSec: 12.85,
    text: 'And guarding it is Slardar — one of the mysterious Deep Ones.',
    breakAfterSec: 0.8,
  },
  {
    id: 's3',
    label: 'Sunken Cities',
    startSec: 13.15,
    endSec: 21.85,
    text: 'His people protect vast sunken cities and ancient treasures buried beneath the deepest seas.',
    breakAfterSec: 0.8,
  },
  {
    id: 's4',
    label: 'The Thieves',
    startSec: 22.15,
    endSec: 30.85,
    text: 'But the depths are not safe. Greedy sorcerers from the surface send thieves into the darkness to steal what was never theirs.',
    breakAfterSec: 0.8,
  },
  {
    id: 's5',
    label: 'The Hunt',
    startSec: 31.15,
    endSec: 41.75,
    text: 'And when something escapes the Sunken Treasury... Slardar becomes the hunter.',
    breakAfterSec: 0.9,
  },
  {
    id: 's6',
    label: 'The Surface',
    startSec: 42.15,
    endSec: 50.8,
    text: 'Sometimes, he rises into the world above — even though the light itself is painful to him.',
    breakAfterSec: 0.8,
  },
  {
    id: 's7a',
    label: 'The Secret',
    startSec: 51.0,
    endSec: 54.45,
    text: 'Because beneath the waves, the treasures are not the only secrets being protected.',
    breakAfterSec: 0.7,
  },
  {
    id: 's7b',
    label: 'Final Line',
    startSec: 54.65,
    endSec: 56.85,
    text: 'Slardar is watching.',
  },
];

const BRISTLEBACK_CUES: ScriptCue[] = [
  {
    id: 'b1',
    label: 'Cold Open Hook',
    startSec: 0.4,
    endSec: 6.0,
    text: "Ten men couldn't drop him. One winter night broke everything. Who is this survivor? Wait for the end.",
    breakAfterSec: 0.9,
  },
  {
    id: 'b2',
    label: 'Borders of Slom',
    startSec: 6.2,
    endSec: 26.0,
    text: "Before anyone feared him… he was just a boy on the muddy borders of Slom. Warmth wasn't given there. It was earned with split lips and bruised knuckles. He never picked fights out of cruelty. He guarded rowdy frontier taverns for copper coin. Swallowing insults for bread and hearth fire — yet refusing to ever turn his back.",
    breakAfterSec: 1.0,
  },
  {
    id: 'b3',
    label: 'Northern Giant',
    startSec: 26.5,
    endSec: 46.0,
    text: 'Until a blizzard tore open the wooden door… And in stepped a towering giant from the frozen northern Barrier. No cheering crowd. No fair rules. Just cold steel and monstrous weight. One crushing blow shattered his ribs.',
    breakAfterSec: 1.0,
  },
  {
    id: 'b4',
    label: 'The Fall',
    startSec: 46.5,
    endSec: 66.0,
    text: 'For the first time in his life… he did not get back up. Dragged into the freezing mud. Thrown outside behind a locked door. Even the tavern he bled for forgot his name before midnight.',
    breakAfterSec: 1.0,
  },
  {
    id: 'b5',
    label: 'Forged in Iron',
    startSec: 66.5,
    endSec: 91.0,
    text: "Most men vanish after a night like that. They bury their pride in the dark. Instead, he forged every scar into iron… and built an armored ridge across his spine. Because real strength isn't never falling — it's standing back up when the world breaks you.",
    breakAfterSec: 0.9,
  },
  {
    id: 'b6',
    label: 'Standing Back Up',
    startSec: 91.5,
    endSec: 116.5,
    text: 'That broken tavern brawler…',
    breakAfterSec: 0.7,
  },
  {
    id: 'b7',
    label: 'Hero Reveal',
    startSec: 117.0,
    endSec: 123.5,
    text: 'Rigwarl — Bristleback. Dota 2 Hero Origins, Episode One.',
  },
];

export const GENERATED_VIDEOS: GeneratedVideoSpec[] = [
  {
    indexLabel: '01',
    cut: 'slark',
    shortLabel: 'Slark',
    heading: 'Slark — The Only Prisoner Who Escaped Dark Reef',
    category: 'YouTube Short',
    aspect: 'vertical',
    specsLine: '1080 × 1920 px (9:16 Full HD Shorts) · 30 fps · 1:00 Dark Reef Lore · Peaks < -12 dB',
    baseFilename: 'calm-companion-slark-dark-reef.mp4',
    posterSrc: '/assets/calm-companion-slark-poster.jpg',
    exactBytes: 8559583,
    bedLabel: 'Dark Reef underwater score',
    voicePromptLabel: 'Sync & Mix Slark Voiceover',
    masteringTitle: '7-Scene Dark Reef Survival Mini-Documentary',
    highlights: [
      {
        label: 'Canonical Dark Reef Lore (60s)',
        detail:
          '7 thriller chapters from the shadowy cell hook, prison breakout, and closed gate to open ocean freedom and the final predator reveal.',
      },
      {
        label: '15-Shot Consistent Visuals (1080 × 1920)',
        detail:
          'Lean blue-gray Slithereen proportions, dorsal fins, long tail, and hooked shiv blade with dynamic tracking, escape tremor, and cut-to-black title.',
      },
      {
        label: 'Prison & Abyssal Soundscape',
        detail:
          'Distant prison chains, heartbeat pulse, rushing escape currents, sudden betrayal gate-drop, and -12.5 dB ceiling ready for synced voiceover.',
      },
    ],
    elevenLabsPrompt:
      'Deep, gravelly, restrained male cinematic narrator in his late 30s to 40s, dark fantasy movie trailer documentary tone. Cold, calculating, calm yet ominous delivery with crisp articulation and deliberate pauses between paragraphs. Never rushed, no upbeat commercial energy, subtle brooding tension.',
    elevenLabsSettings:
      'Model: Eleven Multilingual v2 (or Eleven v3) · Speed: 0.92 · Stability: 48% · Similarity: 75% · Style Exaggeration: 20%',
    cues: SLARK_CUES,
    script: buildElevenLabsScript(SLARK_CUES),
    recommendedTitle: 'Slark — The Only Prisoner Who Escaped Dark Reef #Shorts',
    recommendedPlaylist: 'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts',
  },
  {
    indexLabel: '02',
    cut: 'slardar',
    shortLabel: 'Slardar',
    heading: 'Slardar — The Guardian of the Deep',
    category: 'YouTube Short',
    aspect: 'vertical',
    specsLine: '1080 × 1920 px (9:16 Full HD Shorts) · 30 fps · 1:00 Dark Fantasy Lore · Peaks < -12 dB',
    baseFilename: 'calm-companion-slardar-guardian-of-the-deep.mp4',
    posterSrc: '/assets/calm-companion-slardar-poster.jpg',
    exactBytes: 9011598,
    bedLabel: 'underwater abyssal score',
    voicePromptLabel: 'Sync & Mix Slardar Voiceover',
    masteringTitle: '7-Scene Dark Fantasy Mini-Documentary',
    highlights: [
      {
        label: 'Canonical Slardar Lore (60s)',
        detail:
          '7 dark-fantasy chapters from abyssal ruins and Sunken Treasury thieves to the painful shallow sunlight and final watchfulness.',
      },
      {
        label: '14-Shot Consistent Visuals (1080 × 1920)',
        detail:
          'Consistent Slithereen design across every scene with dynamic push-ins, tracking sweeps, chase shake, and emphasized Shorts captions.',
      },
      {
        label: 'Deep Ocean Soundscape',
        detail:
          'Sub-aquatic pressure bed, leviathan resonance, chase heartbeat percussion, and -12.6 dB ceiling ready for your deep male ElevenLabs voice track.',
      },
    ],
    elevenLabsPrompt:
      'Deep, resonant, authoritative bass-baritone male narrator in his 40s to 50s, epic dark-fantasy historical documentary and IMAX movie trailer tone. Ancient, solemn, disciplined, and weighty with slow-burn gravitas and clear pauses between scenes. Serious cinematic cadence, never fast or bubbly.',
    elevenLabsSettings:
      'Model: Eleven Multilingual v2 (or Eleven v3) · Speed: 0.90 · Stability: 52% · Similarity: 78% · Style Exaggeration: 18%',
    cues: SLARDAR_CUES,
    script: buildElevenLabsScript(SLARDAR_CUES),
    recommendedTitle: 'Deep Beneath the Ocean Lies a Hidden World… (Slardar Lore) #Shorts',
    recommendedPlaylist: 'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts',
  },
  {
    indexLabel: '03',
    cut: 'bristleback',
    shortLabel: 'Bristleback',
    heading: 'Sad Beginnings Ep. 01 — Rigwarl (Bristleback)',
    category: 'YouTube Short',
    aspect: 'vertical',
    specsLine: '1080 × 1920 px (9:16 Full HD Shorts) · 30 fps · 2:05 Origin Short · Peaks < -12 dB',
    baseFilename: 'calm-companion-sad-beginnings-bristleback.mp4',
    posterSrc: '/assets/calm-companion-sad-beginnings-bristleback-poster.jpg',
    exactBytes: 14583352,
    bedLabel: 'cinematic score',
    voicePromptLabel: 'Sync & Mix Bristleback Voiceover',
    masteringTitle: 'Episode 01: 2D Realistic Origin Short',
    highlights: [
      {
        label: '6-Second Cold-Open Hook',
        detail:
          'Opens immediately with 3 rapid close-up cuts and mystery hook captions; reveals Rigwarl — Bristleback only at 1:57–2:05.',
      },
      {
        label: '16-Shot Dynamic Cut (1080 × 1920)',
        detail:
          'Alternates wide establishing frames, tight character close-ups, pan sweeps, and an impact shake at the northern giant’s strike.',
      },
      {
        label: 'Real Rain & Sub-Bass Soundscape',
        detail:
          'Natural storm rain and hearth bed blended with low cinema bass impacts (-12.5 dB peak ceiling, zero synth beeps).',
      },
    ],
    elevenLabsPrompt:
      'Warm yet weathered low-baritone male storyteller in his 40s, intimate tragic origin documentary voice. Quiet grit, emotional weight, reflective sadness in the middle, and steady quiet resolve at the ending reveal. Unhurried pacing with clear breaths between chapters.',
    elevenLabsSettings:
      'Model: Eleven Multilingual v2 (or Eleven v3) · Speed: 0.90 · Stability: 50% · Similarity: 75% · Style Exaggeration: 22%',
    cues: BRISTLEBACK_CUES,
    script: buildElevenLabsScript(BRISTLEBACK_CUES),
    recommendedTitle: 'He Took Every Punch Alone… Until One Winter Night (Wait for the Ending) #Shorts',
    recommendedPlaylist: 'Dota 2 Heroes: Sad Beginnings & Hidden Origins',
  },
  {
    indexLabel: '04',
    cut: 'christmas',
    shortLabel: 'Christmas',
    heading: 'Peaceful Christmas Memories — Holiday Stillness',
    category: 'Long-Form / Trailer',
    aspect: 'landscape',
    specsLine: '1920 × 1080 px · 30 fps · 2:00 Peaceful Christmas · Peaks < -12 dB',
    baseFilename: 'calm-companion-peaceful-christmas-2min.mp4',
    posterSrc: '/assets/calm-companion-peaceful-christmas-poster.jpg',
    exactBytes: 13344894,
    bedLabel: 'Christmas music',
    voicePromptLabel: 'Add Guided Voiceover (ElevenLabs MP3 / WAV)',
    masteringTitle: 'Peaceful Christmas Mastering Applied',
    highlights: [
      {
        label: 'ElevenLabs Music Loop',
        detail:
          '7.4s music clip seamlessly crossfaded across 2:00 with warm acoustic reverb, gentle fade-in/out, and -11.3 dB peak ceiling.',
      },
      {
        label: '16:9 Glass Dome Framing',
        detail:
          '4:3 reading nook centered with feathered atmospheric edges, slow breathing motion, and drifting golden bokeh.',
      },
      {
        label: 'Branded Intro & Outro',
        detail:
          'Calm Companion opening title (0:02–0:08) and peaceful closing message (1:50–1:59).',
      },
    ],
    recommendedTitle: 'Peaceful Christmas Memories — 2 Min Holiday Stillness & Music Box Calm',
    recommendedPlaylist: 'Peaceful Christmas Memories & Holiday Calm',
  },
  {
    indexLabel: '05',
    cut: 'trailer',
    shortLabel: 'Cabin Trailer',
    heading: 'Cozy Cabin Rain & Fireplace — Channel Trailer',
    category: 'Long-Form / Trailer',
    aspect: 'landscape',
    specsLine: '1920 × 1080 px · 30 fps · 1:49 Channel Trailer · Peaks < -12 dB',
    baseFilename: 'calm-companion-cozy-cabin-ready.mp4',
    posterSrc: '/assets/calm-companion-cozy-cabin-poster.jpg',
    fallbackSizeLabel: '12.79 MB',
    bedLabel: 'cabin',
    voicePromptLabel: 'Add Guided Voiceover (ElevenLabs MP3 / WAV)',
    masteringTitle: 'Verified Audio & Cut Fixes Applied',
    highlights: [
      {
        label: 'Source Voice Check',
        detail: 'Rain & fire bed only (no spoken narration in original upload).',
      },
      {
        label: 'Audio Dynamics',
        detail: 'Fire pops tamed under -12.5 dB ceiling; bed leveled at -29 dB with seamless loop crossfades.',
      },
      {
        label: 'Smooth Visual Cuts',
        detail: 'Replaced 0:30, 1:00, and 1:30 transitions with 2-second cross-dissolves.',
      },
    ],
    recommendedTitle: 'Cozy Cabin Rain & Fireplace — 2 Min Channel Welcome for Inner Peace',
    recommendedPlaylist: 'Cozy Rainy Cabins & Fireplace Ambience',
  },
  {
    indexLabel: '06',
    cut: 'extended',
    shortLabel: 'Cabin Loop',
    heading: 'Cozy Rainy Cabin & Hearth — 10-Minute Loop',
    category: 'Long-Form / Trailer',
    aspect: 'landscape',
    specsLine: '1280 × 720 px · 24 fps · 10:00 Seamless Loop · Peaks < -12 dB',
    baseFilename: 'calm-companion-cozy-cabin-10min.mp4',
    posterSrc: '/assets/calm-companion-cozy-cabin-poster.jpg',
    fallbackSizeLabel: '22.5 MB',
    bedLabel: 'cabin',
    voicePromptLabel: 'Add Guided Voiceover (ElevenLabs MP3 / WAV)',
    masteringTitle: 'Verified Audio & Cut Fixes Applied',
    highlights: [
      {
        label: 'Source Voice Check',
        detail: 'Rain & fire bed only (no spoken narration in original upload).',
      },
      {
        label: 'Audio Dynamics',
        detail: 'Fire pops tamed under -12.5 dB ceiling; bed leveled at -29 dB with seamless loop crossfades.',
      },
      {
        label: 'Smooth 10-Minute Loop',
        detail: 'Extended seamless rain & hearth loop engineered for background playback and evening sleep routines.',
      },
    ],
    recommendedTitle: 'Cozy Rainy Cabin & Hearth — 10 Min Deep Calm & Inner Peace',
    recommendedPlaylist: 'Cozy Rainy Cabins & Fireplace Ambience',
  },
  {
    indexLabel: '07',
    cut: 'slark-cut',
    shortLabel: 'Slark (New Cut)',
    heading: 'Slark — The Predator of Dark Reef (Exact Script Cut)',
    category: 'YouTube Short',
    aspect: 'vertical',
    specsLine: '1080 × 1920 px (9:16 Full HD Shorts) · 30 fps · 0:52 Tight Cut · Peaks < -12 dB',
    baseFilename: 'calm-companion-slark-predator-cut.mp4',
    posterSrc: '/assets/calm-companion-slark-predator-poster.jpg',
    exactBytes: 9491018,
    bedLabel: 'Dark Reef predator score',
    voicePromptLabel: 'Sync & Mix Slark New Cut Voiceover',
    masteringTitle: '52-Second Tight Script-Locked Short',
    highlights: [
      {
        label: 'Exact 8-Line Script Subtitles (52s)',
        detail:
          'Burned-in captions match your exact 8-line Dark Reef script word-for-word with zero extra filler lines and faster high-retention cuts.',
      },
      {
        label: '15-Shot Dynamic Re-Edit (1080 × 1920)',
        detail:
          'Reframed from the 01. Slark Dark Reef scenes with tighter escape impact, gate-slam shock pull, open-ocean rise, and predator sting.',
      },
      {
        label: 'Abyssal Pressure & Sting Audio',
        detail:
          'Re-timed sub-bass drone, prison chains, escape water surge, bulkhead slam at 0:26.5, and -12.5 dB ceiling ready for ElevenLabs voiceover.',
      },
    ],
    elevenLabsPrompt:
      'Deep, gravelly, restrained male cinematic narrator in his late 30s to 40s, dark fantasy movie trailer documentary tone. Cold, calculating, calm yet ominous delivery with crisp articulation and deliberate pauses between paragraphs. Never rushed, no upbeat commercial energy, subtle brooding tension.',
    elevenLabsSettings:
      'Model: Eleven Multilingual v2 (or Eleven v3) · Speed: 0.92 · Stability: 48% · Similarity: 75% · Style Exaggeration: 20%',
    cues: SLARK_PREDATOR_CUES,
    script: buildElevenLabsScript(SLARK_PREDATOR_CUES),
    recommendedTitle: 'They Thought They Lost a Prisoner… (Slark Lore) #Shorts',
    recommendedPlaylist: 'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts',
  },
  {
    indexLabel: '08',
    cut: 'night-stalker',
    shortLabel: 'Night Stalker',
    heading: 'Balanar — The Last Creature of the First Night (Night Stalker)',
    category: 'YouTube Short',
    aspect: 'vertical',
    specsLine: '1080 × 1920 px (9:16 Full HD Shorts) · 30 fps · 0:59.5 Burned Script + All 7 Voices · Peaks < -12 dB',
    baseFilename: 'calm-companion-night-stalker-balanar.mp4',
    posterSrc: '/assets/calm-companion-night-stalker-poster.jpg',
    exactBytes: 11265173,
    bedLabel: 'nocturnal abyssal wind & sub-bass score',
    hasEmbeddedVoice: true,
    voicePromptLabel: 'Replace / Re-Sync Night Stalker Voiceover',
    masteringTitle: '7-Scene Dark Fantasy Documentary (Burned Script + All 7 Voices Synced)',
    highlights: [
      {
        label: 'All 7 Uploaded Voices Mixed to Exact Scenes',
        detail:
          '01 First Night (0:00.5) through 07 Final Watcher (0:47.2) pre-mixed at -14 LUFS over a nocturnal abyssal wind & orchestral drone bed (-12.4 dB ceiling), ending on 1.4s of visual darkness.',
      },
      {
        label: 'Phrase-Locked Burned Script Subtitles (1080 × 1920)',
        detail:
          'Word-for-phrase serif Shorts captions timed to the exact speech pauses inside each of your 7 uploaded MP3 files with warm amber emphasis and zero HUD clutter.',
      },
      {
        label: 'Volumetric Moonlight & First Sunrise Arc',
        detail:
          'Seamless progression from prehistoric eternal darkness and golden sunrise contrast to Balanar unfolding his wings and gliding silently over the midnight village.',
      },
    ],
    elevenLabsPrompt:
      'Deep, gravelly, ominous dark-fantasy documentary male narrator in his 40s, slow measured IMAX trailer delivery with heavy cold gravitas and lingering pauses.',
    elevenLabsSettings:
      'Pre-Mixed with all 7 uploaded scenes · Burned-in phrase captions · Optional single-track re-sync supported',
    cues: NIGHT_STALKER_CUES,
    script: buildElevenLabsScript(NIGHT_STALKER_CUES),
    recommendedTitle: 'Before the Sun Ever Rose, Darkness Belonged to Him… (Night Stalker) #Shorts',
    recommendedPlaylist: 'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts',
  },
  {
    indexLabel: '09',
    cut: 'centaur-warrunner',
    shortLabel: 'Centaur Warrunner',
    heading: 'Bradwarden — The Centaur Warrunner of Omexe',
    category: 'YouTube Short',
    aspect: 'vertical',
    specsLine: '1080 × 1920 px (9:16 Full HD Shorts) · 30 fps · 1:06.8 Burned Script + All 7 Voices · Peaks < -12 dB',
    baseFilename: 'calm-companion-centaur-warrunner-bradwarden.mp4',
    posterSrc: '/assets/calm-companion-centaur-poster.jpg',
    exactBytes: 12907600,
    bedLabel: 'Druud war drums, desert wind & bronze horn score',
    hasEmbeddedVoice: true,
    voicePromptLabel: 'Replace / Re-Sync Centaur Warrunner Voiceover',
    masteringTitle: '7-Scene Druud & Omexe Dark Fantasy Documentary (All 7 Voices Synced)',
    highlights: [
      {
        label: 'All 7 Uploaded Voices Mixed to Exact Scenes',
        detail:
          'Scene 01 Hook (0:00.25) through Scene 07 Warrunner (0:51.60) pre-mixed at -14 LUFS over heavy Druud war drums, desert wind, and bronze horn resonance (-12.8 dB peak ceiling).',
      },
      {
        label: 'Phrase-Locked Burned Script Subtitles (1080 × 1920)',
        detail:
          'Consistent serif Shorts captions timed to every pause across your 7 uploaded MP3 files with warm amber emphasis and zero HUD or logo clutter.',
      },
      {
        label: 'Consistent Bradwarden & Great Belt Visual Arc',
        detail:
          'Follows the lone warrior in empty Druud stone tiers, clan courtyard sparring, crowded Omexe sunbeams, Great Belt coronation, cold empty silence, and sunset departure.',
      },
    ],
    elevenLabsPrompt:
      'Deep, weighty, battle-hardened male dark-fantasy narrator in his 40s, mythic arena documentary cadence with measured solemn gravitas and clean pauses between chapters.',
    elevenLabsSettings:
      'Pre-Mixed with all 7 uploaded scenes · Burned-in phrase captions · Optional single-track re-sync supported',
    cues: CENTAUR_CUES,
    script: buildElevenLabsScript(CENTAUR_CUES),
    recommendedTitle: 'What Happens When a Warrior Defeats Everyone… (Centaur Warrunner) #Shorts',
    recommendedPlaylist: 'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts',
  },
  {
    indexLabel: '10',
    cut: 'pudge',
    shortLabel: 'Pudge',
    heading: 'Pudge — The Butcher of the Endless Carnage',
    category: 'YouTube Short',
    aspect: 'vertical',
    specsLine: '1080 × 1920 px (9:16 Full HD Shorts) · 30 fps · 1:06.5 Burned Script + All 7 Voices · Peaks < -12 dB',
    baseFilename: 'calm-companion-pudge-endless-carnage.mp4',
    posterSrc: '/assets/calm-companion-pudge-poster.jpg',
    exactBytes: 12558864,
    bedLabel: 'nocturnal battlefield wind, iron scrape & sub-bass score',
    hasEmbeddedVoice: true,
    voicePromptLabel: 'Replace / Re-Sync Pudge Voiceover',
    masteringTitle: '7-Scene Fields of Endless Carnage Documentary (All 7 Voices Synced)',
    highlights: [
      {
        label: 'All 7 Uploaded Voices Mixed to Exact Scenes',
        detail:
          'Scene 01 Hook (0:00.25) through Scene 07 Legend (0:52.70) pre-mixed at -14 LUFS over cold mist wind, subtle whetstone blade honing, and -13.3 dB sub-bass ceiling.',
      },
      {
        label: 'Canonical Fields of Endless Carnage Lore',
        detail:
          'Strict official Pudge biography from the undecaying battlefields south of Quoidge and circling carrion birds to the butcher blades, hunger, and nocturnal fear.',
      },
      {
        label: 'Consistent Stitched Butcher Design (1080 × 1920)',
        detail:
          'Pale stitched weathered figure, green tuft, patched leather apron, iron chains, cleaver, and forged meat hook maintained cleanly with zero graphic gore or UI clutter.',
      },
    ],
    elevenLabsPrompt:
      'Low, grim, hushed gothic male documentary narrator in his late 30s to 40s, cold unsettling nocturnal delivery with unhurried dread and crisp lingering pauses between chapters.',
    elevenLabsSettings:
      'Pre-Mixed with all 7 uploaded scenes · Burned-in phrase captions · Optional single-track re-sync supported',
    cues: PUDGE_CUES,
    script: buildElevenLabsScript(PUDGE_CUES),
    recommendedTitle: 'A Battlefield Where Nothing Can Decay… (Pudge Lore) #Shorts',
    recommendedPlaylist: 'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts',
  },
  {
    indexLabel: '11',
    cut: 'enchantress',
    shortLabel: 'Enchantress',
    heading: 'Aiushtha — The Voice of the Forest (Enchantress)',
    category: 'YouTube Short',
    aspect: 'vertical',
    specsLine: '1080 × 1920 px (9:16 Full HD Shorts) · 30 fps · 1:08.5 Burned Script + All 7 Voices · Peaks < -12 dB',
    baseFilename: 'calm-companion-enchantress-aiushtha.mp4',
    posterSrc: '/assets/calm-companion-enchantress-poster.jpg',
    exactBytes: 10818119,
    bedLabel: 'enchanted forest breeze & pastoral score',
    hasEmbeddedVoice: true,
    voicePromptLabel: 'Replace / Re-Sync Enchantress Voiceover',
    masteringTitle: '7-Scene Guardian of Nature Mini-Documentary (All 7 Voices Synced)',
    highlights: [
      {
        label: 'All 7 Uploaded Voices Mixed to Exact Scenes',
        detail:
          'Scene 01 Hook (0:00.30) through Scene 07 Enchantress (0:56.30) pre-mixed at -14 LUFS over soft woodland wind and pastoral fantasy harmony (-12.8 dB peak ceiling).',
      },
      {
        label: 'Canonical Aiushtha Design & Clean 9:16 Framing',
        detail:
          'Consistent auburn braided hair, pink floral wreath, pointed deer ears, green leaf bodice, spotted fawn body, and golden spear across every scene with zero logos or HUD clutter.',
      },
      {
        label: 'Phrase-Locked Burned Script Subtitles (1080 × 1920)',
        detail:
          'Word-for-phrase serif Shorts captions timed to exact breaths across all 7 ElevenLabs MP3 files inside the safe zone.',
      },
    ],
    elevenLabsPrompt:
      'Warm, expressive, gently uplifting cinematic storyteller in her 30s to 40s (or gentle documentary narrator), blending forest wonder in the opening, tender sorrow for lost woodland homes in the middle, and radiant hopeful inspiration at the finale.',
    elevenLabsSettings:
      'Pre-Mixed with all 7 uploaded scenes · Burned-in phrase captions · Optional single-track re-sync supported',
    cues: ENCHANTRESS_CUES,
    script: buildElevenLabsScript(ENCHANTRESS_CUES),
    recommendedTitle: 'What If the Forest Could Speak… (Enchantress Lore) #Shorts',
    recommendedPlaylist: 'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts',
  },
];

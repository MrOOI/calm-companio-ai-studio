import type { Timeline, Word } from './types';

const AMBER = '&H0068B9E8&';

function time(sec: number): string {
  const cs = Math.max(0, Math.round(sec * 100));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(cs / 360000)}:${pad(Math.floor(cs / 6000) % 60)}:${pad(Math.floor(cs / 100) % 60)}.${pad(cs % 100)}`;
}

const clean = (text: string) => text.replace(/[{}\\]/g, '').toUpperCase();

/** Groups words into short phrases that never cross a scene or a sentence. */
export function groupWords(words: Word[]): Word[][] {
  const groups: Word[][] = [];
  for (const word of words) {
    const group = groups[groups.length - 1];
    const prev = group?.[group.length - 1];
    const length = group ? group.reduce((n, w) => n + w.text.length + 1, 0) + word.text.length : 0;
    if (!prev || prev.scene !== word.scene || group.length >= 4 || length > 24 || /[.,!?;:…—]["”’]?$/.test(prev.text)) {
      groups.push([word]);
    } else {
      group.push(word);
    }
  }
  return groups;
}

export function buildAss(timeline: Timeline, hookText: string, hookEndSec: number): string {
  const lines = [`Dialogue: 2,${time(0)},${time(hookEndSec)},Hook,,0,0,0,,{\\fad(0,150)}${clean(hookText)}`];
  const groups = groupWords(timeline.words);
  groups.forEach((group, g) => {
    const nextStart = groups[g + 1]?.[0].start ?? Infinity;
    const groupEnd = Math.min(nextStart, group[group.length - 1].end + 0.25);
    group.forEach((word, i) => {
      const text = group.map((w, k) => (k === i ? `{\\c${AMBER}}${clean(w.text)}{\\r}` : clean(w.text))).join(' ');
      lines.push(`Dialogue: 1,${time(word.start)},${time(group[i + 1]?.start ?? groupEnd)},Sub,,0,0,0,,${text}`);
    });
  });
  return `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Georgia,74,&H00ECEFE6,&H00ECEFE6,&H00060B09,&H80000000,1,0,0,0,100,100,1,0,1,6,3,2,110,150,560,1
Style: Hook,Georgia,128,&H00ECEFE6,&H00ECEFE6,&H00060B09,&H80000000,1,0,0,0,100,100,2,0,1,8,5,8,90,90,340,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${lines.join('\n')}
`;
}

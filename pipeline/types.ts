import type { HookArchetypeId, LoreHeroId } from '../src/utils/viralGrowthKit';

export interface Topic { hero: LoreHeroId; angle: HookArchetypeId }

export interface SceneScript {
  narration: string;
  image: string;
  showsHero: boolean;
}

export interface VideoScript {
  title: string;
  description: string;
  tags: string[];
  pinnedComment: string;
  hookText: string;
  scenes: SceneScript[];
}

export interface Word { text: string; start: number; end: number; scene: number }

export interface Timeline {
  /** Seconds cut from the start of the recording. */
  trimSec: number;
  tempo: number;
  totalFrames: number;
  words: Word[];
  /** First frame of each scene, plus the end frame. */
  sceneFrames: number[];
}

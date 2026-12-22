export interface Topic { heroId: number; hero: string; slug: string; createdAt: string }

export interface HeroProfile { lore: string; look: string; palette: string }

export interface Hook { style: string; spoken: string; onScreen: string; promise: string; score: number; why: string }

/** What earlier videos teach the next one. */
export interface ChannelMemory { recent: string[]; results: string[]; rejections: string[] }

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

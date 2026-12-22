/** How the Dota Mythos channel should look. Edit this file, then run: npm run channel */

export interface VideoPlan {
  title?: string;
  tags: string[];
  /** Exact text to replace in the description; empty text removes it. */
  fix?: Array<[from: string, to: string]>;
}

const tags = (...own: string[]) => [...own, 'dota 2 lore', 'dota 2 story', 'dota 2 heroes', 'dota mythos', 'dark fantasy'];

export const CHANNEL_PLAN = {
  banner: 'public/assets/brand/youtube-banner.jpg',

  description: `Every Dota 2 hero has a story the game never tells you.

A prisoner who escaped where no one else could. A butcher on a field where nothing rots. A marksman exiled for a perfect shot.

Dota Mythos tells these stories in about 30 seconds, based on official Dota 2 lore. You don't need to play Dota to enjoy them.

New story every day. Subscribe, and comment which hero should be next.`,

  descriptionRu: `У каждого героя Dota 2 есть история, о которой игра молчит.

Узник, сбежавший оттуда, откуда не выбирался никто. Мясник на поле, где ничто не гниёт. Стрелок, изгнанный за идеальный выстрел.

Dota Mythos рассказывает эти истории примерно за 30 секунд, опираясь на официальный лор Dota 2. Играть в Dota для этого не нужно.

Новая история каждый день. Подпишитесь и напишите в комментариях, о каком герое рассказать дальше.`,

  keywords: [
    'dota 2', 'dota 2 lore', 'dota 2 story', 'dota 2 heroes', 'dota lore', 'dota mythos',
    'dota 2 shorts', 'hero origins', 'dark fantasy', 'fantasy lore', 'gaming lore',
  ],

  playlists: {
    'PLbK-l9BD6rBM': {
      // Two published descriptions already point to a playlist with this name.
      title: 'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts',
      description: 'The dark history behind Dota 2 heroes, based on official lore. One short story each. New stories every day.',
    },
    'PLeGe1F286kFs': { privacy: 'private' },
  } as Record<string, { title?: string; description?: string; privacy?: string }>,

  /** Night Stalker, Slark and Bristleback keep their titles. */
  videos: {
    AGiN7erTGsk: { title: 'She Hears What the Forest Is Begging For | Dota 2 Lore', tags: tags('enchantress', 'enchantress lore', 'aiushtha') },
    bss5VriwLHk: { title: 'The Battlefield Where Nothing Can Rot | Dota 2 Lore', tags: tags('pudge', 'pudge lore', 'the butcher') },
    'qcIw-JKZnFA': {
      title: 'He Beat Everyone. Then He Felt Nothing | Dota 2 Lore',
      tags: tags('centaur warrunner', 'centaur warrunner lore', 'bradwarden'),
      fix: [['radwarden conquered', 'Bradwarden conquered']],
    },
    ZMUdcmDmyjQ: {
      tags: tags('night stalker', 'night stalker lore', 'balanar'),
      fix: [['**Would you survive a world ruled by Night Stalker?**', 'Would you survive a world ruled by Night Stalker?']],
    },
    Mw6rtn4AVPk: { tags: tags('slark', 'slark lore', 'dark reef') },
    R6Ci9NA7KFw: { title: 'Sunlight Hurts Him. He Hunts Thieves Anyway | Dota 2 Lore', tags: tags('slardar', 'slardar lore', 'slithereen') },
    'C-Y_wgBdwmU': { tags: tags('bristleback', 'bristleback lore', 'rigwarl') },
  } as Record<string, VideoPlan>,
};

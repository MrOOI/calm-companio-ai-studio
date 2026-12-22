export interface ChannelLink {
  title: string;
  url: string;
}

export interface PlaylistSettings {
  visibility: 'Public' | 'Unlisted' | 'Private';
  ordering: string;
  addNewVideosToTop: boolean;
  officialSeriesPlaylist: boolean;
  allowEmbedding: boolean;
  allowCollaborators: boolean;
  midRollAds: string;
}

export interface PlaylistSpec {
  id: string;
  title: string;
  description: string;
  focus: string;
  recommendedCount: string;
  settings: PlaylistSettings;
}

export interface VideoPreviewItem {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  views: string;
  publishedAgo: string;
  playlist: string;
  imageUrl: string;
}

export interface ChecklistItem {
  id: string;
  step: string;
  section: string;
  detail: string;
}

export interface ChannelConfig {
  channelName: string;
  handle: string;
  tagline: string;
  pillars: string;
  aboutDescription: string;
  contactEmail: string;
  country: string;
  channelKeywords: string[];
  madeForKids: 'no' | 'yes';
  automaticCaptions: boolean;
  allowClips: boolean;
  commentModeration: 'hold_inappropriate' | 'hold_all' | 'allow_all';
  watermarkTiming: 'entire_video' | 'end_of_video' | 'custom_start';
  links: ChannelLink[];
  trailerTitle: string;
  returningVideoTitle: string;
  homeSections: string[];
  uploadCategory: string;
  uploadVisibility: 'Unlisted' | 'Public' | 'Private';
  uploadLicense: string;
  defaultVideoTitleTemplate: string;
  defaultVideoDescription: string;
  defaultVideoTags: string[];
}

export interface ValidationIssue {
  field: keyof ChannelConfig | 'general';
  message: string;
}

export const GENERATED_IMAGES = {
  bannerScene: '/src/assets/images/mythos_banner_scene_1797329375192.jpg',
  slarkPrison: '/src/assets/images/mythos_thumb_slark_1797329374970.jpg',
  pudgeBattlefield: '/src/assets/images/mythos_thumb_pudge_1797329377954.jpg',
  aiushthaForest: '/src/assets/images/mythos_thumb_aiushtha_1797329377092.jpg',
  userReference: '/src/assets/images/mythos_banner_scene_1797329375192.jpg',
} as const;

export const DEFAULT_CHANNEL_CONFIG: ChannelConfig = {
  channelName: 'Dota Mythos',
  handle: '@DotaMythos',
  tagline: 'The Dark History Behind Every Hero.',
  pillars: 'DAILY LORE SHORTS · 32S SECRETS · CANONICAL DOTA 2',
  aboutDescription: `Before the Ancients ever clashed, every hero survived a curse, prison, or betrayal nobody talks about.

Welcome to Dota Mythos — daily 32-second dark-fantasy lore Shorts uncovering the untold truths hidden inside official Dota 2 hero biographies.

One Point of View. One Daily Format:
• 0:00–0:02.5 — Cold mystery hook with zero filler
• 0:02.5–0:25 — Rapid dark-fantasy lore escalation
• 0:25–0:32 — Hero reveal & seamless loop bridge

New Dota 2 Hero Lore Short every single day at 16:30 UTC.
Comment which hero's dark origin should be uncovered tomorrow.`,
  contactEmail: 'lore@dotamythos.studio',
  country: 'United States',
  channelKeywords: [
    'dota 2 lore',
    'dota 2 shorts',
    'dota 2 story',
    'dota mythos',
    'dota 2 hero origins',
    'dota 2 explained',
    'dark fantasy lore',
    'pudge lore dota 2',
    'slark dark reef',
    'night stalker balanar lore',
    'dota 2 secrets',
    'dota 2 cinematic',
  ],
  madeForKids: 'no',
  automaticCaptions: true,
  allowClips: true,
  commentModeration: 'hold_inappropriate',
  watermarkTiming: 'entire_video',
  links: [
    { title: 'Daily Hero Lore Shorts', url: 'https://youtube.com/@DotaMythos/shorts' },
    { title: 'Forgotten Origins Series', url: 'https://youtube.com/@DotaMythos/playlists' },
    { title: 'Request Next Hero', url: 'https://youtube.com/@DotaMythos/community' },
  ],
  trailerTitle: '10,000 Locked In. Only ONE Escaped Dark Reef — Slark Lore #shorts',
  returningVideoTitle: 'Why Nothing Can Rot on the Fields of Endless Carnage — Pudge #shorts',
  homeSections: [
    'Shorts',
    'Dota 2 Forgotten Legends — Dark Fantasy Lore',
    'Dota 2 Heroes: Sad Beginnings & Hidden Origins',
    'Cursed Battlefields & Deep Abyss Vaults',
    'Primeval Forests & Monsters Before Dawn',
  ],
  uploadCategory: 'Gaming',
  uploadVisibility: 'Public',
  uploadLicense: 'Standard YouTube License',
  defaultVideoTitleTemplate: '[Shock Hook / Mystery] — [Hero Name] Lore #shorts',
  defaultVideoDescription: `One rule broken. One forgotten dark origin in official Dota 2 lore.

Daily 32-second dark-fantasy hero secrets — subscribe so you never miss tomorrow's hero.
Which hero should we uncover next? Most-liked comment wins tomorrow's episode.

#dota2 #dota2lore #shorts`,
  defaultVideoTags: [
    'dota 2',
    'dota 2 lore',
    'dota 2 shorts',
    'dota 2 story',
    'dota 2 hero lore',
    'dota mythos',
    'dota 2 secrets',
    'gaming lore',
    'dark fantasy',
    'dota 2 cinematic',
  ],
};

export const RECOMMENDED_PLAYLISTS: PlaylistSpec[] = [
  {
    id: 'dota2-forgotten-legends',
    title: 'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts',
    description: `Daily 32-second dark-fantasy mini-documentaries exploring ancient abyssal prisons, monsters from before the first dawn, and cursed battlefields of Dota 2.

Official Dota 2 lore only — built with 0–2s scroll-stopper hooks and seamless loop endings.`,
    focus: '9:16 Vertical Daily Shorts · 29–35s · High Retention Loop',
    recommendedCount: 'Core Daily Flagship Series',
    settings: {
      visibility: 'Public',
      ordering: 'Date added (newest first)',
      addNewVideosToTop: true,
      officialSeriesPlaylist: true,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Disabled (Short-form uninterrupted story)',
    },
  },
  {
    id: 'dota2-heroes-sad-beginnings',
    title: 'Dota 2 Heroes: Sad Beginnings & Hidden Origins',
    description: `Every monster carried a hidden scar before anyone feared their name.

Step into each hero's brutal turning point without hearing their name—until the final reveal at 0:25.`,
    focus: '9:16 Vertical Shorts · Mystery Identity Reveal',
    recommendedCount: 'Pudge, Bristleback & Centaur Ready',
    settings: {
      visibility: 'Public',
      ordering: 'Manual (Strongest hook episodes first)',
      addNewVideosToTop: true,
      officialSeriesPlaylist: true,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Disabled (Short-form uninterrupted story)',
    },
  },
  {
    id: 'cursed-vaults-deep-abyss',
    title: 'Cursed Prisons & Deep Ocean Vaults',
    description: `Dark Reef Penitentiary, the sunken Slithereen cities, and the prisoners who survived crushing ocean depths.`,
    focus: 'Slark & Slardar Lore Arc · Dark Underwater Fantasy',
    recommendedCount: 'Slark (2 cuts) & Slardar Ready',
    settings: {
      visibility: 'Public',
      ordering: 'Manual (Slardar Guard -> Slark Escape)',
      addNewVideosToTop: false,
      officialSeriesPlaylist: true,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Disabled (Short-form uninterrupted story)',
    },
  },
  {
    id: 'first-night-and-forest-spirits',
    title: 'Monsters Before Dawn & Living Forests',
    description: `From Balanar surviving the first sunrise to Aiushtha answering the cries of burning woodland spirits.`,
    focus: 'Night Stalker & Enchantress Lore Arc',
    recommendedCount: 'Night Stalker & Enchantress Ready',
    settings: {
      visibility: 'Public',
      ordering: 'Date added (newest first)',
      addNewVideosToTop: true,
      officialSeriesPlaylist: false,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Disabled (Short-form uninterrupted story)',
    },
  },
];

export const SAMPLE_VIDEOS: VideoPreviewItem[] = [
  {
    id: 'v1',
    title: 'Why Nothing Decays on the Fields of Carnage — Pudge #shorts',
    subtitle: 'FIELDS OF ENDLESS CARNAGE · CURSE-TO-REVEAL',
    duration: '0:32',
    views: '42K views',
    publishedAgo: '1 day ago',
    playlist: 'Dota 2 Heroes: Sad Beginnings & Hidden Origins',
    imageUrl: GENERATED_IMAGES.pudgeBattlefield,
  },
  {
    id: 'v2',
    title: '10,000 Locked In. Only ONE Escaped Dark Reef — Slark #shorts',
    subtitle: 'DARK REEF PRISON · ONLY SURVIVOR HOOK',
    duration: '0:31',
    views: '118K views',
    publishedAgo: '2 days ago',
    playlist: 'Cursed Prisons & Deep Ocean Vaults',
    imageUrl: GENERATED_IMAGES.slarkPrison,
  },
  {
    id: 'v3',
    title: 'Why Only Enchantress Hears the Dying Forest — Aiushtha #shorts',
    subtitle: 'PRIMEVAL WOODS · INNOCENT MASK DECEPTION',
    duration: '0:33',
    views: '29K views',
    publishedAgo: '3 days ago',
    playlist: 'Monsters Before Dawn & Living Forests',
    imageUrl: GENERATED_IMAGES.aiushthaForest,
  },
  {
    id: 'v4',
    title: 'The First Sunrise Killed Them All — Except Balanar #shorts',
    subtitle: 'THE FIRST NIGHT · LAST SURVIVOR',
    duration: '0:32',
    views: '64K views',
    publishedAgo: '4 days ago',
    playlist: 'Monsters Before Dawn & Living Forests',
    imageUrl: '/assets/calm-companion-night-stalker-poster.jpg',
  },
  {
    id: 'v5',
    title: 'The Warrior Who Emptied Druud’s Arena — Centaur Lore #shorts',
    subtitle: 'ARENA OF DRUUD · CURSE OF VICTORY',
    duration: '0:31',
    views: '38K views',
    publishedAgo: '5 days ago',
    playlist: 'Dota 2 Heroes: Sad Beginnings & Hidden Origins',
    imageUrl: '/assets/calm-companion-centaur-poster.jpg',
  },
  {
    id: 'v6',
    title: 'Left for Dead Outside a Slom Tavern — Bristleback #shorts',
    subtitle: 'BORDERS OF SLOM · FORGOTTEN SCAR',
    duration: '0:34',
    views: '51K views',
    publishedAgo: '6 days ago',
    playlist: 'Dota 2 Heroes: Sad Beginnings & Hidden Origins',
    imageUrl: '/assets/calm-companion-sad-beginnings-bristleback-poster.jpg',
  },
];

export const SETUP_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-niche-reset',
    step: 'Unlist Off-Niche Sleep/Christmas Videos from Public Feed',
    section: 'Content → Visibility',
    detail: 'Stop mixing sleep cabin listeners with Dota 2 viewers so Shorts test batches reach 100% gamers instead of swiping away in < 1s.',
  },
  {
    id: 'chk-basic-info',
    step: 'Rebrand Name, Handle (@DotaMythos) & Single-POV Bio',
    section: 'Customization → Basic info',
    detail: 'Update your channel name to Dota Mythos, handle @DotaMythos, and single-sentence daily promise.',
  },
  {
    id: 'chk-avatar-banner',
    step: 'Upload Obsidian & Gold Crest Avatar + Ruined Bastion Banner',
    section: 'Customization → Branding',
    detail: 'Download the new 800×800 Avatar and 2560×1440 Banner from Brand Files so your profile screams dark-fantasy gaming lore.',
  },
  {
    id: 'chk-keywords',
    step: 'Replace Channel Keywords & Switch Category to Gaming',
    section: 'Settings → Channel & Upload defaults',
    detail: 'Remove all meditation/sleep tags; paste Dota 2 lore keywords and set default category to Gaming (Dota 2).',
  },
  {
    id: 'chk-daily-hook',
    step: 'Apply the 0–2.5s Scroll-Stopper Hook on Today’s Short',
    section: 'Growth & Hooks Lab',
    detail: 'Lead with bold center-safe 3-word text and a curiosity contradiction before second 2.0—never start with slow wide scenery.',
  },
  {
    id: 'chk-loop-pin',
    step: 'Publish Daily at 16:30 UTC & Pin Hero Poll Comment',
    section: 'Daily Launch Routine',
    detail: 'Keep runtime 29–35s with a seamless loop bridge at 0:30, then immediately pin "Which hero should we expose tomorrow?" to spike comment velocity.',
  },
];

export function calculateTagCharCount(tags: string[]): number {
  const cleaned = tags.map((t) => t.trim()).filter(Boolean);
  if (cleaned.length === 0) return 0;
  return cleaned.join(',').length;
}

export function normalizeHandle(input: string): string {
  const stripped = input.trim().replace(/^@+/, '').replace(/[^A-Za-z0-9._-]/g, '');
  return `@${stripped}`;
}

export function validateChannelConfig(config: ChannelConfig): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const trimmedName = config.channelName.trim();
  if (trimmedName.length === 0) {
    issues.push({ field: 'channelName', message: 'Channel name cannot be empty.' });
  } else if (trimmedName.length > 100) {
    issues.push({ field: 'channelName', message: 'Channel name must be 100 characters or fewer.' });
  }

  const handlePattern = /^@[A-Za-z0-9._-]{3,30}$/;
  if (!handlePattern.test(config.handle.trim())) {
    issues.push({
      field: 'handle',
      message: 'Handle must start with @ and contain 3–30 letters, numbers, dots, underscores, or hyphens.',
    });
  }

  if (config.aboutDescription.length > 1000) {
    issues.push({
      field: 'aboutDescription',
      message: `Channel description is ${config.aboutDescription.length}/1000 characters.`,
    });
  }

  const kwLength = calculateTagCharCount(config.channelKeywords);
  if (kwLength > 500) {
    issues.push({
      field: 'channelKeywords',
      message: `Channel keywords total ${kwLength}/500 characters.`,
    });
  }

  if (config.defaultVideoDescription.length > 5000) {
    issues.push({
      field: 'defaultVideoDescription',
      message: `Default video description is ${config.defaultVideoDescription.length}/5000 characters.`,
    });
  }

  const tagLength = calculateTagCharCount(config.defaultVideoTags);
  if (tagLength > 500) {
    issues.push({
      field: 'defaultVideoTags',
      message: `Default video tags total ${tagLength}/500 characters.`,
    });
  }

  return issues;
}

export function formatYouTubeSettingsDocument(config: ChannelConfig): string {
  const keywordsStr = config.channelKeywords.join(', ');
  const tagsStr = config.defaultVideoTags.join(', ');

  return [
    `====================================================================`,
    `DOTA MYTHOS — SINGLE-POV YOUTUBE SHORTS CHANNEL & GROWTH BLUEPRINT`,
    `====================================================================`,
    ``,
    `[1] BRAND IDENTITY (SINGLE POINT OF VIEW)`,
    `Channel Name:        ${config.channelName}`,
    `Handle:              ${config.handle}`,
    `Tagline:             ${config.tagline}`,
    `Content Pillars:     ${config.pillars}`,
    `Primary Palette:     Obsidian Charcoal (#0A0B0E / #12141A)`,
    `Secondary Palette:   Ancient Tarnished Gold (#E2B76E / #F3EDE2)`,
    `Display Font:        Cinzel`,
    `UI & Body Font:      Plus Jakarta Sans`,
    ``,
    `[2] YOUTUBE STUDIO -> CUSTOMIZATION -> BRANDING`,
    `Profile Picture:     800 x 800 px PNG (Circular safe center)`,
    `Banner Image:        2560 x 1440 px PNG (Safe text area: 1546 x 423 px)`,
    `Video Watermark:     150 x 150 px PNG (Display time: ${config.watermarkTiming.replace(/_/g, ' ')})`,
    ``,
    `[3] YOUTUBE STUDIO -> CUSTOMIZATION -> BASIC INFO`,
    `Description (${config.aboutDescription.length}/1000 chars):`,
    `${config.aboutDescription}`,
    ``,
    `Contact Email:       ${config.contactEmail}`,
    `Links:`,
    ...config.links.map((l, i) => `  ${i + 1}. ${l.title}: ${l.url}`),
    ``,
    `[4] YOUTUBE STUDIO -> CUSTOMIZATION -> LAYOUT`,
    `Channel Trailer (New Visitors): ${config.trailerTitle}`,
    `Featured Video (Returning):     ${config.returningVideoTitle}`,
    `Home Tab Sections:`,
    ...config.homeSections.map((s, i) => `  ${i + 1}. ${s}`),
    ``,
    `[5] YOUTUBE STUDIO -> SETTINGS -> CHANNEL`,
    `Country of Residence: ${config.country}`,
    `Channel Keywords (${calculateTagCharCount(config.channelKeywords)}/500 chars):`,
    `${keywordsStr}`,
    `Made for Kids:        ${config.madeForKids === 'no' ? 'No, set this channel as not made for kids' : 'Yes'}`,
    `Automatic Captions:   ${config.automaticCaptions ? 'Enabled' : 'Disabled'}`,
    `Allow Clips:          ${config.allowClips ? 'Enabled' : 'Disabled'}`,
    `Comments:             ${config.commentModeration}`,
    ``,
    `[6] YOUTUBE STUDIO -> SETTINGS -> UPLOAD DEFAULTS`,
    `Category:             ${config.uploadCategory}`,
    `Default Visibility:   ${config.uploadVisibility}`,
    `License:              ${config.uploadLicense}`,
    `Title Formula:        ${config.defaultVideoTitleTemplate}`,
    ``,
    `Default Description:`,
    `${config.defaultVideoDescription}`,
    ``,
    `Default Tags (${calculateTagCharCount(config.defaultVideoTags)}/500 chars):`,
    `${tagsStr}`,
    ``,
    `[7] DOTA 2 LORE SERIES PLAYLISTS & YOUTUBE SETTINGS`,
    ...RECOMMENDED_PLAYLISTS.flatMap((pl, i) => [
      `${i + 1}. ${pl.title} (${pl.focus})`,
      `   Description: ${pl.description.replace(/\n+/g, ' ')}`,
      `   Settings: Visibility=${pl.settings.visibility} | Ordering=${pl.settings.ordering} | Official Series=${pl.settings.officialSeriesPlaylist ? 'Yes' : 'No'} | Add to Top=${pl.settings.addNewVideosToTop ? 'Yes' : 'No'} | Embed=${pl.settings.allowEmbedding ? 'Yes' : 'No'} | Mid-Rolls=${pl.settings.midRollAds}`,
    ]),
  ].join('\n');
}

export const YOUTUBE_UPLOAD_LIMITS = {
  bannerMaxBytes: 5_500_000,
  avatarMaxBytes: 3_800_000,
  thumbnailMaxBytes: 1_900_000,
  watermarkMaxBytes: 950_000,
} as const;

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function getJpegQualityLadder(): number[] {
  return [0.94, 0.9, 0.85, 0.8, 0.74, 0.68];
}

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
  bannerScene: '/src/assets/images/calm_companion_banner_scene_1795763017002.jpg',
  sleepCabin: '/src/assets/images/calm_companion_thumb_sleep_1795763017760.jpg',
  forestRain: '/src/assets/images/calm_companion_thumb_rain_1795763018367.jpg',
  stillLake: '/src/assets/images/calm_companion_thumb_peace_1795763018116.jpg',
  userReference: '/assets/aistudio/image_c2b96127.png',
} as const;

export const DEFAULT_CHANNEL_CONFIG: ChannelConfig = {
  channelName: 'Calm Companion',
  handle: '@CalmCompanion',
  tagline: 'Your peaceful place to unwind.',
  pillars: 'SLEEP · RELAX · RECHARGE',
  aboutDescription: `Welcome to Calm Companion — your peaceful place to unwind.

Here you will find guided meditations, soothing soundscapes, cozy night cabins, and gentle stress relief sessions crafted to help you quiet a busy mind and return to inner peace.

Whether you are winding down for deep sleep, pausing for a calm breath during a stressful day, or seeking mindful stillness through guided meditation, you are always welcome here.

What you will find on this channel:
• Guided Meditations for Anxiety & Stress Relief
• Deep Sleep Ambience & Starry Cabin Nights
• Inner Peace Reflections & Breathwork Pauses
• Screen-Friendly Dark Visuals with Zero Mid-Roll Interruptions

New peaceful sanctuary videos every Tuesday and Friday evening.
Breathe slow. Let go of today. You are safe to unwind.`,
  contactEmail: 'hello@calmcompanion.studio',
  country: 'United States',
  channelKeywords: [
    'inner peace',
    'guided meditation',
    'stress relief',
    'calm companion',
    'anxiety relief meditation',
    'deep sleep ambience',
    'cozy cabin night',
    'mindfulness for stress',
    'nervous system reset',
    'relaxing rain sounds',
    'sleep meditation',
    'evening unwind',
  ],
  madeForKids: 'no',
  automaticCaptions: true,
  allowClips: true,
  commentModeration: 'hold_inappropriate',
  watermarkTiming: 'entire_video',
  links: [
    { title: 'Evening Sleep Playlist', url: 'https://youtube.com/@CalmCompanion/playlists' },
    { title: 'Spotify Calm Audio', url: 'https://open.spotify.com' },
    { title: 'Instagram', url: 'https://instagram.com' },
  ],
  trailerTitle: 'Welcome to Calm Companion — A Quiet Sanctuary for Inner Peace (3 Min)',
  returningVideoTitle: 'Snowfall Outside a Warm Forest Cabin — 8 Hours Deep Sleep & Inner Calm',
  homeSections: [
    'For you',
    'Cozy Rainy Cabins & Fireplace Ambience',
    'Deep Sleep & Snowy Night Cabins',
    'Inner Peace & Quiet Reflection',
    'Gentle Rain & Forest Sanctuary',
  ],
  uploadCategory: 'People & Blogs',
  uploadVisibility: 'Unlisted',
  uploadLicense: 'Standard YouTube License',
  defaultVideoTitleTemplate: '[Scene / Mood] — [Duration] for Inner Peace & Deep Sleep',
  defaultVideoDescription: `Take a slow breath and settle in. Welcome back to Calm Companion — your peaceful place to unwind.

This session is designed with soft warm lighting, gentle natural acoustics, and zero mid-roll ads so your rest and inner peace remain uninterrupted.

Best experienced:
• With screen brightness dimmed for evening wind-down
• Using warm headphones or low-volume bedside speakers
• Paired with 4-7-8 breathing for the first two minutes

Chapters:
00:00:00 Settling In & Gentle Breathing
00:05:00 Deep Cabin Stillness
02:00:00 Steady Midnight Ambience
06:00:00 Soft Dawn Transition

Explore more sanctuaries:
• Deep Sleep & Snowy Cabins: https://youtube.com/@CalmCompanion/playlists
• Inner Peace & Quiet Reflection: https://youtube.com/@CalmCompanion/playlists

#CalmCompanion #InnerPeace #DeepSleep #SleepAmbience #Relaxation`,
  defaultVideoTags: [
    'calm companion',
    'inner peace',
    'sleep ambience',
    'cozy cabin sleep',
    'relaxing sounds for sleep',
    'mindful rest',
    'anxiety relief',
    'peaceful evening',
    'no midroll ads sleep',
    'forest night ambience',
  ],
};

export const RECOMMENDED_PLAYLISTS: PlaylistSpec[] = [
  {
    id: 'cozy-rainy-cabins-fireplace',
    title: 'Cozy Rainy Cabins & Fireplace Ambience',
    description: `Step inside a warm wooden cabin while steady mountain rain falls outside the window and soft hearth firelight glows beside you.

Crafted for deep evening relaxation, stress relief, reading, and uninterrupted sleep with smoothed transitions, gentle acoustics, and zero mid-roll ads.

New rainy cabin sanctuaries added weekly — save this playlist for effortless night-after-night calm.`,
    focus: 'Rainy Cabin & Hearth · 2–60+ Mins · Zero Mid-Rolls',
    recommendedCount: 'Start with Cozy Cabin Welcome + 10-Min Loop',
    settings: {
      visibility: 'Public',
      ordering: 'Manual (Pin 2-min welcome first, then longest loops)',
      addNewVideosToTop: false,
      officialSeriesPlaylist: true,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Disabled (Pre-roll only once monetized)',
    },
  },
  {
    id: 'deep-sleep-cabins',
    title: 'Deep Sleep & Snowy Night Cabins',
    description:
      'Long-form 8-hour winter cabin nights, crackling hearth warmth, and quiet starry skies crafted for uninterrupted sleep.',
    focus: 'Sleep · 3–8 Hours · Zero Mid-Rolls',
    recommendedCount: 'Start with 4 videos',
    settings: {
      visibility: 'Public',
      ordering: 'Manual (Longest 8-hour sessions first)',
      addNewVideosToTop: true,
      officialSeriesPlaylist: true,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Disabled (Pre-roll only once monetized)',
    },
  },
  {
    id: 'inner-peace-reflection',
    title: 'Inner Peace & Quiet Reflection',
    description:
      'Gentle 15 to 45 minute stillness sessions, slow breathing prompts, and serene lakeside visuals to calm an anxious mind.',
    focus: 'Inner Peace · 15–45 Mins · Guided & Ambient',
    recommendedCount: 'Start with 4 videos',
    settings: {
      visibility: 'Public',
      ordering: 'Date added (newest first)',
      addNewVideosToTop: true,
      officialSeriesPlaylist: false,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Disabled (Pre-roll only once monetized)',
    },
  },
  {
    id: 'rain-forest-sanctuary',
    title: 'Gentle Rain & Forest Sanctuary',
    description:
      'Covered cedar porch rainfall, misty evergreen woods, and soft lantern ambience for reading, journaling, and calm focus.',
    focus: 'Relax · 1–3 Hours · Acoustic Rain',
    recommendedCount: 'Start with 3 videos',
    settings: {
      visibility: 'Public',
      ordering: 'Date added (newest first)',
      addNewVideosToTop: true,
      officialSeriesPlaylist: true,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Disabled (Pre-roll only once monetized)',
    },
  },
  {
    id: 'morning-reset',
    title: 'Morning Calm & Nervous System Reset',
    description:
      'Soft sunrise light and warm acoustic drones to begin your morning gently without rush or overwhelm.',
    focus: 'Recharge · 10–20 Mins · Morning Ritual',
    recommendedCount: 'Start with 3 videos',
    settings: {
      visibility: 'Public',
      ordering: 'Date added (newest first)',
      addNewVideosToTop: true,
      officialSeriesPlaylist: false,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Pre-roll only',
    },
  },
  {
    id: 'peaceful-christmas-memories',
    title: 'Peaceful Christmas Memories & Holiday Calm',
    description: `Nostalgic Christmas music box melodies, warm glowing lamps, and quiet holiday stillness to help you slow down and remember peaceful winter days.

Gentle acoustic pacing, soft golden light, and zero sudden volume spikes or mid-roll ads.`,
    focus: 'Holiday Peace · 2–30 Mins · Zero Mid-Rolls',
    recommendedCount: 'Start with Peaceful Christmas Memories (2 Min)',
    settings: {
      visibility: 'Public',
      ordering: 'Date added (newest first)',
      addNewVideosToTop: true,
      officialSeriesPlaylist: true,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Disabled (Pre-roll only once monetized)',
    },
  },
  {
    id: 'dota2-heroes-sad-beginnings',
    title: 'Dota 2 Heroes: Sad Beginnings & Hidden Origins',
    description: `Every legend carried a quiet scar before anyone knew their name.

In this 2D realistic short story series, step into each hero's painful past without knowing who they are—until the final reveal at the end of the video.

Episode 01 begins in a rain-soaked tavern on the borders of Slom with a beaten brawler who refused to break.`,
    focus: '9:16 Vertical HD Shorts · 2–3 Mins · Mystery Reveal',
    recommendedCount: 'Episode 01: Bristleback (Rigwarl) Ready',
    settings: {
      visibility: 'Public',
      ordering: 'Manual (Episode 01 onward in story order)',
      addNewVideosToTop: false,
      officialSeriesPlaylist: true,
      allowEmbedding: true,
      allowCollaborators: false,
      midRollAds: 'Disabled (Short-form uninterrupted story)',
    },
  },
  {
    id: 'dota2-forgotten-legends',
    title: 'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts',
    description: `Cinematic 9:16 mini-documentaries exploring the ancient worlds, dark prisons, and forgotten legends of Dota 2.

Featuring official Dota 2 lore, dark-fantasy visual storytelling, and immersive underwater sound design—including Slardar, Guardian of the Deep, and Slark, the only prisoner who escaped Dark Reef.`,
    focus: '9:16 Vertical HD Shorts · 45–60s · Dark Fantasy Lore',
    recommendedCount: 'Ep. 01 Slardar & Ep. 02 Slark (Dark Reef) Ready',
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
];

export const SAMPLE_VIDEOS: VideoPreviewItem[] = [
  {
    id: 'v1',
    title: 'Snowy Forest Cabin Under Starlight — 8 Hours Deep Sleep & Inner Peace',
    subtitle: '8 HOURS · NO MID-ROLL ADS',
    duration: '8:00:00',
    views: '14K views',
    publishedAgo: '2 days ago',
    playlist: 'Deep Sleep & Snowy Night Cabins',
    imageUrl: GENERATED_IMAGES.bannerScene,
  },
  {
    id: 'v2',
    title: 'Candlelit Window & Quiet Snowfall — Release Overthinking Before Sleep',
    subtitle: '3 HOURS · WARM HEARTH',
    duration: '3:00:00',
    views: '9.2K views',
    publishedAgo: '6 days ago',
    playlist: 'Deep Sleep & Snowy Night Cabins',
    imageUrl: GENERATED_IMAGES.sleepCabin,
  },
  {
    id: 'v3',
    title: 'Gentle Rain on the Cedar Porch — Calm Sanctuary for Reading & Peace',
    subtitle: '2 HOURS · SOFT RAIN',
    duration: '2:00:00',
    views: '18K views',
    publishedAgo: '2 weeks ago',
    playlist: 'Gentle Rain & Forest Sanctuary',
    imageUrl: GENERATED_IMAGES.forestRain,
  },
  {
    id: 'v4',
    title: 'Moonrise Over Still Mountain Water — 20 Min Inner Peace Reset',
    subtitle: '20 MIN · BREATH & STILLNESS',
    duration: '20:14',
    views: '6.8K views',
    publishedAgo: '3 weeks ago',
    playlist: 'Inner Peace & Quiet Reflection',
    imageUrl: GENERATED_IMAGES.stillLake,
  },
  {
    id: 'v5',
    title: 'Midnight Cabin Fireplace & Distant Wind — Unwind After a Heavy Day',
    subtitle: '4 HOURS · DEEP REST',
    duration: '4:00:00',
    views: '11K views',
    publishedAgo: '1 month ago',
    playlist: 'Deep Sleep & Snowy Night Cabins',
    imageUrl: GENERATED_IMAGES.sleepCabin,
  },
  {
    id: 'v6',
    title: 'Quiet Twilight Pines & Soft Mist — Guided Grounding for Inner Calm',
    subtitle: '30 MIN · INNER PEACE',
    duration: '30:00',
    views: '7.4K views',
    publishedAgo: '1 month ago',
    playlist: 'Inner Peace & Quiet Reflection',
    imageUrl: GENERATED_IMAGES.stillLake,
  },
];

export const SETUP_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-brand-account',
    step: 'Create Channel as a Brand Account',
    section: 'Account Setup',
    detail: 'Use a YouTube Brand Account so you can separate personal history and add future editors safely.',
  },
  {
    id: 'chk-avatar',
    step: 'Upload 800×800 px Profile Picture',
    section: 'Customization → Branding',
    detail: 'Download the Deep Forest Green Moon Emblem PNG from Brand Files and verify the circular crop.',
  },
  {
    id: 'chk-banner',
    step: 'Upload 2560×1440 px Channel Banner',
    section: 'Customization → Branding',
    detail: 'Download the full 2560×1440 px Banner PNG; text sits inside the 1546×423 safe area for phone & desktop.',
  },
  {
    id: 'chk-watermark',
    step: 'Upload 150×150 px Video Watermark',
    section: 'Customization → Branding',
    detail: 'Set display time to "Entire video" so viewers can gently subscribe without leaving full-screen calm.',
  },
  {
    id: 'chk-basic-info',
    step: 'Paste Handle, Description & Links',
    section: 'Customization → Basic info',
    detail: 'Set handle @CalmCompanion, paste the SEO About text, and add up to 3 curated links.',
  },
  {
    id: 'chk-keywords',
    step: 'Set Channel Keywords & Not Made for Kids',
    section: 'Settings → Channel',
    detail: 'Select "No, set this channel as not made for kids" so miniplayer, notifications, and playlists remain active.',
  },
  {
    id: 'chk-upload-defaults',
    step: 'Save Default Video Description & Tags',
    section: 'Settings → Upload defaults',
    detail: 'Set default visibility to Unlisted so you can verify dark-screen dimming and zero mid-roll ads before publishing.',
  },
  {
    id: 'chk-playlists',
    step: 'Create 4 Core Playlists & Pin Home Shelves',
    section: 'Customization → Layout',
    detail: 'Organize Home shelves by Sleep, Inner Peace, Rain, and Morning Reset so visitors find their mood immediately.',
  },
];

export function calculateTagCharCount(tags: string[]): number {
  const cleaned = tags.map((t) => t.trim()).filter(Boolean);
  if (cleaned.length === 0) return 0;
  // YouTube joins tags with commas and counts multi-word quotes or comma separators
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
    `CALM COMPANION — COMPLETE YOUTUBE CHANNEL SETTINGS & BRANDING KIT`,
    `====================================================================`,
    ``,
    `[1] BRAND IDENTITY`,
    `Channel Name:        ${config.channelName}`,
    `Handle:              ${config.handle}`,
    `Tagline:             ${config.tagline}`,
    `Content Pillars:     ${config.pillars}`,
    `Primary Palette:     Deep Forest Green (#0D211C / #132B24)`,
    `Secondary Palette:   Warm Beige (#E6D5B8 / #F2ECE1)`,
    `Display Font:        Fraunces`,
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
    `[7] RECOMMENDED PLAYLISTS & YOUTUBE SETTINGS`,
    ...RECOMMENDED_PLAYLISTS.flatMap((pl, i) => [
      `${i + 1}. ${pl.title} (${pl.focus})`,
      `   Description: ${pl.description.replace(/\n+/g, ' ')}`,
      `   Settings: Visibility=${pl.settings.visibility} | Ordering=${pl.settings.ordering} | Official Series=${pl.settings.officialSeriesPlaylist ? 'Yes' : 'No'} | Add to Top=${pl.settings.addNewVideosToTop ? 'Yes' : 'No'} | Embed=${pl.settings.allowEmbedding ? 'Yes' : 'No'} | Mid-Rolls=${pl.settings.midRollAds}`,
    ]),
  ].join('\n');
}

export const YOUTUBE_UPLOAD_LIMITS = {
  bannerMaxBytes: 5_500_000, // Safe margin below YouTube's 6 MB (6,000,000 / 6,291,456 byte) cap
  avatarMaxBytes: 3_800_000, // Safe margin below YouTube's 4 MB cap
  thumbnailMaxBytes: 1_900_000, // Safe margin below YouTube's 2 MB cap
  watermarkMaxBytes: 950_000, // Safe margin below YouTube's 1 MB cap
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


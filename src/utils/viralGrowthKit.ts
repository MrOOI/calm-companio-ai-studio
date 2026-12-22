export type LoreHeroId =
  | 'slark'
  | 'pudge'
  | 'night-stalker'
  | 'enchantress'
  | 'centaur-warrunner'
  | 'slardar'
  | 'bristleback';

export type HookArchetypeId =
  | 'only-survivor'
  | 'blindspot'
  | 'rule-break'
  | 'deception'
  | 'curse-paradox'
  | 'forgotten-victim';

export interface DailyBeatSpec {
  id: string;
  window: string;
  durationSec: number;
  label: string;
  purpose: string;
  visualRule: string;
  audioRule: string;
}

export interface DiagnosticRule {
  id: string;
  problem: string;
  why500Views: string;
  exactFix: string;
  metricTarget: string;
}

export interface HeroLoreSeed {
  id: LoreHeroId;
  name: string;
  titleAlias: string;
  setting: string;
  coreCurseOrSecret: string;
  turningPoint: string;
  visualHookShot: string;
  hookAngles: Record<
    HookArchetypeId,
    {
      onScreenWords: string;
      spokenHook: string;
      loopEnding: string;
      shortTitle: string;
    }
  >;
}

export interface GeneratedHookPackage {
  heroId: LoreHeroId;
  heroName: string;
  archetypeId: HookArchetypeId;
  archetypeLabel: string;
  onScreenWords: string;
  spokenHook: string;
  visualHookShot: string;
  middleEscalation: string;
  loopEnding: string;
  full32SecScript: string;
  shortTitle: string;
  pinnedComment: string;
  hashtags: string[];
}

export const CHANNEL_POV_CHARTER = {
  channelName: 'Dota Mythos',
  handle: '@DotaMythos',
  singlePovStatement:
    'One Voice, One World: Dark-Fantasy Lore Chronicler revealing the untold horrors, curses, and forgotten sacrifices behind every Dota 2 hero.',
  dailyFormatName: 'The 32-Second Curse-to-Reveal Loop',
  uploadCadence: '1 Short daily · 16:30 UTC (Peak Global Dota Overlap)',
  idealLengthSec: 32,
  targetViewedVsSwiped: '74%+ Viewed (Stop < 1s swipes)',
  targetRetention: '102%+ Avg Percentage Viewed (Seamless Loop)',
  goldenRule:
    'Never open with the hero name or slow scenery. Open at 0.0s with an unbreakable rule, dark secret, or impossible survival claim — reveal the hero at 0:25.',
} as const;

export const SHORTS_500_VIEW_DIAGNOSTICS: DiagnosticRule[] = [
  {
    id: 'diag-audience-mismatch',
    problem: 'Mixed Channel Identity (Sleep Cabins vs. Dota Lore)',
    why500Views:
      'YouTube tests every new Short on your channel’s existing viewer profile first. When calm sleep/ambient listeners see dark-fantasy Dota clips, they swipe away inside 0.8 seconds—pushing Viewed Rate below 60% and freezing distribution at ~500 views.',
    exactFix:
      'Commit 100% of public branding, playlists, titles, and channel keywords to dark-fantasy Dota 2 lore so every initial test impression goes straight to MOBA & fantasy story viewers.',
    metricTarget: '74%+ Viewed Rate',
  },
  {
    id: 'diag-slow-hook',
    problem: 'Slow Documentary Openings (0:00–0:04)',
    why500Views:
      'Opening with "Before the sun ever rose..." or wide aerial scenery waits 5 seconds before creating tension. Shorts feeds punish slow 3-second intros mercilessly.',
    exactFix:
      'Start frame 1 with rapid dark-fantasy camera motion, 3 bold center-safe words, and an immediate contradiction or secret before second 2.0.',
    metricTarget: '< 18% Drop in First 2s',
  },
  {
    id: 'diag-flat-ending',
    problem: 'Predictable "And Now You Know" Endings',
    why500Views:
      'Closing with "And that is how he became..." signals viewers to swipe before the clip ends, capping Average Percentage Viewed at 72–82%.',
    exactFix:
      'Delay the hero’s name until 0:25, then bridge the final clause grammatically back into your 0:00 line so viewers rewatch the first 3 seconds.',
    metricTarget: '100–112% APV Loop',
  },
];

export const DAILY_32S_BLUEPRINT: DailyBeatSpec[] = [
  {
    id: 'beat-hook',
    window: '0:00 – 0:02.5',
    durationSec: 2.5,
    label: 'Cold Scroll-Stopper Hook',
    purpose: 'Create an irresistible curiosity gap in under 8 words without naming the hero.',
    visualRule: 'Tight close-up or sudden push-in + 3-word uppercase text above Shorts UI safe zone.',
    audioRule: 'Immediate sub-bass hit at 0.0s; voice starts within 0.15s (zero dead air).',
  },
  {
    id: 'beat-escalation',
    window: '0:02.5 – 0:14',
    durationSec: 11.5,
    label: 'Three Rapid Lore Escalations',
    purpose: 'Prove why this prison, curse, or war broke everyone else before this hero.',
    visualRule: '3 distinct dark-fantasy shots (3.5–4s each) with slow relentless push-in.',
    audioRule: 'Deep narrator cadence at 1.05×–1.10× pace; subtle riser on cut 3.',
  },
  {
    id: 'beat-turn',
    window: '0:14 – 0:25',
    durationSec: 11.0,
    label: 'The Unforgivable Turning Point',
    purpose: 'Reveal the single dark act, wound, or secret that made the legend.',
    visualRule: 'Silhouette turn or glowing eyes reveal emerging from fog/shadows.',
    audioRule: 'Brief 0.35s breath pause right before the hero identity drops.',
  },
  {
    id: 'beat-loop',
    window: '0:25 – 0:32',
    durationSec: 7.0,
    label: 'Hero Reveal + Loop Bridge',
    purpose: 'Name the hero at peak tension, then feed the final words seamlessly back into 0:00.',
    visualRule: 'Hard pull-back into iconic final frame matching opening color tone.',
    audioRule: 'Final word cuts cleanly with no fade-out so loop triggers automatic rewatch.',
  },
];

export const HOOK_ARCHETYPES: Array<{
  id: HookArchetypeId;
  label: string;
  formula: string;
}> = [
  {
    id: 'only-survivor',
    label: 'Only Survivor Contrast',
    formula: '[X] souls entered [forbidden place]. Only one creature ever walked out—and even guards refuse to say why.',
  },
  {
    id: 'blindspot',
    label: '1,000-Hour Blindspot',
    formula: 'You have played 1,000 hours of Dota 2 and still missed the dark truth behind [Hero Icon/Weapon].',
  },
  {
    id: 'rule-break',
    label: 'Unbreakable Rule Broken',
    formula: 'There was only one rule inside [Location]—and breaking it created Dota’s deadliest monster.',
  },
  {
    id: 'deception',
    label: 'Innocent Mask Deception',
    formula: 'She looks like the gentlest soul in Dota 2… until you hear what whispers inside her forest.',
  },
  {
    id: 'curse-paradox',
    label: 'Curse Paradox',
    formula: 'In this cursed wasteland, nothing is allowed to rot—so someone has to carve the fallen forever.',
  },
  {
    id: 'forgotten-victim',
    label: 'Forgotten Scar Origin',
    formula: 'Nobody remembers the beating that broke him—only the brutal vow he swore on the tavern floor.',
  },
];

export const HERO_LORE_SEEDS: Record<LoreHeroId, HeroLoreSeed> = {
  slark: {
    id: 'slark',
    name: 'Slark',
    titleAlias: 'The Nightcrawler',
    setting: 'Dark Reef Prison',
    coreCurseOrSecret: 'Ten thousand sea criminals locked beneath the ocean—yet only one escaped alive.',
    turningPoint: 'When the Abyssal Dozen slaughtered each other inside the reef, he slipped past the bars using their blood as cover.',
    visualHookShot: 'Extreme close-up of rusted underwater prison bars snapping open in dark abyssal light.',
    hookAngles: {
      'only-survivor': {
        onScreenWords: '10,000 TRAPPED. 1 ESCAPED.',
        spokenHook: 'Ten thousand monsters drowned inside Dark Reef—except the one nobody saw leave.',
        loopEnding: 'Because in the deepest trench, silence kills faster than steel… and…',
        shortTitle: '10,000 Locked In. Only ONE Escaped Dark Reef #shorts',
      },
      blindspot: {
        onScreenWords: 'MISSED IN 1,000 HOURS',
        spokenHook: 'You have played a thousand matches against this assassin—and missed the prison break on his blade.',
        loopEnding: 'Every shadow he steals is a debt paid in blood… which is why…',
        shortTitle: 'The Dark Reef Secret You Missed About Slark #shorts',
      },
      'rule-break': {
        onScreenWords: 'NO ONE LEAVES ALIVE',
        spokenHook: 'Dark Reef had one law: even the wardens never survive a riot—until he vanished.',
        loopEnding: 'And when the tide turns black, you realize…',
        shortTitle: 'The Only Rule Dark Reef Never Could Enforce #shorts',
      },
      deception: {
        onScreenWords: 'WORSE THAN THE GUARDS',
        spokenHook: 'Every abyssal lord feared the Dozen—never realizing the smallest prisoner was hunting them all.',
        loopEnding: 'Once the chains fell away, nothing could stop what came next…',
        shortTitle: 'Why Even Ocean Lords Fear This Prisoner #shorts',
      },
      'curse-paradox': {
        onScreenWords: 'TRAPPED FOR ETERNITY',
        spokenHook: 'How do you escape a sunken fortress with no map, no allies, and crushing pressure?',
        loopEnding: 'You wait until the strongest killers destroy each other—and…',
        shortTitle: 'How Slark Escaped the Impossible Prison #shorts',
      },
      'forgotten-victim': {
        onScreenWords: 'LEFT TO ROT BELOW',
        spokenHook: 'They threw him into a sunless cell expecting the abyss to erase his name.',
        loopEnding: 'Instead, the darkness taught him how to vanish before…',
        shortTitle: 'They Buried Him Alive in Dark Reef #shorts',
      },
    },
  },
  pudge: {
    id: 'pudge',
    name: 'Pudge',
    titleAlias: 'The Butcher',
    setting: 'Fields of Endless Carnage',
    coreCurseOrSecret: 'On a battlefield where corpses never decay, one figure carves through the dark forever.',
    turningPoint: 'Hired only to clear the dead, he began tasting what would not rot—and grew hooked on the flavor.',
    visualHookShot: 'Rapid macro push-in onto a blood-darkened iron butcher hook dragging over mud in moonlight.',
    hookAngles: {
      'only-survivor': {
        onScreenWords: 'NOTHING CAN ROT HERE',
        spokenHook: 'Armies slaughtered each other on this field for centuries—yet not a single bone ever decayed.',
        loopEnding: 'And every midnight, the fog hides the sound of steel dragging toward…',
        shortTitle: 'Why Nothing Decays on the Fields of Carnage #shorts',
      },
      blindspot: {
        onScreenWords: 'HE WAS JUST A WORKER',
        spokenHook: 'He was never born a demon—he was just the scavenger hired to clean the battlefield.',
        loopEnding: 'Until one night his blade slipped, and he tasted why…',
        shortTitle: 'The Disturbing Truth Behind Pudge’s Hook #shorts',
      },
      'rule-break': {
        onScreenWords: 'NEVER TASTE THE CURSE',
        spokenHook: 'Even carrion birds know better than to eat what falls on the Fields of Endless Carnage.',
        loopEnding: 'Only one butcher ignored the warning, which is how…',
        shortTitle: 'Why Even Crows Won’t Touch This Battlefield #shorts',
      },
      deception: {
        onScreenWords: 'NOT A SOLDIER',
        spokenHook: 'Everyone fears the Butcher’s hook—yet almost nobody knows why he kept every blade.',
        loopEnding: 'Look closer at his apron in the dark, and remember…',
        shortTitle: 'What Pudge Was Actually Doing Before Dota 2 #shorts',
      },
      'curse-paradox': {
        onScreenWords: 'CURSED TO NEVER END',
        spokenHook: 'What happens to a corpse when a curse refuses to let it return to dust?',
        loopEnding: 'Someone has to carve it piece by piece—because…',
        shortTitle: 'The Darkest Curse in All of Dota 2 Lore #shorts',
      },
      'forgotten-victim': {
        onScreenWords: 'ALONE IN THE FOG',
        spokenHook: 'Long after the kings marched home, one silhouette was left behind to clear ten thousand dead.',
        loopEnding: 'By the time the mist cleared, Pudge was no longer human—for…',
        shortTitle: 'Left Behind on a Cursed Battlefield Forever #shorts',
      },
    },
  },
  'night-stalker': {
    id: 'night-stalker',
    name: 'Night Stalker',
    titleAlias: 'Balanar',
    setting: 'The First Night',
    coreCurseOrSecret: 'Before the sun existed, nightmares ruled the world—and he is the last one left alive.',
    turningPoint: 'When the first dawn burned his entire species to ash, Balanar survived in deep shadow waiting for darkness.',
    visualHookShot: 'Pitch-black shadow cracking open as two cold glowing predator eyes ignite.',
    hookAngles: {
      'only-survivor': {
        onScreenWords: 'LAST OF HIS KIND',
        spokenHook: 'The first sunrise wiped out an entire race of apex predators—except the one hiding beneath the stone.',
        loopEnding: 'And every time your sky goes dark, remember…',
        shortTitle: 'The First Sunrise Killed Them All—Except Him #shorts',
      },
      blindspot: {
        onScreenWords: 'BEFORE THE SUN EXISTED',
        spokenHook: 'Most Dota heroes fight for kingdoms—Night Stalker hunts because the sun stole his world.',
        loopEnding: 'Wait until the clock hits nightfall, because…',
        shortTitle: 'Why Night Stalker Hates the Sun in Dota 2 #shorts',
      },
      'rule-break': {
        onScreenWords: 'BORN IN ETERNAL NIGHT',
        spokenHook: 'Before there was day, there was no fear of shadows—because shadows were everything.',
        loopEnding: 'Balanar didn’t invade the dark; he survived what ended…',
        shortTitle: 'What Existed Before the First Dawn in Dota 2 #shorts',
      },
      deception: {
        onScreenWords: 'NOT JUST A MONSTER',
        spokenHook: 'Players call him a winged beast—forgetting he remembers a world before light ever existed.',
        loopEnding: 'When his wings unfold at midnight, he proves…',
        shortTitle: 'The Tragic Horror Behind Balanar’s Lore #shorts',
      },
      'curse-paradox': {
        onScreenWords: 'LIGHT BURNED HIS RACE',
        spokenHook: 'How terrifying must a creature be if sunlight itself was created just to end them?',
        loopEnding: 'Yet one escaped the dawn—and still stalks…',
        shortTitle: 'Why Dawn Nearly Erased This Dota Hero #shorts',
      },
      'forgotten-victim': {
        onScreenWords: 'EVERY KINDRED LOST',
        spokenHook: 'Imagine watching every member of your kind burn away the moment the sky turns bright.',
        loopEnding: 'That hatred kept Balanar breathing through endless days until…',
        shortTitle: 'The Lonely Rage of Night Stalker #shorts',
      },
    },
  },
  enchantress: {
    id: 'enchantress',
    name: 'Enchantress',
    titleAlias: 'Aiushtha',
    setting: 'Ancient Woodland Shrines',
    coreCurseOrSecret: 'Behind her gentle voice hides the only soul hearing the cries of dying ancient forests.',
    turningPoint: 'Seeing armies burn sacred woods for siege weapons, Aiushtha became nature’s merciless voice.',
    visualHookShot: 'Glowing emerald forest spirits swirling around cracked burned tree stumps in twilight mist.',
    hookAngles: {
      'only-survivor': {
        onScreenWords: 'ONLY ONE CAN HEAR IT',
        spokenHook: 'What if every dying forest could scream—and only one creature in the world could hear it?',
        loopEnding: 'Because wherever axes fall on ancient roots, you hear…',
        shortTitle: 'Why Only Enchantress Hears the Dying Forest #shorts',
      },
      blindspot: {
        onScreenWords: 'NOT JUST CUTE LORE',
        spokenHook: 'Everyone laughs at Enchantress’s cheerful lines—missing the war tragedy she’s actually fighting.',
        loopEnding: 'Behind her smile stands every creature she swore to save from…',
        shortTitle: 'The Sad Truth Hidden Behind Enchantress #shorts',
      },
      'rule-break': {
        onScreenWords: 'TOUCH THE TREES, FALL',
        spokenHook: 'Kings tore down ancient groves for ships and siege towers—thinking the woods couldn’t strike back.',
        loopEnding: 'Until tiny emerald wisps turned lethal—proving…',
        shortTitle: 'Why Armies Fear Harming Aiushtha’s Woods #shorts',
      },
      deception: {
        onScreenWords: 'DEADLIER THAN SHE LOOKS',
        spokenHook: 'She looks like the gentlest hero in Dota 2—until you realize why nature’s spirits obey her alone.',
        loopEnding: 'Never mistake mercy for weakness when…',
        shortTitle: 'The Hidden Power of Aiushtha the Enchantress #shorts',
      },
      'curse-paradox': {
        onScreenWords: 'HEALING VS. WAR',
        spokenHook: 'How can a creature born purely of joy survive a world tearing every forest to ashes?',
        loopEnding: 'She carries their forgotten voices straight into battle—so…',
        shortTitle: 'How War Changed Dota’s Gentlest Hero #shorts',
      },
      'forgotten-victim': {
        onScreenWords: 'HOMES BURNED TO ASH',
        spokenHook: 'When kingdoms cut down ancient forests, nobody remembers the small spirits left without shelter.',
        loopEnding: 'Nobody except Aiushtha—who answers every cry with…',
        shortTitle: 'The Forgotten Spirits Behind Enchantress #shorts',
      },
    },
  },
  'centaur-warrunner': {
    id: 'centaur-warrunner',
    name: 'Centaur Warrunner',
    titleAlias: 'Bradwarden',
    setting: 'The Blood Arena of Druud',
    coreCurseOrSecret: 'He killed every champion in Druud’s arena—until nobody in the desert dared face him again.',
    turningPoint: 'Surrounded by thousands of empty stone seats, Bradwarden walked out to test his axe against legends.',
    visualHookShot: 'Slow low-angle push toward a colossal scarred battle axe planted in arena sand.',
    hookAngles: {
      'only-survivor': {
        onScreenWords: 'ZERO CHALLENGERS LEFT',
        spokenHook: 'Thousands packed this desert arena to watch warriors die—until one fighter ran out of opponents.',
        loopEnding: 'Leaving an empty coliseum echoing with the footsteps of…',
        shortTitle: 'The Warrior Who Emptied an Entire Arena #shorts',
      },
      blindspot: {
        onScreenWords: 'WHY HE LEFT HOME',
        spokenHook: 'Bradwarden didn’t leave Druud for gold—he left because he defeated every legend alive there.',
        loopEnding: 'Every scar on his chest marks another champion who swore…',
        shortTitle: 'Why Centaur Warrunner Left the Arena Forever #shorts',
      },
      'rule-break': {
        onScreenWords: 'UNDEFEATED IN DRUUD',
        spokenHook: 'In the sand pits of Druud, no centaur ever kept their crown past dusk—except Bradwarden.',
        loopEnding: 'Until even his own tribe whispered his name in fear…',
        shortTitle: 'The Undefeated Secret of Centaur Warrunner #shorts',
      },
      deception: {
        onScreenWords: 'NOT JUST A TANK',
        spokenHook: 'You think he’s just heavy armor—forgetting he fought thousands to silence an entire empire.',
        loopEnding: 'And when the horn sounds, he charges like…',
        shortTitle: 'The Brutal Arena Past of Bradwarden #shorts',
      },
      'curse-paradox': {
        onScreenWords: 'CURSE OF VICTORY',
        spokenHook: 'What happens to a warrior built only for the arena when nobody left on earth can stand against him?',
        loopEnding: 'Victory becomes an empty desert—driving him toward…',
        shortTitle: 'When Victory Left Him Completely Alone #shorts',
      },
      'forgotten-victim': {
        onScreenWords: 'SILENCE IN THE SAND',
        spokenHook: 'Imagine winning every brutal duel of your life only to wake up in an empty stone ring.',
        loopEnding: 'So he lifted his axe one last time and marched where…',
        shortTitle: 'Why Druud’s Greatest Champion Walked Away #shorts',
      },
    },
  },
  slardar: {
    id: 'slardar',
    name: 'Slardar',
    titleAlias: 'Slithereen Guard',
    setting: 'The Sunken Cities',
    coreCurseOrSecret: 'Sworn guardian of ancient ocean vaults who never forgave the thieves stealing from the deep.',
    turningPoint: 'Tasked with guarding priceless sunken cities, he patrols pitch-black trenches where light dies.',
    visualHookShot: 'Glowing lure light cutting through crushing black sea ruins over golden sunken relics.',
    hookAngles: {
      'only-survivor': {
        onScreenWords: 'NEVER BLINKS IN DARK',
        spokenHook: 'Miles beneath the ocean waves sits a treasure vault—guarded by a warden who never sleeps.',
        loopEnding: 'Because one shadow slipping past his trident threatens…',
        shortTitle: 'The Deepest Vault in Dota 2 Lore #shorts',
      },
      blindspot: {
        onScreenWords: 'WHY HIS LURE GLOWS',
        spokenHook: 'That glowing light on Slardar’s head isn’t decoration—it is the last thing surface thieves ever see.',
        loopEnding: 'Down where sunlight dies, Slardar’s oath means…',
        shortTitle: 'The Secret Purpose of Slardar’s Deep Light #shorts',
      },
      'rule-break': {
        onScreenWords: 'NO SURFACE THIEF LIVES',
        spokenHook: 'Countless captains chased sunken Slithereen gold—ignoring the one rule etched on the reef.',
        loopEnding: 'Those who disturb the deep never return to tell…',
        shortTitle: 'Why No Ship Returned From the Slithereen Vault #shorts',
      },
      deception: {
        onScreenWords: 'NOT A MINDLESS BEAST',
        spokenHook: 'Surface dwellers call the Slithereen monsters—never realizing they guard ancient cities older than stone.',
        loopEnding: 'And if Slark taught him anything, it’s that…',
        shortTitle: 'What Slardar Is Actually Protecting Underwater #shorts',
      },
      'curse-paradox': {
        onScreenWords: 'PRISON OF DUTY',
        spokenHook: 'What drives a warrior to patrol crushing pitch-black waters alone for centuries?',
        loopEnding: 'An unbreakable vow older than any kingdom—until…',
        shortTitle: 'The Unbreakable Oath of the Slithereen Guard #shorts',
      },
      'forgotten-victim': {
        onScreenWords: 'GUARDIAN OF RUINS',
        spokenHook: 'No surface ballad ever praises the sentinel holding back thieves in eternal cold.',
        loopEnding: 'Yet every sunken vault still stands unbroken because of…',
        shortTitle: 'The Loneliest Sentinel in the Deep #shorts',
      },
    },
  },
  bristleback: {
    id: 'bristleback',
    name: 'Bristleback',
    titleAlias: 'Rigwarl',
    setting: 'Borders of Slom',
    coreCurseOrSecret: 'Before he was a champion, he was beaten bloody on a tavern floor—and refused to stay down.',
    turningPoint: 'Humiliated by the toughest brawler in Slom, Rigwarl turned his scarred back into an unbreakable weapon.',
    visualHookShot: 'Rain-soaked tavern floorboards reflecting dark blood and cracked iron knuckles.',
    hookAngles: {
      'only-survivor': {
        onScreenWords: 'HE REFUSED TO STAY DOWN',
        spokenHook: 'Every barroom brawler in Slom gave up after one broken bone—except the one they left bleeding.',
        loopEnding: 'Because turning his back wasn’t cowardice—it was how…',
        shortTitle: 'He Lost the Fight… Then Never Lost Again #shorts',
      },
      blindspot: {
        onScreenWords: 'WHY HIS BACK HURTS YOU',
        spokenHook: 'You think Bristleback turns away to run—missing the brutal tavern betrayal that forged his spikes.',
        loopEnding: 'Next time you chase him down, remember why…',
        shortTitle: 'The Sad Origin Behind Bristleback’s Spikes #shorts',
      },
      'rule-break': {
        onScreenWords: 'BROKEN IN A TAVERN',
        spokenHook: 'Never step into a Slom border tavern without paying the toll—one beaten fighter learned the hard way.',
        loopEnding: 'And months later, he walked back through that door as…',
        shortTitle: 'One Tavern Fight Created a Dota Legend #shorts',
      },
      deception: {
        onScreenWords: 'HUMILIATED THEN FEARED',
        spokenHook: 'Before anyone called him Rigwarl the unbeatable, an entire tavern laughed while he choked in mud.',
        loopEnding: 'Every spike on his spine remembers…',
        shortTitle: 'They Laughed When He Fell on the Floor #shorts',
      },
      'curse-paradox': {
        onScreenWords: 'PAIN BECAME ARMOR',
        spokenHook: 'How does the weakest loser in a border tavern become impossible to kill from behind?',
        loopEnding: 'He let every blade strike his scarred back until…',
        shortTitle: 'How Defeat Forged Dota’s Toughest Brawler #shorts',
      },
      'forgotten-victim': {
        onScreenWords: 'LEFT IN THE RAIN',
        spokenHook: 'Nobody remembers a nobody knocked unconscious outside a muddy border inn.',
        loopEnding: 'Nobody until Rigwarl stood back up and swore…',
        shortTitle: 'Left for Dead Outside a Slom Tavern #shorts',
      },
    },
  },
};

export function generateHeroHookPackage(
  heroId: LoreHeroId,
  archetypeId: HookArchetypeId
): GeneratedHookPackage {
  const hero = HERO_LORE_SEEDS[heroId];
  const archetype =
    HOOK_ARCHETYPES.find((a) => a.id === archetypeId) ?? HOOK_ARCHETYPES[0];
  const angle = hero.hookAngles[archetype.id];

  const middleEscalation = `Deep inside ${hero.setting}, ${hero.coreCurseOrSecret} ${hero.turningPoint}`;
  const full32SecScript = [
    `[0:00–0:02.5 HOOK] ${angle.spokenHook}`,
    `[0:02.5–0:14 ESCALATION] ${hero.coreCurseOrSecret}`,
    `[0:14–0:25 TURNING POINT] ${hero.turningPoint}`,
    `[0:25–0:32 REVEAL & LOOP] His name is ${hero.name}—${hero.titleAlias}. ${angle.loopEnding}`,
  ].join('\n\n');

  return {
    heroId: hero.id,
    heroName: hero.name,
    archetypeId: archetype.id,
    archetypeLabel: archetype.label,
    onScreenWords: angle.onScreenWords,
    spokenHook: angle.spokenHook,
    visualHookShot: hero.visualHookShot,
    middleEscalation,
    loopEnding: angle.loopEnding,
    full32SecScript,
    shortTitle: angle.shortTitle,
    pinnedComment: `Which hero's dark lore should we expose tomorrow? Most-liked comment gets featured next.`,
    hashtags: ['#dota2', '#dota2lore', '#shorts'],
  };
}

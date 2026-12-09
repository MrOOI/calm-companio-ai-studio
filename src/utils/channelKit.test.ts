import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CHANNEL_CONFIG,
  RECOMMENDED_PLAYLISTS,
  YOUTUBE_UPLOAD_LIMITS,
  calculateTagCharCount,
  formatFileSize,
  formatYouTubeSettingsDocument,
  getJpegQualityLadder,
  normalizeHandle,
  validateChannelConfig,
} from './channelKit';

test('default Calm Companion configuration passes all YouTube Studio limits', () => {
  const issues = validateChannelConfig(DEFAULT_CHANNEL_CONFIG);
  assert.deepEqual(issues, []);
});

test('validateChannelConfig flags oversized about description and invalid handle', () => {
  const invalid = {
    ...DEFAULT_CHANNEL_CONFIG,
    handle: 'bad handle!',
    aboutDescription: 'a'.repeat(1005),
  };
  const issues = validateChannelConfig(invalid);
  assert.equal(issues.length, 2);
  assert.equal(issues[0].field, 'handle');
  assert.equal(issues[1].field, 'aboutDescription');
});

test('calculateTagCharCount accurately totals comma-separated YouTube tag budget', () => {
  assert.equal(calculateTagCharCount([]), 0);
  assert.equal(calculateTagCharCount(['inner peace', 'sleep']), 17);
  assert.equal(calculateTagCharCount(['  calm  ', '']), 4);
});

test('normalizeHandle strips spaces and ensures single @ prefix', () => {
  assert.equal(normalizeHandle('@@Calm Companion!'), '@CalmCompanion');
  assert.equal(normalizeHandle('calm_companion.studio'), '@calm_companion.studio');
});

test('formatYouTubeSettingsDocument includes essential Calm Companion settings', () => {
  const doc = formatYouTubeSettingsDocument(DEFAULT_CHANNEL_CONFIG);
  assert.ok(doc.includes('Calm Companion'));
  assert.ok(doc.includes('@CalmCompanion'));
  assert.ok(doc.includes('2560 x 1440 px PNG'));
  assert.ok(doc.includes('800 x 800 px PNG'));
  assert.ok(doc.includes('150 x 150 px PNG'));
  assert.ok(doc.includes('Cozy Rainy Cabins & Fireplace Ambience'));
  assert.ok(doc.includes('Peaceful Christmas Memories & Holiday Calm'));
  assert.ok(doc.includes('Dota 2 Heroes: Sad Beginnings & Hidden Origins'));
  assert.ok(doc.includes('Deep Sleep & Snowy Night Cabins'));
});

test('RECOMMENDED_PLAYLISTS includes Cozy Rainy Cabins, Peaceful Christmas, and Dota 2 Sad Beginnings with YouTube settings', () => {
  const cabinPlaylist = RECOMMENDED_PLAYLISTS.find(
    (p) => p.id === 'cozy-rainy-cabins-fireplace'
  );
  assert.ok(cabinPlaylist);
  assert.equal(cabinPlaylist.title, 'Cozy Rainy Cabins & Fireplace Ambience');
  assert.equal(cabinPlaylist.settings.visibility, 'Public');
  assert.equal(cabinPlaylist.settings.officialSeriesPlaylist, true);
  assert.equal(cabinPlaylist.settings.allowEmbedding, true);

  const christmasPlaylist = RECOMMENDED_PLAYLISTS.find(
    (p) => p.id === 'peaceful-christmas-memories'
  );
  assert.ok(christmasPlaylist);
  assert.equal(
    christmasPlaylist.title,
    'Peaceful Christmas Memories & Holiday Calm'
  );
  assert.equal(christmasPlaylist.settings.visibility, 'Public');
  assert.equal(christmasPlaylist.settings.officialSeriesPlaylist, true);
  assert.equal(christmasPlaylist.settings.allowEmbedding, true);

  const sadBeginningsPlaylist = RECOMMENDED_PLAYLISTS.find(
    (p) => p.id === 'dota2-heroes-sad-beginnings'
  );
  assert.ok(sadBeginningsPlaylist);
  assert.equal(
    sadBeginningsPlaylist.title,
    'Dota 2 Heroes: Sad Beginnings & Hidden Origins'
  );
  assert.equal(sadBeginningsPlaylist.settings.visibility, 'Public');
  assert.equal(sadBeginningsPlaylist.settings.officialSeriesPlaylist, true);
  assert.equal(sadBeginningsPlaylist.settings.allowEmbedding, true);

  const slardarPlaylist = RECOMMENDED_PLAYLISTS.find(
    (p) => p.id === 'dota2-forgotten-legends'
  );
  assert.ok(slardarPlaylist);
  assert.equal(
    slardarPlaylist.title,
    'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts'
  );
  assert.equal(slardarPlaylist.settings.visibility, 'Public');
  assert.equal(slardarPlaylist.settings.officialSeriesPlaylist, true);
});

test('YouTube upload byte budgets stay strictly under platform limits', () => {
  assert.ok(YOUTUBE_UPLOAD_LIMITS.bannerMaxBytes < 6_000_000);
  assert.ok(YOUTUBE_UPLOAD_LIMITS.thumbnailMaxBytes < 2_000_000);
  assert.ok(YOUTUBE_UPLOAD_LIMITS.avatarMaxBytes < 4_000_000);
  assert.ok(YOUTUBE_UPLOAD_LIMITS.watermarkMaxBytes < 1_000_000);
});

test('formatFileSize formats KB and MB cleanly', () => {
  assert.equal(formatFileSize(0), '0 KB');
  assert.equal(formatFileSize(512 * 1024), '512 KB');
  assert.equal(formatFileSize(1.5 * 1024 * 1024), '1.50 MB');
});

test('getJpegQualityLadder decreases monotonically within valid bounds', () => {
  const ladder = getJpegQualityLadder();
  assert.ok(ladder.length >= 4);
  for (let i = 1; i < ladder.length; i++) {
    assert.ok(ladder[i] < ladder[i - 1]);
    assert.ok(ladder[i] > 0.5 && ladder[i] <= 1);
  }
});


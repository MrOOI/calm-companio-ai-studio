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

test('default Dota Mythos configuration passes all YouTube Studio limits', () => {
  const issues = validateChannelConfig(DEFAULT_CHANNEL_CONFIG);
  assert.deepEqual(issues, []);
  assert.equal(DEFAULT_CHANNEL_CONFIG.channelName, 'Dota Mythos');
  assert.equal(DEFAULT_CHANNEL_CONFIG.handle, '@DotaMythos');
  assert.equal(DEFAULT_CHANNEL_CONFIG.uploadCategory, 'Gaming');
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
  assert.equal(calculateTagCharCount(['dota 2 lore', 'shorts']), 18);
  assert.equal(calculateTagCharCount(['  dota2  ', '']), 5);
});

test('normalizeHandle strips spaces and ensures single @ prefix', () => {
  assert.equal(normalizeHandle('@@Dota Mythos!'), '@DotaMythos');
  assert.equal(normalizeHandle('dota_mythos.lore'), '@dota_mythos.lore');
});

test('formatYouTubeSettingsDocument includes essential Dota Mythos settings', () => {
  const doc = formatYouTubeSettingsDocument(DEFAULT_CHANNEL_CONFIG);
  assert.ok(doc.includes('Dota Mythos'));
  assert.ok(doc.includes('@DotaMythos'));
  assert.ok(doc.includes('2560 x 1440 px PNG'));
  assert.ok(doc.includes('800 x 800 px PNG'));
  assert.ok(doc.includes('150 x 150 px PNG'));
  assert.ok(doc.includes('Dota 2 Heroes: Sad Beginnings & Hidden Origins'));
  assert.ok(doc.includes('Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts'));
  assert.ok(doc.includes('Gaming'));
});

test('RECOMMENDED_PLAYLISTS includes core Dota 2 Lore Short Series with valid YouTube settings', () => {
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

  const forgottenPlaylist = RECOMMENDED_PLAYLISTS.find(
    (p) => p.id === 'dota2-forgotten-legends'
  );
  assert.ok(forgottenPlaylist);
  assert.equal(
    forgottenPlaylist.title,
    'Dota 2 Forgotten Legends — Dark Fantasy Lore Shorts'
  );
  assert.equal(forgottenPlaylist.settings.visibility, 'Public');
  assert.equal(forgottenPlaylist.settings.officialSeriesPlaylist, true);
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

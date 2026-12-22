import test from 'node:test';
import assert from 'node:assert/strict';
import { type Current, buildChanges } from './channel';
import { CHANNEL_PLAN } from './channel-plan';

const current: Current = {
  channel: {
    id: 'UC1',
    brandingSettings: { channel: { title: 'Dota Mythos', description: 'old', keywords: '"sleep meditation"', country: 'US', defaultLanguage: 'en' } },
    localizations: {
      en_US: { title: 'Dota Mythos', description: 'old' },
      ru_RU: { title: 'Мифы Dota', description: 'старое' },
      de: { title: 'D', description: 'alt' },
    },
  },
  playlists: [
    { id: 'PLeGe1F286kFs', snippet: { title: 'Rain', description: 'Calm rain' }, status: { privacyStatus: 'public' } },
    { id: 'other', snippet: { title: 'Mine', description: '' }, status: { privacyStatus: 'public' } },
  ],
  videos: [
    { id: 'qcIw-JKZnFA', snippet: { title: 'Old', description: 'radwarden conquered all.\nLine two.', categoryId: '22', defaultLanguage: 'en' } },
    { id: 'Mw6rtn4AVPk', snippet: { title: 'Slark title', description: 'Keep me', categoryId: '22' } },
    { id: 'unplanned', snippet: { title: 'X', description: 'X', categoryId: '22' } },
  ],
};

/** What YouTube would hold after the requests: the bodies replace the live fields. */
function apply(state: Current): Current {
  const next = structuredClone(state);
  for (const { request } of buildChanges(state, CHANNEL_PLAN)) {
    if (request.resource === 'channels') Object.assign(next.channel, request.body);
    const list = request.resource === 'playlists' ? next.playlists : request.resource === 'videos' ? next.videos : [];
    const item = list.find((x) => x.id === request.body.id);
    if (item) Object.assign(item, request.body);
  }
  return next;
}

test('changes keep every field the plan does not mention, and a second run has nothing to do', () => {
  const after = apply(current);
  assert.equal(after.channel.brandingSettings.channel.country, 'US');
  assert.equal(after.channel.localizations!.ru_RU.title, 'Мифы Dota');
  assert.equal(after.channel.localizations!.de.description, 'alt');
  assert.deepEqual(after.playlists[0], { ...current.playlists[0], status: { privacyStatus: 'private' } });
  assert.deepEqual(after.playlists[1], current.playlists[1]);
  assert.equal(after.videos[0].snippet.description, 'Bradwarden conquered all.\nLine two.');
  assert.equal(after.videos[1].snippet.title, 'Slark title');
  assert.equal(after.videos[1].snippet.description, 'Keep me');
  assert.deepEqual(after.videos[2], current.videos[2]);
  assert.deepEqual(buildChanges(after, CHANNEL_PLAN), []);
});

test('the plan fits YouTube limits', () => {
  assert.ok(CHANNEL_PLAN.description.length <= 1000 && CHANNEL_PLAN.descriptionRu.length <= 1000);
  assert.ok(CHANNEL_PLAN.keywords.join('" "').length <= 498);
  for (const v of Object.values(CHANNEL_PLAN.videos)) {
    assert.ok((v.title ?? '').length <= 100);
    assert.ok(v.tags.join('","').length <= 498);
  }
});

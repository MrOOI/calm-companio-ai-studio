# Dota Mythos video pipeline

Read `README.md` for the commands, moving to a new PC, and switching accounts. Run `npm run check` first when anything seems wrong.

## How it works

`pipeline/make-video.ts` runs the steps. Each video has a folder in `videos/`, and each step saves its result there, so a rerun continues and pays for nothing twice.

| Step | File | Result |
|---|---|---|
| Official story, hero reference picture | `heroes.ts` | `profile.json`, `hero.jpg` |
| 8 hooks, a judge picks one | `hooks.ts` | `hook.json` |
| Script, checked against the story | `script.ts` | `script.json` |
| Voice with timings | `voice.ts` | `voice.mp3`, `voice.json` |
| Scenes, reviewed and redone | `images.ts` | `scene-*.jpg`, `images.json` |
| Captions, music, edit, checks | `captions.ts`, `score.ts`, `render.ts` | `video.mp4`, `report.json` |
| Upload record | `youtube.ts` | `youtube.json` |

`jobs.ts` works out a video's status from these files. `daily.ts` is the scheduled job, `review.ts` the approval, `channel.ts` the channel page.

## Rules

- Never print, commit or paste values from `.env` or `.env.youtube-token.json`.
- Publishing and channel changes need the owner's approval. The commands ask for a typed `yes`; do not work around that.
- Do not delete `videos/`: it is the only record of what has been made, uploaded and scheduled.
- Facts in scripts come only from the official dota2.com biography. The older ideas in `src/utils/viralGrowthKit.ts` contain invented lore.

## Good to know

- PowerShell drops `--options` before npm passes them on, so commands use plain words (`redo images`, not `--redo`).
- VS Code cannot play the sound of MP4 files. Open videos in the Windows player.
- YouTube update calls erase every field they leave out. `channel.ts` starts from the live values for that reason.
- FLUX.2 Klein accepts reference pictures up to 512 px. Without one, the hero looks different in every scene.
- Fight scenes with two characters often come out as two copies of the hero. A shadow or silhouette for the enemy works better.
- The YouTube categories, hashtags and title ending are set in `buildMetadata` in `youtube.ts`.

## Before committing

`npm run lint` and `npm test` must pass.

# Dota Mythos: automatic lore Shorts

Makes 32-second Dota 2 lore Shorts and schedules one a day on YouTube.

Claude writes the hook and script from the official biography, ElevenLabs reads it, FLUX.2 on Cloudflare draws the scenes, and FFmpeg edits the video. Nothing is published until you approve it.

**Something not working? Run `npm run check`.** It shows what is missing and how to fix it.

## The panel

Double-click **`Open panel.cmd`**, or run `npm run admin`. It opens http://localhost:4100 in your browser. Keep the black window open while you use it.

| Page | What you do there |
|---|---|
| Dashboard | Subscribers, views, best videos, what needs your attention |
| Review | Watch with sound, edit the texts, remake scenes, approve, publish or reject |
| Schedule | Move, swap, publish now or delete scheduled videos; fill empty days |
| Videos and stats | Views, likes, comments and views per day of every video |
| Create | Make the next video or choose a hero, and follow the progress |
| Settings | Daily job, connections, YouTube sign-in, channel page |

The panel works only on this PC, not from a phone or another computer. The daily job and scheduled videos do not need it to be open.

**Watch time and retention** need one more Google service: enable the *YouTube Analytics API* in the same Google Cloud project, then sign in to YouTube again. The panel shows the link until it is done.

Everything below also works in the terminal.

## Every day

1. At 10:00 the PC makes up to 3 videos, until 10 days are covered.
2. Run `npm run review`. It plays each video; answer `yes`, `no` or `later`.
3. YouTube publishes one approved video a day at 16:30 UTC, even when the PC is off.

| Command | What it does |
|---|---|
| `npm run check` | Shows whether everything is ready |
| `npm run review` | Approve finished videos and schedule them |
| `npm run make-video` | Make the next video now |
| `npm run make-video juggernaut` | Make a video about one hero |
| `npm run make-video redo images lion 5` | Remake scene 5 of the latest Lion video |
| `npm run youtube list` | Upload status of every video |
| `npm run youtube login` | Sign in to YouTube |
| `npm run channel` | Compare the channel page with `pipeline/channel-plan.ts` and update it |
| `npm run schedule` / `npm run schedule off` | Turn the daily job on or off |
| `npm test` | Run the tests |

The log of the daily job is `videos/daily.log`.

## Move to another PC

Git holds the code. Three things are **not** in Git, and you must copy them yourself:

| Copy | Why |
|---|---|
| `.env` | Your keys |
| `.env.youtube-token.json` | The YouTube sign-in (or sign in again) |
| `videos/` | The videos, and the record of what is already made and uploaded |

Without `videos/`, the tool forgets which heroes are done and which days are taken. Move the two `.env` files on a USB stick or in a password manager, not by chat or email.

**On the old PC**

```
npm run schedule off
git push
```

Turn the schedule off first. Two PCs working at once would make the same heroes twice.

**On the new PC (Windows)**

1. Install [Node.js 22 or newer](https://nodejs.org), [Git](https://git-scm.com), and FFmpeg. With [Chocolatey](https://chocolatey.org/install), in a terminal opened as administrator: `choco install ffmpeg`
2. Open a new terminal and run:

```
npm install -g @anthropic-ai/claude-code
claude auth login
git clone -b feat/video-pipeline https://github.com/MrOOI/calm-companio-ai-studio.git
cd calm-companio-ai-studio
npm ci
```

   After the branch is merged, leave out `-b feat/video-pipeline`.

3. Copy `.env`, `.env.youtube-token.json` and `videos/` into the project folder.
4. Run:

```
npm run check
npm run schedule
npm run check
```

The first check reports only the daily schedule as missing. The second should end with `Ready.` Run `npm run schedule` again if you ever move or rename the project folder.

## Switch to another Claude account

Videos, keys and YouTube are not tied to Claude, so only the sign-in changes:

```
claude auth logout
claude auth login
npm run check
```

The daily job uses the new account from its next run. If you also use Claude inside VS Code, check that it shows the new account.

A new account does not see old chats or Claude's memory. What Claude needs to know is in `CLAUDE.md`, which it reads by itself. Start with: *"Read README.md and CLAUDE.md, run npm run check, and tell me the status."*

Claude writes the scripts and reviews the images, so the account needs a plan that includes Claude Code.

## Sign-ins that expire

| Sign-in | Lasts | Renew with |
|---|---|---|
| Claude | See `npm run check` | `claude auth login` |
| YouTube | 7 days while the Google app is in "Testing" | `npm run youtube login` |

Scheduled videos are still published after a sign-in expires. Only making or uploading new ones stops.

To remove the 7-day limit, publish the app in Google Cloud > Google Auth Platform > Audience. Google first asks for a homepage and a privacy policy address on the Branding page. Then sign in again.

## Set up from zero

Only needed if `.env` is lost. Copy `.env.example` to `.env` and fill in:

- **ElevenLabs:** Developers > API Keys. The narrator is the voice "SLARK history", which belongs to one ElevenLabs account. With another account, choose a new voice in `pipeline/config.ts`.
- **Cloudflare:** Workers AI > Use REST API. The free plan is enough.
- **Google Cloud:** enable YouTube Data API v3, create an OAuth client of type Desktop app, and add the channel's Google account under Audience > Test users.

Then run `npm run youtube login`.

## Limits

- Cloudflare gives 10,000 free units a day. A video uses about 1,700, or more when scenes are redone.
- ElevenLabs uses about 200 credits per video.
- When a limit runs out, the video waits and the next run continues it.

## Studio web page

`npm run dev` opens the older brand studio at http://localhost:3000. The daily videos do not need it.

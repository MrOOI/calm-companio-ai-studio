import { useState, type ReactNode } from 'react';
import { Bars, Line, type LiveVideo, type Overview, api, day, isUpcoming, media, number, time, usePanel } from './lib';

const shortTitle = (t: string) => t.replace(/\s*[|—]\s*Dota 2.*$/i, '').replace(/\s*#\w+/g, '');
const signed = (n: number) => (n > 0 ? `+${number(n)}` : number(n));

/** Change since the last saved day before today. */
function growth({ channel, history }: Overview) {
  const today = new Date().toLocaleDateString('sv');
  const before = Object.keys(history).filter((d) => d < today).sort().at(-1);
  if (!channel || !before) return null;
  return { since: before, subscribers: channel.subscribers - history[before].subscribers, views: channel.views - history[before].views };
}

function StatsProblem({ overview }: { overview: Overview | null }) {
  const problem = overview?.analytics?.problem;
  if (!problem) return null;
  return (
    <section className="panel">
      <h2>Watch time and retention are not connected yet</h2>
      {problem.kind === 'error' ? <p className="soft">YouTube answered: {problem.message}</p> : (
        <>
          <p className="soft">They show how much of each Short people watch before they swipe away, which matters most for growth. Setup is needed once:</p>
          <ol className="soft" style={{ margin: 0, paddingLeft: 20 }}>
            {problem.link && <li>Open <a href={problem.link} target="_blank" rel="noreferrer">YouTube Analytics API</a> and click Enable.</li>}
            <li>In <a href="#settings">Settings</a>, sign in to YouTube again and allow all permissions.</li>
          </ol>
        </>
      )}
    </section>
  );
}

function RefreshStats() {
  const { overview, loadingStats, refreshStats } = usePanel();
  return (
    <span className="row small soft">
      {overview?.at && `Updated ${time(overview.at)}`}
      <button onClick={refreshStats} disabled={loadingStats}>{loadingStats ? 'Loading…' : 'Refresh stats'}</button>
    </span>
  );
}

export function Dashboard() {
  const { state, overview } = usePanel();
  const channel = overview?.channel;
  const change = overview && growth(overview);
  const waiting = state.jobs.filter((j) => j.status === 'waiting');
  const upcoming = state.jobs.filter(isUpcoming).sort((a, b) => a.publishAt!.localeCompare(b.publishAt!));
  const failed = state.jobs.filter((j) => j.status === 'failed' || (j.status === 'unfinished' && j.error));
  const published = channel?.videos.filter((v) => v.privacy === 'public') ?? [];
  const days = overview?.analytics?.data?.days ?? [];
  const totals = Object.entries(overview?.history ?? {}).sort().map(([d, h]) => ({ day: d, value: h.views }));

  const todo: Array<{ key: string; text: ReactNode; link: ReactNode }> = [];
  if (overview?.error) todo.push({ key: 'yt', text: <span className="bad">{overview.error}</span>, link: <a href="#settings">Settings</a> });
  if (waiting.length) todo.push({ key: 'review', text: `${waiting.length} video${waiting.length > 1 ? 's' : ''} waiting for your approval`, link: <a href="#review">Review</a> });
  if (upcoming.length < 3) todo.push({ key: 'low', text: <span className="warn">Only {upcoming.length} day{upcoming.length === 1 ? '' : 's'} of videos scheduled</span>, link: <a href="#create">Create</a> });
  if (failed.length) todo.push({ key: 'failed', text: `Not finished: ${failed.map((f) => f.hero).join(', ')}`, link: <a href="#videos">Show</a> });
  if (!state.daily.on) todo.push({ key: 'daily', text: <span className="warn">The daily job is off</span>, link: <a href="#settings">Settings</a> });

  return (
    <>
      <div className="row apart"><h1>Dashboard</h1><RefreshStats /></div>
      <section className="figures" aria-label="Channel figures">
        <div><span className="soft">Subscribers</span><strong>{channel ? number(channel.subscribers) : '–'}</strong>{change && <span className="small soft">{signed(change.subscribers)} since {day(change.since)}</span>}</div>
        <div><span className="soft">Total views</span><strong>{channel ? number(channel.views) : '–'}</strong>{change && <span className="small soft">{signed(change.views)} since {day(change.since)}</span>}</div>
        <div><span className="soft">Public videos</span><strong>{channel ? published.length : '–'}</strong>{published.length > 0 && <span className="small soft">{number(Math.round(published.reduce((n, v) => n + v.views, 0) / published.length))} views on average</span>}</div>
        <div><span className="soft">Days scheduled</span><strong>{upcoming.length}</strong>{upcoming.length > 0 && <span className="small soft">until {day(upcoming.at(-1)!.publishAt!)}</span>}</div>
      </section>
      <div className="two">
        <div className="stack">
          {days.length > 1 ? (
            <section className="panel"><h2>Views per day, last 28 days</h2><Line points={days.map((d) => ({ day: d.day, value: d.views }))} unit="views" /></section>
          ) : totals.length > 1 && (
            <section className="panel"><h2>Total views over time</h2><Line points={totals} unit="views" /></section>
          )}
          {published.length > 0 && (
            <section className="panel">
              <h2>Most watched videos</h2>
              <Bars rows={[...published].sort((a, b) => b.views - a.views).slice(0, 8).map((v) => ({ name: shortTitle(v.title), hint: v.title, value: v.views }))} />
              <a href="#videos">All videos and numbers</a>
            </section>
          )}
          {overview?.analytics?.data?.sources.length ? (
            <section className="panel"><h2>Where viewers come from</h2><Bars rows={overview.analytics.data.sources.slice(0, 6).map((s) => ({ name: s.name, value: s.views }))} /></section>
          ) : null}
          <StatsProblem overview={overview} />
        </div>
        <div className="stack">
          <section className="panel">
            <h2>Next on YouTube</h2>
            {upcoming[0] ? (
              <div className="next">
                <img className="poster" src={media(upcoming[0], 'thumbnail.jpg')} alt="" />
                <div><h3>{upcoming[0].hero}</h3><p className="soft">{day(upcoming[0].publishAt!)}, {time(upcoming[0].publishAt!)}</p><p className="small soft">{upcoming[0].upload?.title}</p></div>
              </div>
            ) : <p className="soft">Nothing is scheduled. Approve a video to fill the next day.</p>}
          </section>
          <section className="panel">
            <h2>To do</h2>
            {todo.length ? <ul className="todo">{todo.map((t) => <li key={t.key}><span>{t.text}</span>{t.link}</li>)}</ul> : <p className="soft">Nothing. Everything is running.</p>}
            <p className="small soft">{state.daily.next ? `Next videos are made ${day(state.daily.next)} at ${time(state.daily.next)}.` : ''}</p>
          </section>
        </div>
      </div>
    </>
  );
}

type Sort = 'date' | 'views' | 'likes' | 'comments' | 'perDay' | 'watched';

export function Videos() {
  const { state, overview, act, ask, busy } = usePanel();
  const [sort, setSort] = useState<Sort>('date');
  const [find, setFind] = useState('');
  const watch = overview?.analytics?.data?.videos;
  const perDay = (v: LiveVideo) => v.views / Math.max(1, (Date.now() - Date.parse(v.publishedAt)) / 86400_000);
  const value: Record<Sort, (v: LiveVideo) => number> = {
    date: (v) => Date.parse(v.publishAt ?? v.publishedAt), views: (v) => v.views, likes: (v) => v.likes, comments: (v) => v.comments,
    perDay: (v) => (v.privacy === 'public' ? perDay(v) : 0), watched: (v) => watch?.[v.id]?.watchedPercent ?? 0,
  };
  const live = (overview?.channel?.videos ?? [])
    .filter((v) => v.title.toLowerCase().includes(find.toLowerCase()))
    .sort((a, b) => value[sort](b) - value[sort](a));
  const local = state.jobs.filter((j) => j.status !== 'uploaded');
  const head = (key: Sort, label: string, right = true) => (
    <th className={right ? 'n' : ''} aria-sort={sort === key ? 'descending' : undefined}><button onClick={() => setSort(key)}>{label}{sort === key ? ' ↓' : ''}</button></th>
  );
  const LOCAL = { unfinished: 'Not finished', failed: 'Failed', waiting: 'Waiting for review', rejected: 'Not used', uploaded: '' };

  return (
    <>
      <div className="row apart"><h1>Videos and stats</h1><RefreshStats /></div>
      <StatsProblem overview={overview} />
      <section className="stack">
        <div className="row apart">
          <h2>On YouTube</h2>
          <input id="find-video" type="search" placeholder="Find a title" aria-label="Find a title" value={find} onChange={(e) => setFind(e.target.value)} style={{ maxWidth: 260 }} />
        </div>
        {overview?.error && <p className="bad">{overview.error}</p>}
        <div className="wide">
          <table>
            <thead><tr><th /><th>Title</th>{head('date', 'Published', false)}{head('views', 'Views')}{head('perDay', 'Views a day')}{head('likes', 'Likes')}{head('comments', 'Comments')}{watch && head('watched', 'Watched')}</tr></thead>
            <tbody>
              {live.map((v) => (
                <tr key={v.id}>
                  <td><img className="thumb" src={v.thumbnail} alt="" loading="lazy" /></td>
                  <td className="title"><a href={`https://youtu.be/${v.id}`} target="_blank" rel="noreferrer">{v.title}</a></td>
                  <td>{v.privacy === 'public' ? day(v.publishedAt) : v.publishAt ? <span className="soft">Scheduled {day(v.publishAt)}</span> : <span className="soft">{v.privacy === 'unlisted' ? 'Unlisted' : 'Private'}</span>}</td>
                  <td className="n">{number(v.views)}</td>
                  <td className="n">{v.privacy === 'public' ? perDay(v).toFixed(1) : '–'}</td>
                  <td className="n">{number(v.likes)}</td>
                  <td className="n">{number(v.comments)}</td>
                  {watch && <td className="n">{watch[v.id] ? `${Math.round(watch[v.id].watchedPercent)}%` : '–'}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {overview?.channel && !live.length && <p className="soft">No video matches.</p>}
      </section>
      {local.length > 0 && (
        <section className="stack">
          <h2>Only on this PC</h2>
          <div className="wide">
            <table>
              <thead><tr><th>Hero</th><th>Status</th><th>Details</th><th /></tr></thead>
              <tbody>
                {local.map((v) => (
                  <tr key={v.name}>
                    <td>{v.hero}<div className="small soft">{day(v.createdAt)}</div></td>
                    <td>{LOCAL[v.status]}</td>
                    <td className="title small soft">{v.error?.slice(0, 220) || v.rejected || v.hook?.spoken}</td>
                    <td className="n">
                      {v.status === 'waiting' && <a href="#review">Review</a>}
                      {v.status === 'rejected' && v.hasVideo && (
                        <button disabled={busy} onClick={async () => {
                          if ((await ask({ title: `Bring ${v.hero} back?`, text: 'The video returns to the review list. Nothing is published.', yes: 'Bring back' })) !== null) {
                            await act(() => api(`jobs/${v.name}/restore`, {}), `${v.hero} is back in the review list.`);
                          }
                        }}>Bring back</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

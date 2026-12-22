import { useEffect, useState } from 'react';
import { type Video, api, day, isUpcoming, media, time, usePanel } from './lib';

function Texts({ video, onDirty }: { video: Video; onDirty: (dirty: boolean) => void }) {
  const { act, busy } = usePanel();
  const saved = { title: video.text!.title, description: video.text!.description, tags: video.text!.tags.join(', '), pinnedComment: video.text!.pinnedComment };
  const [form, setForm] = useState(saved);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
  const save = () =>
    act(() => api(`jobs/${video.name}/text`, { ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) }), 'Texts saved.');
  return (
    <section className="panel">
      <h2>Texts for YouTube</h2>
      <label>Title<input id="title" value={form.title} maxLength={100} onChange={set('title')} /></label>
      <p className="small soft">On YouTube: {video.upload?.title}</p>
      <label>Description<textarea id="description" rows={5} value={form.description} onChange={set('description')} /></label>
      <label>Tags, separated by commas<textarea id="tags" rows={2} value={form.tags} onChange={set('tags')} /></label>
      <label>Comment to pin<textarea id="comment" rows={2} value={form.pinnedComment} onChange={set('pinnedComment')} /></label>
      <div className="row">
        <button onClick={save} disabled={!dirty || busy}>Save texts</button>
        {dirty && <button className="link" onClick={() => setForm(saved)}>Undo changes</button>}
      </div>
    </section>
  );
}

function ReviewOne({ video }: { video: Video }) {
  const { state, ask, act, busy } = usePanel();
  const [dirty, setDirty] = useState(false);
  const running = !!state.run?.running || state.otherRun;
  const slot = state.nextSlot;
  const locked = busy || dirty || running;

  const approve = async (when: string) => {
    const now = when === 'now';
    const answer = await ask({
      title: now ? `Publish ${video.hero} now?` : `Schedule ${video.hero}?`,
      text: now
        ? <>“{video.upload?.title}” becomes <b>public on your channel immediately</b>.</>
        : <>“{video.upload?.title}” is uploaded now and becomes <b>public on {day(slot)} at {time(slot)}</b>.</>,
      yes: now ? 'Publish now' : 'Schedule',
    });
    if (answer !== null) await act(() => api(`jobs/${video.name}/approve`, { when }), now ? `${video.hero} is published.` : `${video.hero} is scheduled for ${day(slot)}.`);
  };
  const reject = async () => {
    const reason = await ask({ title: `Reject ${video.hero}?`, text: 'It will not be uploaded. Your reason teaches the next videos.', yes: 'Reject', danger: true, field: { label: 'What is wrong with it?' } });
    if (reason !== null) await act(() => api(`jobs/${video.name}/reject`, { reason }), `${video.hero} is rejected.`);
  };
  const redo = async (step: string, what: string, scene?: number) => {
    const answer = await ask({ title: `Remake ${what}?`, text: 'The current version is replaced. The rest of the video stays, and it is edited again.', yes: 'Remake' });
    if (answer !== null) await act(() => api('run', { kind: 'redo', job: video.name, step, scene }), `Remaking ${what}…`);
  };

  return (
    <div className="review">
      <div className="stack">
        <video key={video.version} src={media(video, 'video.mp4')} poster={media(video, 'thumbnail.jpg')} controls playsInline preload="metadata" />
        <button className="main" disabled={locked} onClick={() => approve(slot)}>Approve for {day(slot)}, {time(slot)}</button>
        <div className="row">
          <button style={{ flex: 1 }} disabled={locked} onClick={() => approve('now')}>Publish now</button>
          <button style={{ flex: 1 }} className="danger" disabled={busy || running} onClick={reject}>Reject</button>
        </div>
        {dirty && <p className="small warn">Save or undo your text changes first.</p>}
      </div>
      <div className="stack">
        <section className="panel">
          <h2>{video.hook?.spoken}</h2>
          <p className="soft">{video.report?.seconds.toFixed(0)} seconds. The judge gave this hook {video.hook?.score} out of 10: {video.hook?.why}</p>
          {video.report?.problems.length ? <ul className="warn">{video.report.problems.map((p) => <li key={p}>Please look: {p}</li>)}</ul> : null}
        </section>
        <section className="panel">
          <h2>Scenes</h2>
          <ul className="scenes">
            {video.scenes.map((s, i) => (
              <li key={i}>
                <img className="poster" src={media(video, `scene-${String(i + 1).padStart(2, '0')}.jpg`)} alt={`Scene ${i + 1}`} loading="lazy" />
                <span className="small">{s}</span>
                <button disabled={busy || running} onClick={() => redo('images', `picture ${i + 1}`, i + 1)}>New picture</button>
              </li>
            ))}
          </ul>
          <div className="row">
            <button disabled={busy || running} onClick={() => redo('voice', 'the voice')}>New voice recording</button>
            <button disabled={busy || running} onClick={() => redo('script', 'the script, voice and pictures')}>New script</button>
            <button disabled={busy || running} onClick={() => redo('hook', 'the whole video with a new hook')}>New hook</button>
          </div>
        </section>
        <Texts key={video.version + (video.text?.title ?? '')} video={video} onDirty={setDirty} />
      </div>
    </div>
  );
}

export function Review() {
  const { state } = usePanel();
  const waiting = state.jobs.filter((j) => j.status === 'waiting').reverse();
  const [name, setName] = useState('');
  const video = waiting.find((v) => v.name === name) ?? waiting[0];
  return (
    <>
      <h1>Review</h1>
      {!video ? (
        <section className="panel">
          <h2>Nothing to review</h2>
          <p className="soft">{state.daily.next ? `New videos are made ${day(state.daily.next)} at ${time(state.daily.next)}.` : 'The daily job is off.'} You can also <a href="#create">make one now</a>.</p>
        </section>
      ) : (
        <>
          {waiting.length > 1 && (
            <div className="tabs">{waiting.map((v) => <button key={v.name} aria-pressed={v === video} onClick={() => setName(v.name)}>{v.hero}</button>)}</div>
          )}
          <ReviewOne key={video.name} video={video} />
        </>
      )}
    </>
  );
}

export function Schedule() {
  const { state, ask, act, busy } = usePanel();
  const upcoming = state.jobs.filter(isUpcoming).sort((a, b) => a.publishAt!.localeCompare(b.publishAt!));
  const utcDay = (iso: string) => new Date(iso).toISOString().slice(0, 10);
  const rows: Array<{ date: string; videos: Video[] }> = [];
  if (upcoming.length) {
    const last = utcDay(upcoming.at(-1)!.publishAt!);
    const first = [utcDay(upcoming[0].publishAt!), utcDay(state.nextSlot)].sort()[0];
    for (let t = Date.parse(first); t <= Date.parse(last); t += 86400_000) {
      const date = utcDay(new Date(t).toISOString());
      rows.push({ date, videos: upcoming.filter((v) => utcDay(v.publishAt!) === date) });
    }
  }
  const empty = rows.filter((r) => !r.videos.length).length;

  const move = async (v: Video) => {
    const today = new Date().toISOString().slice(0, 10);
    const answer = await ask({
      title: `Move ${v.hero}`, text: 'If another video has that day, the two swap places.', yes: 'Move',
      field: { label: 'New day', type: 'date', value: utcDay(v.publishAt!), min: today },
    });
    if (answer && answer !== utcDay(v.publishAt!)) await act(() => api(`jobs/${v.name}/move`, { day: answer }), `${v.hero} moved to ${day(`${answer}T16:30:00Z`)}.`);
  };
  const publish = async (v: Video) => {
    const answer = await ask({ title: `Publish ${v.hero} now?`, text: <>“{v.upload?.title}” becomes <b>public immediately</b>. Its day stays empty until you fill it.</>, yes: 'Publish now' });
    if (answer !== null) await act(() => api(`jobs/${v.name}/publish`, {}), `${v.hero} is public.`);
  };
  const remove = async (v: Video) => {
    const answer = await ask({
      title: `Delete ${v.hero} from YouTube?`, text: 'This cannot be undone on YouTube. The video file stays on this PC.', yes: 'Delete', danger: true,
      field: { label: `Type ${v.hero} to confirm`, mustBe: v.hero },
    });
    if (answer !== null) await act(() => api(`jobs/${v.name}/delete`, { confirm: answer }), `${v.hero} is deleted from YouTube.`);
  };
  const close = async () => {
    const moves = await api<Array<{ name: string; publishAt: string }>>('gaps').catch(() => []);
    if (!moves.length) return;
    const answer = await ask({
      title: 'Fill the empty days?', yes: 'Move them',
      text: <ul>{moves.map((m) => <li key={m.name}>{state.jobs.find((j) => j.name === m.name)?.hero}: {day(m.publishAt)}</li>)}</ul>,
    });
    if (answer !== null) await act(() => api('gaps', {}), 'The empty days are filled.');
  };

  return (
    <>
      <div className="row apart">
        <h1>Schedule</h1>
        {empty > 0 && <button disabled={busy} onClick={close}>Fill {empty} empty day{empty > 1 ? 's' : ''}</button>}
      </div>
      {!rows.length && <section className="panel"><h2>Nothing is scheduled</h2><p className="soft">Approve a video in <a href="#review">Review</a> to give it the next day.</p></section>}
      <div className="days">
        {rows.map(({ date, videos }) =>
          videos.length ? videos.map((v) => (
            <div className="day" key={v.name}>
              <div><b>{day(v.publishAt!)}</b><div className="small soft">{time(v.publishAt!)}</div></div>
              <img className="poster" src={media(v, 'thumbnail.jpg')} alt="" />
              <div><h3>{v.hero}</h3><p className="small soft">{v.upload?.title}</p></div>
              <div className="row">
                <a className="small" href={`https://studio.youtube.com/video/${v.videoId}/edit`} target="_blank" rel="noreferrer">Open in Studio</a>
                <button disabled={busy} onClick={() => move(v)}>Move</button>
                <button disabled={busy} onClick={() => publish(v)}>Publish now</button>
                <button disabled={busy} className="danger" onClick={() => remove(v)}>Delete</button>
              </div>
            </div>
          )) : (
            <div className="day empty" key={date}><b>{day(`${date}T16:30:00Z`)}</b><span className="soft">No video</span></div>
          )
        )}
      </div>
    </>
  );
}

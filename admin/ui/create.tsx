import { useEffect, useRef, useState } from 'react';
import { type Run, api, errorText, usePanel } from './lib';

interface Hero { name: string; slug: string; place: number }

function Progress() {
  const { state } = usePanel();
  const [log, setLog] = useState<{ run: Run | null; daily: string[] } | null>(null);
  const box = useRef<HTMLPreElement>(null);
  const running = !!state.run?.running || state.otherRun;
  useEffect(() => {
    const load = () => api<{ run: Run | null; daily: string[] }>('log').then(setLog).catch(() => {});
    void load();
    if (!running) return;
    const id = setInterval(load, 2000);
    return () => { clearInterval(id); void load(); };
  }, [running]);
  const lines = log?.run?.log ?? log?.daily ?? [];
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [lines.length]);
  if (!lines.length) return null;
  const run = log?.run;
  return (
    <section className="panel">
      <h2>{run ? `${run.label}${run.running ? '' : run.ok ? ': finished' : ': did not finish'}` : 'Last daily job'}</h2>
      <pre className="log" ref={box} tabIndex={0}>{lines.join('\n').trim()}</pre>
    </section>
  );
}

export function Create() {
  const { state, ask, act, busy } = usePanel();
  const [heroes, setHeroes] = useState<Hero[] | null>(null);
  const [problem, setProblem] = useState('');
  const [find, setFind] = useState('');
  const made = state.jobs.length;
  useEffect(() => { api<Hero[]>('heroes').then(setHeroes, (e) => setProblem(errorText(e))); }, [made]);
  const running = !!state.run?.running || state.otherRun;
  const unfinished = state.jobs.filter((j) => j.status === 'unfinished');
  const next = heroes?.find((h) => h.place === 1);
  const left = heroes?.filter((h) => h.place).length;

  const make = async (hero?: Hero) => {
    const answer = await ask({
      title: hero ? `Make a video about ${hero.name}?` : 'Make the next video?',
      text: `It takes about 3 minutes and uses about 200 voice credits. It then waits in Review; nothing is published.${hero && !hero.place ? ' Your channel already has a video of this hero.' : ''}`,
      yes: 'Make video',
    });
    if (answer !== null) await act(() => api('run', { kind: 'make', hero: hero?.slug }), 'Started. You can follow it below.');
  };
  const daily = async () => {
    const answer = await ask({ title: 'Run the daily job now?', text: 'It makes up to 3 videos, until 10 days are covered. Nothing is published.', yes: 'Run now' });
    if (answer !== null) await act(() => api('run', { kind: 'daily' }), 'The daily job has started.');
  };

  return (
    <>
      <h1>Create</h1>
      <section className="panel">
        <h2>{unfinished.length ? `Continue: ${unfinished[0].hero}` : next ? `Next hero: ${next.name}` : 'Next hero'}</h2>
        <p className="soft">{unfinished[0]?.error ? `It stopped earlier: ${unfinished[0].error.slice(0, 160)}` : 'Heroes your channel does not have yet, most played first.'}</p>
        <div className="row">
          <button className="main" disabled={busy || running} onClick={() => make()}>{unfinished.length ? 'Continue this video' : 'Make this video'}</button>
          <button disabled={busy || running} onClick={daily}>Run the daily job now</button>
        </div>
      </section>
      <Progress />
      <section className="stack">
        <div className="row apart">
          <h2>Choose a hero{left !== undefined && <span className="soft"> ({left} left)</span>}</h2>
          <input id="find-hero" type="search" placeholder="Find a hero" aria-label="Find a hero" value={find} onChange={(e) => setFind(e.target.value)} style={{ maxWidth: 260 }} />
        </div>
        {problem && <p className="bad">{problem}</p>}
        <div className="heroes">
          {heroes?.filter((h) => h.name.toLowerCase().includes(find.trim().toLowerCase())).map((h) => (
            <button key={h.slug} disabled={busy || running} onClick={() => make(h)}>
              <img src={`https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/${h.slug}.png`} alt="" loading="lazy" style={h.place ? undefined : { opacity: 0.4 }} />
              <span>{h.name}<br /><span className="small soft" style={{ padding: 0, fontWeight: 400 }}>{h.place ? `Number ${h.place} in line` : 'Already on the channel'}</span></span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

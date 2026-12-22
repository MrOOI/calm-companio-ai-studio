import { useCallback, useEffect, useState } from 'react';
import { api, day, errorText, time, usePanel } from './lib';

interface Check { name: string; ok: boolean; text: string; fix: string }
interface ChannelDiff { title: string; banner: boolean; canApply: boolean; changes: Array<{ label: string; lines: Array<{ field: string; before: string; after: string }> }> }

export function Settings() {
  const { state, ask, act, busy } = usePanel();
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [diff, setDiff] = useState<ChannelDiff | null>(null);
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState('');
  const running = !!state.run?.running || state.otherRun;

  const check = useCallback(async () => {
    setLoading('checks');
    await api<Check[]>('checks').then(setChecks, (e) => setProblem(errorText(e)));
    setLoading('');
  }, []);
  useEffect(() => { if (!running) void check(); }, [check, running]);

  const compare = async () => {
    setLoading('channel');
    setProblem('');
    await api<ChannelDiff>('channel').then(setDiff, (e) => setProblem(errorText(e)));
    setLoading('');
  };
  const apply = async () => {
    const answer = await ask({ title: 'Change the live channel?', text: 'All changes shown on this page are applied. The old texts are saved on this PC first.', yes: 'Apply all' });
    if (answer === null) return;
    await act(async () => {
      const result = await api<{ ok: boolean; log: string[] }>('channel', {});
      if (!result.ok) throw new Error(result.log.join(' ').trim());
    }, 'The channel is updated.');
    setDiff(null);
  };
  const login = async () => {
    const answer = await ask({ title: 'Sign in to YouTube?', text: 'Google opens in your browser. Choose the Dota Mythos channel and allow all permissions.', yes: 'Open Google' });
    if (answer !== null) await act(() => api('run', { kind: 'login' }), 'Finish the sign-in in the new browser tab.');
  };
  const schedule = async (on: boolean) => {
    const answer = await ask({
      title: on ? 'Turn the daily job on?' : 'Turn the daily job off?',
      text: on ? 'Every day at 10:00 this PC makes up to 3 videos for you to review.' : 'No new videos are made. Videos already scheduled are still published.',
      yes: on ? 'Turn on' : 'Turn off',
    });
    if (answer !== null) await act(() => api('run', { kind: 'schedule', on }), on ? 'Turning it on…' : 'Turning it off…');
  };

  return (
    <>
      <h1>Settings</h1>
      {problem && <p className="bad" role="alert">{problem}</p>}
      <section className="panel">
        <div className="row apart">
          <h2>Daily job: {state.daily.on ? 'on' : 'off'}</h2>
          <button disabled={busy || running} onClick={() => schedule(!state.daily.on)}>{state.daily.on ? 'Turn off' : 'Turn on'}</button>
        </div>
        <p className="soft">{state.daily.next ? `Next run: ${day(state.daily.next)} at ${time(state.daily.next)}. This PC must be on; if it was off, the job runs later.` : 'No videos are made automatically.'}</p>
      </section>
      <section className="panel">
        <div className="row apart">
          <h2>Connections</h2>
          <span className="row">
            <button disabled={busy || running} onClick={login}>Sign in to YouTube</button>
            <button disabled={!!loading} onClick={check}>{loading === 'checks' ? 'Checking…' : 'Check again'}</button>
          </span>
        </div>
        {!checks ? <p className="soft">Checking…</p> : (
          <ul className="checks">
            {checks.map((c) => (
              <li key={c.name}>
                <span className={c.ok ? 'good' : 'bad'} aria-label={c.ok ? 'Ready' : 'Problem'}>{c.ok ? '✓' : '✗'}</span>
                <b>{c.name}</b>
                <span className="soft">{c.text}{!c.ok && <><br /><span className="warn">{c.fix}</span></>}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="small soft">Claude can only be renewed in a terminal: <code>claude auth login</code>. Keys stay in the <code>.env</code> file and are never shown here.</p>
      </section>
      <section className="panel">
        <div className="row apart">
          <h2>Channel page</h2>
          <button disabled={!!loading || busy} onClick={compare}>{loading === 'channel' ? 'Comparing…' : 'Compare with my plan'}</button>
        </div>
        <p className="soft">Compares the live description, keywords, banner, playlists and older videos with <code>pipeline/channel-plan.ts</code>.</p>
        {diff && !diff.changes.length && !diff.banner && <p className="good">{diff.title} already matches the plan.</p>}
        {diff && (diff.changes.length > 0 || diff.banner) && (
          <>
            {diff.changes.map((c) => (
              <div key={c.label} className="stack">
                <h3>{c.label}</h3>
                {c.lines.map((l) => <div key={l.field} className="diff small"><b>{l.field}</b><span className="bad">− {l.before || '(empty)'}</span><span className="good">+ {l.after}</span></div>)}
              </div>
            ))}
            {diff.banner && <h3>New banner</h3>}
            {diff.canApply ? <button className="main" disabled={busy} onClick={apply}>Apply all to the live channel</button> : <p className="warn">Sign in to YouTube again and allow all permissions first.</p>}
          </>
        )}
      </section>
    </>
  );
}

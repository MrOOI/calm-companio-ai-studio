import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { type Ask, Dialog, type Overview, PanelContext, type State, api, day, errorText, isUpcoming, time } from './lib';
import { Create } from './create';
import { Dashboard, Videos } from './stats';
import { Review, Schedule } from './publishing';
import { Settings } from './settings';

const PAGES = { dashboard: Dashboard, review: Review, schedule: Schedule, videos: Videos, create: Create, settings: Settings };
const LABELS: Record<Page, string> = { dashboard: 'Dashboard', review: 'Review', schedule: 'Schedule', videos: 'Videos and stats', create: 'Create', settings: 'Settings' };
type Page = keyof typeof PAGES;
const currentPage = (): Page => { const p = location.hash.slice(1); return p in PAGES ? (p as Page) : 'dashboard'; };

function App() {
  const [page, setPage] = useState<Page>(currentPage);
  const [state, setState] = useState<State | null>(null);
  const [offline, setOffline] = useState('');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [question, setQuestion] = useState<{ ask: Ask; answer: (v: string | null) => void } | null>(null);
  const [toast, setToast] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      setState(await api<State>('state'));
      setOffline('');
    } catch (e) {
      setOffline(errorText(e));
    }
  }, []);
  const loadStats = useCallback(async (fresh: boolean) => {
    setLoadingStats(true);
    try {
      setOverview(await api<Overview>(`overview${fresh ? '?fresh=1' : ''}`));
    } catch (e) {
      setToast({ text: errorText(e), bad: true });
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const running = !!state?.run?.running || !!state?.otherRun;
  useEffect(() => { void reload(); void loadStats(false); }, [reload, loadStats]);
  useEffect(() => {
    const id = setInterval(() => !document.hidden && void reload(), running ? 3000 : 15000);
    return () => clearInterval(id);
  }, [reload, running]);
  useEffect(() => {
    const change = () => { setPage(currentPage()); scrollTo(0, 0); };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.bad ? 12000 : 5000);
    return () => clearTimeout(id);
  }, [toast]);
  // Say when a job that was running has ended.
  const before = useRef(false);
  useEffect(() => {
    const run = state?.run;
    if (before.current && run && !run.running) {
      setToast(run.ok ? { text: `Finished: ${run.label}` } : { text: `Did not finish: ${run.label}. The reason is on the Create page.`, bad: true });
      if (run.ok && run.label.startsWith('Signing')) void loadStats(true);
    }
    before.current = !!run?.running;
  }, [state, loadStats]);

  if (!state) return <main><p className="soft">{offline || 'Opening the panel…'}</p></main>;

  const ask = (a: Ask) => new Promise<string | null>((resolve) => setQuestion({ ask: a, answer: (v) => { setQuestion(null); resolve(v); } }));
  const act = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      setToast({ text: done });
      return true;
    } catch (e) {
      setToast({ text: errorText(e), bad: true });
      return false;
    } finally {
      await reload();
      setBusy(false);
      void loadStats(false);
    }
  };
  const waiting = state.jobs.filter((j) => j.status === 'waiting').length;
  const next = state.jobs.filter(isUpcoming).sort((a, b) => a.publishAt!.localeCompare(b.publishAt!))[0];
  const Current = PAGES[page];

  return (
    <PanelContext.Provider value={{ state, overview, loadingStats, reload, refreshStats: () => loadStats(true), ask, act, busy }}>
      <div className="shell">
        <header className="side">
          <div className="brand">Dota Mythos</div>
          <nav aria-label="Pages">
            {(Object.keys(PAGES) as Page[]).map((p) => (
              <a key={p} href={`#${p}`} aria-current={p === page ? 'page' : undefined}>
                {LABELS[p]}
                {p === 'review' && waiting > 0 && <span className="count" aria-label={`${waiting} waiting`}>{waiting}</span>}
              </a>
            ))}
          </nav>
          <div className="foot small soft">
            <span>Next on YouTube</span>
            <span>{next ? `${next.hero}, ${day(next.publishAt!)} ${time(next.publishAt!)}` : 'Nothing scheduled'}</span>
          </div>
        </header>
        <main>
          {offline && <p className="bad" role="alert">{offline}</p>}
          {running && (
            <div className="runbar" role="status">
              <span className="row"><span className="spin" />{state.run?.running ? state.run.label : 'The scheduled job is making videos'}</span>
              <span className="row">
                <a href="#create">Show progress</a>
                {state.run?.running && <button onClick={() => act(() => api('stop', {}), 'Stopping…')}>Stop</button>}
              </span>
            </div>
          )}
          <Current />
        </main>
      </div>
      {question && <Dialog key={question.ask.title} ask={question.ask} close={question.answer} />}
      {toast && <div className={`toast ${toast.bad ? 'bad' : ''}`} role={toast.bad ? 'alert' : 'status'}>{toast.text}</div>}
    </PanelContext.Provider>
  );
}

createRoot(document.getElementById('root')!).render(<App />);

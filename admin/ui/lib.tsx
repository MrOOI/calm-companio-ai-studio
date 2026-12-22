import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export interface Video {
  name: string; hero: string; createdAt: string; status: 'unfinished' | 'failed' | 'waiting' | 'rejected' | 'uploaded';
  videoId: string | null; publishAt: string | null;
  text: { title: string; description: string; tags: string[]; pinnedComment: string } | null;
  upload: { title: string; description: string; tags: string[] } | null;
  hook: { spoken: string; score: number; why: string; style: string } | null;
  scenes: string[]; images: number; report: { seconds: number; lufs: number; problems: string[] } | null;
  error: string | null; rejected: string | null; hasVideo: boolean; version: number;
}
export interface Run { label: string; running: boolean; startedAt: string; ok: boolean | null; log?: string[] }
export interface State { jobs: Video[]; nextSlot: string; run: Run | null; otherRun: boolean; daily: { on: boolean; next: string | null } }
export interface LiveVideo { id: string; title: string; thumbnail: string; publishedAt: string; privacy: string; publishAt?: string; views: number; likes: number; comments: number }
export interface Overview {
  channel: { title: string; handle: string; subscribers: number; views: number; videos: LiveVideo[] } | null;
  analytics?: {
    data: { days: Array<{ day: string; views: number; minutes: number; subscribers: number }>; videos: Record<string, { watchedPercent: number; seconds: number; subscribers: number }>; sources: Array<{ name: string; views: number }> } | null;
    problem: { kind: 'disabled' | 'sign-in' | 'error'; link?: string; message?: string } | null;
  };
  history: Record<string, { subscribers: number; views: number; videos: Record<string, number> }>;
  error?: string; at?: string;
}

export async function api<T = unknown>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${url}`, body === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Panel': '1' }, body: JSON.stringify(body),
    });
  } catch {
    throw new Error('The panel is closed. Start it again with: npm run admin');
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`);
  return data as T;
}

export const number = (n: number) => n.toLocaleString('en-US');
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
export const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
export const media = (v: Video, file: string) => `/media/${encodeURIComponent(v.name)}/${file}?v=${v.version}`;
export const isUpcoming = (v: Video) => v.status === 'uploaded' && !!v.publishAt && Date.parse(v.publishAt) > Date.now();
export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export interface Ask { title: string; text: ReactNode; yes: string; danger?: boolean; field?: { label: string; type?: string; value?: string; min?: string; mustBe?: string } }
interface Panel {
  state: State; overview: Overview | null; loadingStats: boolean;
  reload: () => Promise<void>; refreshStats: () => Promise<void>;
  /** Shows a confirmation. Resolves to the typed text, or null when cancelled. */
  ask: (a: Ask) => Promise<string | null>;
  /** Runs an action, reports the result and reloads. */
  act: (work: () => Promise<unknown>, done: string) => Promise<boolean>;
  busy: boolean;
}
export const PanelContext = createContext<Panel>(null!);
export const usePanel = () => useContext(PanelContext);

export function Dialog({ ask, close }: { ask: Ask; close: (answer: string | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(ask.field?.value ?? '');
  useEffect(() => ref.current?.showModal(), []);
  const { field } = ask;
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); close(null); }} aria-labelledby="ask-title">
      <form onSubmit={(e) => { e.preventDefault(); close(value); }}>
        <h2 id="ask-title">{ask.title}</h2>
        <div className="soft">{ask.text}</div>
        {field && (
          <label>
            {field.label}
            <input id="ask-field" type={field.type ?? 'text'} min={field.min} value={value} onChange={(e) => setValue(e.target.value)} autoFocus autoComplete="off" required={field.type === 'date'} />
          </label>
        )}
        <div className="row">
          <button type="button" onClick={() => close(null)}>Cancel</button>
          <button type="submit" className={ask.danger ? 'danger' : 'main'} disabled={!!field?.mustBe && value !== field.mustBe}>{ask.yes}</button>
        </div>
      </form>
    </dialog>
  );
}

/** Horizontal bars for one measure. The value stands beside each bar, so it needs no axis. */
export function Bars({ rows }: { rows: Array<{ name: string; value: number; hint?: string }> }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="bars">
      {rows.map((r) => (
        <li key={r.name} title={`${r.hint ?? r.name}: ${number(r.value)}`}>
          <span className="name">{r.name}</span>
          <span><span className="bar" style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="nums">{number(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export function Line({ points, unit }: { points: Array<{ day: string; value: number }>; unit: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  const [H, L, R, T, B] = [210, 52, 12, 14, 28];
  const values = points.map((p) => p.value);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  // Totals that never come near zero get their own range; daily counts start at zero.
  const min = low > high * 0.5 && low !== high ? low : 0;
  const max = Math.max(high, min + 1);
  const x = (i: number) => L + (points.length < 2 ? 0 : (i / (points.length - 1)) * (width - L - R));
  const y = (v: number) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const label = (d: string) => new Date(`${d}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const move = (clientX: number) => {
    const left = clientX - box.current!.getBoundingClientRect().left;
    setAt(Math.max(0, Math.min(points.length - 1, Math.round(((left - L) / (width - L - R)) * (points.length - 1)))));
  };
  return (
    <div className="line" ref={box} onPointerMove={(e) => move(e.clientX)} onPointerLeave={() => setAt(null)}>
      <svg role="img" aria-label={`${unit} per day, from ${label(points[0].day)} to ${label(points.at(-1)!.day)}. Highest: ${number(high)}.`}>
        {[min, max].map((v) => (
          <g key={v}>
            <line x1={L} x2={width - R} y1={y(v)} y2={y(v)} stroke="var(--line)" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end">{number(Math.round(v))}</text>
          </g>
        ))}
        <polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
        <text x={L} y={H - 6}>{label(points[0].day)}</text>
        <text x={width - R} y={H - 6} textAnchor="end">{label(points.at(-1)!.day)}</text>
        {at !== null && points[at] && (
          <>
            <line x1={x(at)} x2={x(at)} y1={T} y2={H - B} stroke="var(--soft)" />
            <circle cx={x(at)} cy={y(points[at].value)} r="5" fill="var(--gold)" stroke="var(--panel)" strokeWidth="2" />
          </>
        )}
      </svg>
      {at !== null && points[at] && (
        <div className="tip" style={x(at) > width / 2 ? { right: width - x(at) + 10 } : { left: x(at) + 10 }}>
          {label(points[at].day)}: <strong>{number(points[at].value)}</strong> {unit}
        </div>
      )}
    </div>
  );
}

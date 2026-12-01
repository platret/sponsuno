// Shared UI building blocks. Keep them small and dumb; views compose them.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import { navigate } from '../lib/router';
import { STAGE_LABEL } from '../lib/store';
import type { Criterion, Stage, Tint } from '../data/types';

/** In-app link: plain <a href> for middle-click and accessibility, client-side navigation on a normal click. */
export function Link({ to, children, onClick, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={to}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

export function Avatar({ initials, tint, size, label }: { initials: string; tint: Tint; size?: 'sm' | 'lg' | 'xl'; label?: string }) {
  return (
    <span className={`avatar${size ? ` avatar-${size}` : ''}`} data-tint={tint} aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'img' : undefined}>
      {initials}
    </span>
  );
}

export function StagePill({ stage }: { stage: Stage }) {
  return (
    <span className="stage" data-stage={stage}>
      {STAGE_LABEL[stage]}
    </span>
  );
}

export function MatchMeter({ criteria, large }: { criteria: Criterion[]; large?: boolean; hideLabel?: boolean }) {
  const score = criteria.filter((c) => c.state === 'match').length;
  const label = `${score} von 4 Kriterien erfüllt`;
  const word = { match: 'erfüllt', partial: 'teilweise', miss: 'nicht erfüllt' } as const;
  const title = `${label}: ${criteria.map((c) => `${c.label} ${word[c.state]}`).join(', ')}`;
  return (
    <span className={`meter${large ? ' meter-lg' : ''}`} title={title}>
      <span className="meter-dots" aria-hidden="true">
        {/* Filled first, then partial, then empty: the count reads at a glance */}
        {[...criteria]
          .sort((a, b) => ['match', 'partial', 'miss'].indexOf(a.state) - ['match', 'partial', 'miss'].indexOf(b.state))
          .map((c) => (
            <i key={c.key} data-s={c.state} />
          ))}
      </span>
      {/* The count is always visible: squares alone are hard to read (review finding) */}
      <span>{score} von 4</span>
    </span>
  );
}

/** Counts a number up from 0 when it first appears (0.7 s); instant with reduced motion. */
export function CountUp({ value, format = (n: number) => String(Math.round(n)) }: { value: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const first = useRef(true);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = first.current ? 0 : shown;
    first.current = false;
    if (reduce || from === value) {
      setShown(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(from + (value - from) * eased);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return (
    <>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}

/** The loop of the logo: the KI-Manager's face. */
export function Loop({ className, title }: { className?: string; title?: string }) {
  return (
    <svg className={className} viewBox="0 -587.5 1142 604" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path
        fill="currentColor"
        d="M0 -571L204 -571L204 -269.5C204 -237.22 207.11 -202.52 233.36 -180.13C260.39 -157.08 303.01 -155.5 336.5 -155.5C369.99 -155.5 412.61 -157.08 439.64 -180.13C465.89 -202.52 469 -237.22 469 -269.5L469 -301.5C469 -343.5 473.43 -380.95 489.81 -419.99C504.8 -455.76 527.8 -486.64 557.29 -511.79C588.79 -538.66 625.99 -557.56 665.48 -569.6C712.19 -583.85 756.92 -587.5 805.5 -587.5C854.08 -587.5 898.81 -583.85 945.52 -569.6C985.01 -557.56 1022.21 -538.66 1053.71 -511.79C1083.2 -486.64 1106.2 -455.76 1121.19 -419.99C1137.57 -380.95 1142 -343.5 1142 -301.5L1142 0L938 0L938 -301.5C938 -333.78 934.89 -368.48 908.64 -390.87C881.61 -413.92 838.99 -415.5 805.5 -415.5C772.01 -415.5 729.39 -413.92 702.36 -390.87C676.11 -368.48 673 -333.78 673 -301.5L673 -269.5C673 -227.5 668.57 -190.05 652.19 -151.01C637.2 -115.24 614.2 -84.36 584.71 -59.21C553.21 -32.34 516.01 -13.44 476.52 -1.4C429.81 12.85 385.08 16.5 336.5 16.5C287.92 16.5 243.19 12.85 196.48 -1.4C156.99 -13.44 119.79 -32.34 88.29 -59.21C58.8 -84.36 35.8 -115.24 20.81 -151.01C4.43 -190.05 0 -227.5 0 -269.5Z"
      />
    </svg>
  );
}

export function KiMark({ children = 'KI-Manager' }: { children?: ReactNode }) {
  return (
    <span className="ki-mark">
      <Loop />
      {children}
    </span>
  );
}

export function Empty({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      {icon}
      <h3>{title}</h3>
      {children}
    </div>
  );
}

/** Segmented control. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Modal dialog (a bottom sheet on phones). Closes on Escape and on a click on the backdrop. */
export function Dialog({
  title,
  onClose,
  children,
  footer,
  wide,
  description,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  description?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Keep the latest onClose without re-running the open/close effect (callers may pass inline functions)
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    // Phones: focus the dialog itself, so the keyboard does not cover the sheet before it is read
    const phone = window.matchMedia('(max-width: 600px)').matches;
    const first = phone ? null : ref.current?.querySelector<HTMLElement>('input:not([type="radio"]):not([type="checkbox"]), select, button:not([data-close])');
    (first ?? ref.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus();
    };
  }, []);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`dialog${wide ? ' dialog-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <div className="dialog-head">
          <div>
            <h2>{title}</h2>
            {description && <p className="muted small" style={{ marginTop: '0.25rem' }}>{description}</p>}
          </div>
          <button type="button" className="btn btn-quiet btn-icon btn-sm" onClick={onClose} aria-label="Schliessen" data-close>
            <X />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-foot">{footer}</div>}
      </div>
    </div>
  );
}

/** Popover menu anchored to a trigger; closes on outside click and Escape. */
export function useMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

// ---------- Toasts ----------

interface ToastItem {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}
const ToastCtx = createContext<(text: string, action?: ToastItem['action']) => void>(() => {});

const TOAST_MS = 5000;

function ToastView({ t, onClose }: { t: ToastItem; onClose: () => void }) {
  const timer = useRef<number | undefined>(undefined);
  const [paused, setPaused] = useState(false);
  // Keep the timer independent of re-renders (onClose is a new function every time the list changes)
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const start = useCallback((ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => closeRef.current(), ms);
  }, []);
  useEffect(() => {
    start(TOAST_MS);
    return () => window.clearTimeout(timer.current);
  }, [start]);
  return (
    <div
      className="toast"
      data-paused={paused || undefined}
      onMouseEnter={() => {
        setPaused(true);
        window.clearTimeout(timer.current);
      }}
      onMouseLeave={() => {
        setPaused(false);
        start(2000);
      }}
    >
      <span className="toast-icon" aria-hidden="true">
        <Check />
      </span>
      <span className="toast-text">{t.text}</span>
      {t.action && (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            t.action!.run();
            onClose();
          }}
        >
          {t.action.label}
        </button>
      )}
      <button type="button" className="toast-close" aria-label="Meldung schliessen" onClick={onClose}>
        <X />
      </button>
      <span className="toast-timer" aria-hidden="true" style={{ animationDuration: `${TOAST_MS}ms` }} />
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const show = useCallback((text: string, action?: ToastItem['action']) => {
    const id = Date.now() + Math.random();
    // At most three, newest at the bottom; the same text replaces itself instead of stacking
    setItems((xs) => [...xs.filter((x) => x.text !== text).slice(-2), { id, text, action }]);
  }, []);
  const close = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <ToastView key={t.id} t={t} onClose={() => close(t.id)} />
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}

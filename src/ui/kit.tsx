import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, X, Star, Loader2 } from 'lucide-react';
import { back } from '../lib/router';
import { grade, gradeLabel } from '../engine/outfit';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

export function Page({ title, kicker, action, backBtn, children, wide }: { title?: ReactNode; kicker?: ReactNode; action?: ReactNode; backBtn?: boolean; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cx('mx-auto w-full px-4 pb-32 pt-safe', wide ? 'max-w-5xl' : 'max-w-xl')}>
      <header className="flex items-end justify-between gap-3 pb-5 pt-6">
        <div className="min-w-0">
          {backBtn && (
            <button onClick={back} className="press -ml-2 mb-2 flex items-center gap-1 rounded-full px-2 py-1 text-muted t-small" aria-label="Zurück">
              <ChevronLeft size={18} /> Zurück
            </button>
          )}
          {kicker && <div className="t-label text-muted">{kicker}</div>}
          {title && <h1 className="t-display mt-1">{title}</h1>}
        </div>
        {action && <div className="shrink-0 pb-1">{action}</div>}
      </header>
      {children}
    </div>
  );
}

export function Section({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('mt-8', className)}>
      {(title || action) && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          {title && <h2 className="t-label text-muted">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={cx('card p-4', onClick && 'press cursor-pointer', className)}>
      {children}
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger'; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode; loading?: boolean; block?: boolean };
export function Button({ variant = 'primary', size = 'md', icon, loading, block, className, children, disabled, ...rest }: BtnProps) {
  const v = {
    primary: 'bg-ink text-on-ink',
    secondary: 'border border-line bg-surface text-ink',
    ghost: 'text-ink hover:bg-surface-2',
    accent: 'bg-accent text-on-ink',
    danger: 'border border-bad/40 text-bad bg-surface',
  }[variant];
  const s = { sm: 'h-9 px-3.5 text-[0.82rem]', md: 'h-11 px-5 text-[0.92rem]', lg: 'h-13 px-6 text-base' }[size];
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx('press inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-wide disabled:opacity-40', v, s, block && 'w-full', className)}
    >
      {loading ? <Loader2 size={16} className="animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function IconBtn({ label, children, onClick, className }: { label: string; children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button aria-label={label} title={label} onClick={onClick} className={cx('press grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-ink', className)}>
      {children}
    </button>
  );
}

export function Chip({ active, onClick, children, className, tone }: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string; tone?: 'accent' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'press inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[0.82rem]',
        active ? (tone === 'accent' ? 'border-accent bg-accent text-on-ink' : 'border-ink bg-ink text-on-ink') : 'border-line bg-surface text-ink',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function ChipRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1', className)}>{children}</div>;
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode }[] }) {
  return (
    <div className="flex rounded-full border border-line bg-surface-2 p-1">
      {options.map((o) => (
        <button key={o.id} onClick={() => onChange(o.id)} className={cx('press h-9 flex-1 rounded-full px-3 text-[0.82rem] font-medium', value === o.id ? 'bg-surface text-ink shadow-sm' : 'text-muted')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="t-label mb-1.5 block text-muted">{label}</span>
      {children}
      {hint && <span className="t-small mt-1 block text-faint">{hint}</span>}
    </label>
  );
}

export const inputCls = 'h-11 w-full rounded-2xl border border-line bg-surface px-3.5 text-ink outline-none placeholder:text-faint focus:border-ink';
export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputCls, props.className)} />;
}
export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx('min-h-24 w-full rounded-2xl border border-line bg-surface p-3.5 text-ink outline-none placeholder:text-faint focus:border-ink', props.className)} />;
}
export function Select({ value, onChange, options, className }: { value: string; onChange: (v: string) => void; options: { id: string; label: string }[]; className?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, 'appearance-none', className)}>
      {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="press flex w-full items-center justify-between gap-4 py-3 text-left" role="switch" aria-checked={checked}>
      <span>
        <span className="t-body block">{label}</span>
        {hint && <span className="t-small block text-muted">{hint}</span>}
      </span>
      <span className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-ink' : 'bg-surface-2 border border-line')}>
        <span className={cx('absolute top-0.5 h-6 w-6 rounded-full bg-surface shadow transition-transform', checked ? 'translate-x-5.5' : 'translate-x-0.5')} style={{ transform: `translateX(${checked ? 22 : 2}px)` }} />
      </span>
    </button>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y0: number; dy: number; t: number } | null>(null);
  const [dy, setDy] = useState(0);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    setDy(0);
    const k = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]);
  if (!open) return null;
  // Portal: pages animate with transform, which would trap a fixed sheet below the tab bar.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 rise" style={{ background: 'var(--scrim)' }} onClick={onClose} />
      <div
        ref={ref}
        className="relative max-h-[88dvh] w-full max-w-xl overflow-hidden rounded-t-[28px] border border-line bg-bg shadow-2xl"
        style={{ transform: `translateY(${dy}px)`, transition: drag.current ? 'none' : 'transform 320ms cubic-bezier(0.2, 0.9, 0.2, 1)', animation: 'rise 360ms cubic-bezier(0.2,0.9,0.2,1) both' }}
      >
        <div
          className="cursor-grab touch-none px-5 pb-2 pt-3"
          onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); drag.current = { y0: e.clientY, dy: 0, t: performance.now() }; }}
          onPointerMove={(e) => { if (!drag.current) return; const d = Math.max(0, e.clientY - drag.current.y0); drag.current.dy = d; setDy(d); }}
          onPointerUp={() => {
            if (!drag.current) return;
            const v = drag.current.dy / Math.max(1, performance.now() - drag.current.t);
            const close = drag.current.dy > 120 || v > 0.6;
            drag.current = null;
            if (close) onClose(); else setDy(0);
          }}
        >
          <div className="mx-auto h-1.5 w-10 rounded-full bg-line" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="t-title">{title}</div>
            <button onClick={onClose} aria-label="Schliessen" className="press grid h-9 w-9 place-items-center rounded-full bg-surface-2"><X size={18} /></button>
          </div>
        </div>
        <div className="max-h-[calc(88dvh-80px)] overflow-y-auto px-5 pb-10 pb-safe">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Empty({ title, text, action, icon }: { title: string; text?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      {icon && <div className="mb-4 text-accent">{icon}</div>}
      <div className="t-title">{title}</div>
      {text && <p className="t-body mt-2 max-w-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ScoreBadge({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' | 'lg' }) {
  const tone = score >= 82 ? 'text-good' : score >= 65 ? 'text-ink' : 'text-warn';
  return (
    <div className="text-right leading-none">
      <div className={cx('font-serif font-semibold tabular-nums', tone, size === 'lg' ? 'text-5xl' : size === 'sm' ? 'text-2xl' : 'text-4xl')}>
        {grade(score)}<span className="text-[0.45em] text-muted">/10</span>
      </div>
      {size !== 'sm' && <div className="t-label mt-1 text-muted">{gradeLabel(score)}</div>}
    </div>
  );
}

export function Meter({ value, label, right }: { value: number; label: ReactNode; right?: ReactNode }) {
  const tone = value >= 82 ? 'var(--good)' : value >= 65 ? 'var(--accent)' : 'var(--warn)';
  return (
    <div className="py-1.5">
      <div className="mb-1 flex justify-between t-small"><span>{label}</span><span className="tabular-nums text-muted">{right ?? value}</span></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, value))}%`, background: tone }} /></div>
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'accent' }) {
  const t = { neutral: 'bg-surface-2 text-muted', good: 'bg-good/15 text-good', warn: 'bg-warn/15 text-warn', bad: 'bg-bad/15 text-bad', accent: 'bg-accent-soft text-accent' }[tone];
  return <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.7rem] font-medium tracking-wide', t)}>{children}</span>;
}

export function Stars({ value = 0, onChange }: { value?: number; onChange?: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onClick={() => onChange?.(n === value ? 0 : n)} className="press" aria-label={`${n} Sterne`}>
          <Star size={20} className={n <= value ? 'fill-accent text-accent' : 'text-line'} />
        </button>
      ))}
    </div>
  );
}

// ---------- toast ----------
type ToastMsg = { id: number; text: string };
let pushToast: ((t: string) => void) | null = null;
export const toast = (t: string) => pushToast?.(t);
export function Toaster() {
  const [list, setList] = useState<ToastMsg[]>([]);
  useEffect(() => {
    pushToast = (text) => {
      const id = Date.now() + Math.random();
      setList((l) => [...l, { id, text }]);
      setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 2800);
    };
    return () => { pushToast = null; };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 pt-safe" aria-live="polite">
      {list.map((t) => <div key={t.id} className="rise mt-3 rounded-full bg-ink px-4 py-2.5 text-[0.85rem] text-on-ink shadow-lg">{t.text}</div>)}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return <div className="flex items-center gap-2 text-muted t-small"><Loader2 size={16} className="animate-spin" />{label}</div>;
}

export function Divider() {
  return <div className="my-4 h-px bg-line" />;
}

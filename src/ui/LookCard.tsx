import { useState } from 'react';
import { ArrowLeftRight, Check, Droplets, Sparkles, Heart, MessageCircle, ChevronDown, Shirt, PersonStanding } from 'lucide-react';
import type { Item, Slot } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { colorName } from '../lib/colors';
import { alternatives, CRIT_LABEL, SLOT_LABEL, SLOT_ORDER, type Crit, type EngineCtx, type Look, grade } from '../engine/outfit';
import { OCC, STYLE } from '../engine/occasions';
import { FEEDBACK, giveFeedback, markWorn } from '../engine/learning';
import { db, uid } from '../lib/db';
import { Badge, Button, Chip, Meter, ScoreBadge, Sheet, cx, toast } from './kit';
import { Collage, ItemImage, type LayoutId } from './media';
import { lookCheckPrompt, copyAndOpen } from '../engine/claude';
import { usePrefs } from '../lib/settings';
import { go } from '../lib/router';

export function LookCard({ look, items, ctx, onChange, subtitle, compact, layout = 'grid' }: {
  look: Look; items: Item[]; ctx: EngineCtx; onChange?: (l: Look) => void; subtitle?: string; compact?: boolean; layout?: LayoutId;
}) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const [swap, setSwap] = useState<Slot | null>(null);
  const [details, setDetails] = useState(false);
  const [fb, setFb] = useState(false);
  const prefs = usePrefs();
  const rows = SLOT_ORDER.filter((s) => look.slots[s] && !['fragrance', 'deo'].includes(s));
  const scent = look.scent ? byId.get(look.scent.id) : undefined;
  const deo = look.deoPick ? byId.get(look.deoPick.id) : undefined;

  const save = async () => {
    const now = Date.now();
    const key = JSON.stringify(Object.entries(look.slots).filter(([s]) => !['fragrance', 'deo'].includes(s)).sort());
    const existing = (await db.outfits.toArray()).find((o) => o.kind !== 'combo' && JSON.stringify(Object.entries(o.slots).filter(([s]) => !['fragrance', 'deo'].includes(s)).sort()) === key);
    if (existing) await db.outfits.update(existing.id, { favorite: true, updatedAt: now });
    else await db.outfits.put({ id: uid(), name: look.title, slots: look.slots, occasion: look.occasion, style: look.style, score: look.score, layout: 'flatlay', source: 'generated', kind: 'look', favorite: true, createdAt: now, updatedAt: now });
    await giveFeedback(look.slots, ['like'], look.occasion, items);
    toast('Als Lieblingslook gespeichert');
  };
  const worn = async () => {
    await markWorn(look.slots, { occasion: look.occasion, score: look.score, weather: ctx.weather ? { t: ctx.weather.feels, code: ctx.weather.code } : undefined });
    toast('Als getragen notiert');
  };
  const askClaude = async () => {
    const worn = Object.values(look.slots).map((id) => byId.get(id!)).filter(Boolean) as Item[];
    const ok = await copyAndOpen(lookCheckPrompt({ profile: ctx.profile, items, occasion: look.occasion, worn, look, weather: ctx.weather }), prefs.claudeUrl);
    toast(ok ? 'Text kopiert. In Claude einfügen, Foto anhängen.' : 'Claude geöffnet');
  };

  return (
    <div className="card overflow-hidden">
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="t-label text-muted">ATELIER · {OCC[look.occasion]?.de}{look.style ? ` · ${STYLE[look.style]?.de}` : ''}</div>
            <h3 className="t-title mt-1.5">{look.title}</h3>
            {subtitle && <div className="t-small mt-1 text-muted">{subtitle}</div>}
          </div>
          <ScoreBadge score={look.score} size={compact ? 'sm' : 'md'} />
        </div>
      </div>
      <div className="px-4"><Collage slots={look.slots} items={items} layout={layout} title={look.title} /></div>

      {!compact && (
        <>
          <div className="mt-4 divide-y divide-line border-t border-line">
            {rows.map((s) => {
              const it = byId.get(look.slots[s]!);
              if (!it) return null;
              const note = s === 'neck' ? look.necklace?.note : s === 'wrist' ? look.wrist?.note : undefined;
              return (
                <div key={s} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-photo"><ItemImage item={it} className="h-full w-full p-1.5" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="t-label text-faint">{SLOT_LABEL[s]}</div>
                    <div className="truncate text-[0.9rem]">{it.name}</div>
                    {note && <div className="t-small text-muted">{note}</div>}
                    {!note && <div className="t-small truncate text-muted">{[colorName(it.colors[0]), it.material].filter(Boolean).join(' · ')}</div>}
                  </div>
                  <button onClick={() => setSwap(s)} className="press grid h-9 w-9 place-items-center rounded-full border border-line" aria-label={`${SLOT_LABEL[s]} tauschen`}><ArrowLeftRight size={15} /></button>
                </div>
              );
            })}
          </div>

          {(scent || deo) && (
            <div className="grid gap-px border-t border-line bg-line sm:grid-cols-2">
              {scent && (
                <button onClick={() => setSwap('fragrance')} className="press flex items-center gap-3 bg-surface p-4 text-left">
                  <div className="h-14 w-14 shrink-0 rounded-2xl bg-photo p-1.5"><ItemImage item={scent} className="h-full w-full" /></div>
                  <div className="min-w-0">
                    <div className="t-label text-accent">Parfüm des Tages</div>
                    <div className="truncate font-medium">{scent.brand} {scent.name}</div>
                    <div className="t-small text-muted">{look.scent!.sprays} {look.scent!.sprays === 1 ? 'Sprühstoss' : 'Sprühstösse'}. {look.scent!.placement}</div>
                  </div>
                </button>
              )}
              {deo && (
                <button onClick={() => setSwap('deo')} className="press flex items-center gap-3 bg-surface p-4 text-left">
                  <div className="h-14 w-14 shrink-0 rounded-2xl bg-photo p-1.5"><ItemImage item={deo} className="h-full w-full" /></div>
                  <div className="min-w-0">
                    <div className="t-label text-accent">Passendes Deo</div>
                    <div className="truncate font-medium">{deo.name}</div>
                    <div className="t-small text-muted">{look.deoPick!.reason}</div>
                  </div>
                </button>
              )}
            </div>
          )}

          <div className="border-t border-line p-4">
            {look.weatherNote && <p className="t-small mb-2 flex gap-2 text-muted"><Droplets size={15} className="mt-0.5 shrink-0" />{look.weatherNote}</p>}
            {look.grooming.map((g, i) => <p key={i} className="t-small mb-1 flex gap-2 text-muted"><Sparkles size={15} className="mt-0.5 shrink-0" />{g}</p>)}
            <button onClick={() => setDetails(!details)} className="press mt-2 flex items-center gap-1.5 t-small font-medium">
              Warum {grade(look.score)}/10 <ChevronDown size={15} className={cx('transition-transform', details && 'rotate-180')} />
            </button>
            {details && (
              <div className="rise mt-3">
                <div className="t-label mb-2 text-muted">Warum es funktioniert</div>
                <ul className="t-body space-y-1.5">{look.reasons.map((r, i) => <li key={i} className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-good" />{r}</li>)}</ul>
                <p className="t-body mt-3 italic text-muted">{look.effect}</p>
                {look.improvements.length > 0 && <>
                  <div className="t-label mb-2 mt-4 text-muted">Besser machen</div>
                  <ul className="t-small space-y-1 text-muted">{look.improvements.map((r, i) => <li key={i}>· {r}</li>)}</ul>
                </>}
                <div className="t-label mb-1 mt-4 text-muted">Bewertung im Detail</div>
                {(Object.entries(look.breakdown) as [Crit, number][]).sort((a, b) => b[1] - a[1]).map(([k, v]) => <Meter key={k} label={CRIT_LABEL[k]} value={v} />)}
                <p className="t-small mt-2 text-faint">Subjektive, regelbasierte Stilbewertung. Keine Messung von Schönheit.</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-line p-4">
            <Button size="sm" icon={<Shirt size={15} />} onClick={worn}>Getragen</Button>
            <Button size="sm" variant="secondary" icon={<Heart size={15} />} onClick={save}>Lieblingslook</Button>
            <Button size="sm" variant="secondary" icon={<PersonStanding size={15} />} onClick={() => go(`/tryon?ids=${Object.values(look.slots).filter(Boolean).join(',')}`)}>Anprobieren</Button>
            <Button size="sm" variant="secondary" onClick={() => setFb(true)}>Feedback</Button>
            <Button size="sm" variant="ghost" icon={<MessageCircle size={15} />} onClick={askClaude}>Claude fragen</Button>
          </div>
        </>
      )}

      <SwapSheet slot={swap} look={look} ctx={ctx} onClose={() => setSwap(null)} onPick={(l) => { onChange?.(l); setSwap(null); }} />
      <FeedbackSheet open={fb} onClose={() => setFb(false)} look={look} items={items} />
    </div>
  );
}

function SwapSheet({ slot, look, ctx, onClose, onPick }: { slot: Slot | null; look: Look; ctx: EngineCtx; onClose: () => void; onPick: (l: Look) => void }) {
  const alts = slot ? alternatives(look, slot, { ...ctx, occasion: look.occasion, style: look.style }) : [];
  return (
    <Sheet open={!!slot} onClose={onClose} title={slot ? `${SLOT_LABEL[slot]} tauschen` : ''}>
      {!alts.length && <p className="t-body text-muted">Keine passende Alternative in deiner Garderobe.</p>}
      <div className="space-y-2">
        {alts.map(({ item, look: l }) => (
          <button key={item?.id ?? 'none'} onClick={() => onPick(l)} className="press card flex w-full items-center gap-3 p-3 text-left">
            <div className="h-14 w-14 shrink-0 rounded-xl bg-photo">{item ? <ItemImage item={item} className="h-full w-full p-1.5" /> : null}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{item ? item.name : 'Weglassen'}</div>
              <div className="t-small truncate text-muted">{item ? SUB[item.sub]?.de : 'ohne dieses Teil'}</div>
            </div>
            <Badge tone={l.score >= look.score ? 'good' : 'neutral'}>{grade(l.score)}</Badge>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function FeedbackSheet({ open, onClose, look, items }: { open: boolean; onClose: () => void; look: Look; items: Item[] }) {
  const [sel, setSel] = useState<string[]>([]);
  return (
    <Sheet open={open} onClose={onClose} title="Wie war der Look?">
      <p className="t-small mb-3 text-muted">ATELIER lernt daraus: Wärme, Formalität, Farben, Duftmenge. Alles sichtbar und zurücksetzbar im Profil.</p>
      <div className="flex flex-wrap gap-2">
        {FEEDBACK.map((f) => <Chip key={f.id} active={sel.includes(f.id)} onClick={() => setSel(sel.includes(f.id) ? sel.filter((x) => x !== f.id) : [...sel, f.id])}>{f.de}</Chip>)}
      </div>
      <Button className="mt-5" block disabled={!sel.length} onClick={async () => { await giveFeedback(look.slots, sel as any, look.occasion, items); toast('Danke, gelernt'); setSel([]); onClose(); }}>Feedback speichern</Button>
    </Sheet>
  );
}

import { useMemo, useRef, useState } from 'react';
import { Send, Pin, X, Camera, MessageCircle, Sparkles } from 'lucide-react';
import { useEngineBase } from '../lib/hooks';
import { today, addDays, saveImage, db, uid } from '../lib/db';
import { fmtDate } from '../lib/i18n';
import type { Item, Slot } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { generate, evaluate, seedFrom, CLOTHING_SLOTS, type Look, type EngineCtx, grade } from '../engine/outfit';
import { OCCASIONS, STYLES, PRESETS, VARIANTS, type Variant } from '../engine/occasions';
import { answer, SUGGESTIONS, type Reply } from '../engine/assistant';
import { lookCheckPrompt, freeQuestionPrompt, copyAndOpen } from '../engine/claude';
import { markWorn } from '../engine/learning';
import { prepareImage } from '../lib/image';
import { Button, Card, Chip, ChipRow, Empty, Field, Page, Section, Segmented, Select, Sheet, TextArea, cx, toast } from '../ui/kit';
import { LookCard } from '../ui/LookCard';
import { ItemImage, useImageUrl } from '../ui/media';
import { useRoute, go } from '../lib/router';

type Tab = 'gen' | 'chat' | 'check' | 'week';

export default function Stylist() {
  const route = useRoute();
  const [tab, setTab] = useState<Tab>((route.query.get('tab') as Tab) || 'gen');
  return (
    <Page kicker="Dein persönlicher Stylist" title="Stylist">
      <Segmented value={tab} onChange={setTab} options={[{ id: 'gen', label: 'Looks' }, { id: 'chat', label: 'Fragen' }, { id: 'check', label: 'Look-Check' }, { id: 'week', label: 'Woche' }]} />
      <div className="mt-5">
        {tab === 'gen' && <Generator initialPin={route.query.get('pin')} />}
        {tab === 'chat' && <Chat />}
        {tab === 'check' && <LookCheck />}
        {tab === 'week' && <Week />}
      </div>
    </Page>
  );
}

function PinPicker({ items, pinned, setPinned }: { items: Item[]; pinned: string[]; setPinned: (p: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const pool = items.filter((i) => ['available', 'wearing', 'low'].includes(i.status) && SUB[i.sub]?.slot !== 'care' && SUB[i.sub]?.slot !== 'none');
  const shown = pool.filter((i) => !q || `${i.name} ${i.brand ?? ''} ${SUB[i.sub]?.de}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {pinned.map((id) => { const it = items.find((i) => i.id === id); return it ? <Chip key={id} active onClick={() => setPinned(pinned.filter((x) => x !== id))}><Pin size={13} />{it.name}<X size={13} /></Chip> : null; })}
        <Chip onClick={() => setOpen(true)}><Pin size={13} />Teil fixieren</Chip>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="Teil fixieren">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suchen" className="mb-3 h-11 w-full rounded-full border border-line bg-surface px-4 outline-none" />
        <div className="grid grid-cols-3 gap-2">
          {shown.map((i) => (
            <button key={i.id} onClick={() => { const slot = SUB[i.sub].slot; setPinned([...pinned.filter((p) => SUB[items.find((x) => x.id === p)?.sub || '']?.slot !== slot), i.id]); setOpen(false); }} className={cx('press rounded-2xl border p-2 text-left', pinned.includes(i.id) ? 'border-ink' : 'border-line')}>
              <div className="aspect-square"><ItemImage item={i} className="h-full w-full" /></div>
              <div className="mt-1 truncate text-[0.72rem]">{i.name}</div>
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}

function Generator({ initialPin }: { initialPin: string | null }) {
  const base = useEngineBase();
  const { items, profile, learned, recent } = base;
  const [occasion, setOccasion] = useState('daily');
  const [style, setStyle] = useState<string>('');
  const [preset, setPreset] = useState('live');
  const [variant, setVariant] = useState<Variant>('default');
  const [pinned, setPinned] = useState<string[]>(initialPin ? initialPin.split(',').filter(Boolean) : []);
  const [seed, setSeed] = useState(1);
  const [overrides, setOverrides] = useState<Record<number, Look>>({});
  const wx = base.ctxFor(occasion, today(), preset);
  const ctx: EngineCtx = { items, profile, learned, occasion, style: style || undefined, weather: wx, pinned, variant, recent, seed: seedFrom(occasion + style + preset) + seed * 131, count: 3, favoriteCombos: base.favoriteCombos };
  const res = useMemo(() => (items.length ? generate(ctx) : null), [items, occasion, style, preset, variant, pinned.join(), seed, wx?.feels, learned]);
  return (
    <div>
      <Field label="Anlass"><ChipRow>{OCCASIONS.map((o) => <Chip key={o.id} active={occasion === o.id} onClick={() => { setOccasion(o.id); setOverrides({}); }}>{o.de}</Chip>)}</ChipRow></Field>
      <div className="mt-4"><Field label="Stil"><ChipRow><Chip active={!style} onClick={() => setStyle('')}>Mein Profil</Chip>{STYLES.map((s) => <Chip key={s.id} active={style === s.id} onClick={() => setStyle(s.id)}>{s.de}</Chip>)}</ChipRow></Field></div>
      <div className="mt-4"><Field label="Wetter"><ChipRow>{PRESETS.map((p) => <Chip key={p.id} active={preset === p.id} onClick={() => setPreset(p.id)}>{p.de}</Chip>)}</ChipRow></Field></div>
      <div className="mt-4"><Field label="Richtung"><ChipRow><Chip active={variant === 'default'} onClick={() => setVariant('default')}>Ausgewogen</Chip>{VARIANTS.map((v) => <Chip key={v.id} active={variant === v.id} onClick={() => setVariant(v.id)}>{v.de}</Chip>)}</ChipRow></Field></div>
      <div className="mt-4"><PinPicker items={items} pinned={pinned} setPinned={setPinned} /></div>
      <div className="mt-5 flex gap-2"><Button variant="secondary" icon={<Sparkles size={15} />} onClick={() => { setSeed(seed + 1); setOverrides({}); }}>Neue Vorschläge</Button></div>
      <Section>
        {!items.length ? <Empty title="Noch keine Garderobe" action={<Button onClick={() => go('/scan')}>Teile hinzufügen</Button>} /> :
          res && !res.looks.length ? <Empty title="Kein passender Look" text={res.missing.length ? `Es fehlen: ${res.missing.join(', ')}.` : 'Für diese Kombination aus Anlass, Wetter und fixierten Teilen passt nichts. Lockere einen Filter.'} /> :
            <div className="space-y-5">{res?.looks.map((l, i) => <LookCard key={`${seed}-${i}`} look={overrides[i] ?? l} items={items} ctx={ctx} onChange={(nl) => setOverrides({ ...overrides, [i]: nl })} subtitle={wx ? `${Math.round(wx.feels)}° gefühlt${wx.label ? ` · ${wx.label}` : ''}` : undefined} layout={i === 0 ? 'grid' : 'flatlay'} />)}</div>}
      </Section>
    </div>
  );
}

interface Msg { role: 'me' | 'atelier'; text: string; reply?: Reply }
function Chat() {
  const base = useEngineBase();
  const { items, profile, learned, recent, prefs } = base;
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'atelier', text: 'Frag mich alles rund um deinen Look. Ich antworte offline mit deiner echten Garderobe. Für Fotos und freie Fragen leite ich dich zu Claude weiter.' }]);
  const [q, setQ] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const ctx = { items, profile, learned, recent, weather: base.ctxFor('daily'), seed: Date.now() % 100000 };
  const send = (text: string) => {
    if (!text.trim()) return;
    const r = answer(text, ctx);
    setMsgs((m) => [...m, { role: 'me', text }, { role: 'atelier', text: r.text, reply: r }]);
    setQ('');
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };
  const lastQ = [...msgs].reverse().find((m) => m.role === 'me')?.text;
  return (
    <div>
      <div className="space-y-3">
        {msgs.map((m, i) => (
          <div key={i} className={cx('flex', m.role === 'me' ? 'justify-end' : 'justify-start')}>
            <div className={cx('max-w-[88%] rounded-[22px] px-4 py-3', m.role === 'me' ? 'bg-ink text-on-ink' : 'card')}>
              <p className="t-body">{m.text}</p>
              {m.reply?.bullets && <ul className="t-small mt-2 space-y-1 text-muted">{m.reply.bullets.map((b, k) => <li key={k}>· {b}</li>)}</ul>}
              {m.reply?.items && <div className="mt-3 flex gap-2 overflow-x-auto">{m.reply.items.map((it) => <button key={it.id} onClick={() => go(`/item/${it.id}`)} className="w-20 shrink-0"><div className="aspect-square rounded-xl bg-photo"><ItemImage item={it} className="h-full w-full p-1.5" /></div><div className="mt-1 truncate text-[0.7rem]">{it.name}</div></button>)}</div>}
              {m.reply?.looks && <div className="mt-3 space-y-3">{m.reply.looks.slice(0, 3).map((l, k) => <LookCard key={k} look={l} items={items} ctx={{ ...ctx, occasion: l.occasion }} compact={k > 0} />)}</div>}
              {m.reply?.route && <Button size="sm" className="mt-3" onClick={() => go(m.reply!.route!.href)}>{m.reply.route.label}</Button>}
              {m.reply?.askClaude && <Button size="sm" variant="secondary" className="mt-3" icon={<MessageCircle size={14} />} onClick={async () => { const ok = await copyAndOpen(freeQuestionPrompt(lastQ || '', profile, items, ctx.weather), prefs.claudeUrl); toast(ok ? 'Frage mit Garderobe kopiert. In Claude einfügen.' : 'Claude geöffnet'); }}>In Claude fragen</Button>}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <ChipRow className="mt-4">{SUGGESTIONS.map((s) => <Chip key={s} onClick={() => send(s)}>{s}</Chip>)}</ChipRow>
      <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="sticky bottom-[calc(env(safe-area-inset-bottom)+84px)] mt-3 flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Frag deinen Stylisten" className="glass h-12 flex-1 rounded-full border border-line px-5 outline-none" />
        <button className="press grid h-12 w-12 place-items-center rounded-full bg-ink text-on-ink" aria-label="Senden"><Send size={18} /></button>
      </form>
    </div>
  );
}

function LookCheck() {
  const base = useEngineBase();
  const { items, profile, learned, recent, prefs } = base;
  const [photo, setPhoto] = useState<string | null>(null);
  const [occasion, setOccasion] = useState('date');
  const [sel, setSel] = useState<Partial<Record<Slot, string>>>({});
  const [note, setNote] = useState('');
  const [picking, setPicking] = useState<Slot | null>(null);
  const url = useImageUrl(photo ?? undefined);
  const wx = base.ctxFor(occasion);
  const ctx: EngineCtx = { items, profile, learned, occasion, weather: wx, recent };
  const complete = sel.bottom && sel.shoes && (sel.base || sel.mid);
  const look = complete ? evaluate(sel, ctx) : null;
  const slotItems = (s: Slot) => items.filter((i) => SUB[i.sub]?.slot === s && !['sold', 'archived', 'wishlist'].includes(i.status));
  const fromToday = () => { const l = generate({ ...ctx, count: 1, seed: seedFrom(today() + occasion) }).looks[0]; if (l) setSel(Object.fromEntries(Object.entries(l.slots).filter(([s]) => CLOTHING_SLOTS.includes(s as Slot))) as any); };
  return (
    <div>
      <p className="t-body text-muted">Mach ein Foto im Spiegel, wähle was du trägst und den Anlass. ATELIER bewertet die Kombination. Für die Bewertung von Passform und Wirkung auf dem Foto öffnest du Claude mit einem fertigen Text.</p>
      <div className="mt-4 flex gap-3">
        <label className="press relative grid aspect-[3/4] w-32 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-2xl border border-dashed border-line bg-surface">
          {url ? <img src={url} alt="Dein Look" className="absolute inset-0 h-full w-full object-cover" /> : <span className="flex flex-col items-center gap-1 t-small text-muted"><Camera size={20} />Foto</span>}
          <input type="file" accept="image/*" capture="user" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const p = await prepareImage(f); setPhoto(await saveImage(p.original, 'selfie', p.w, p.h)); }} />
        </label>
        <div className="min-w-0 flex-1 space-y-3">
          <Field label="Anlass"><Select value={occasion} onChange={setOccasion} options={OCCASIONS.map((o) => ({ id: o.id, label: o.de }))} /></Field>
          <Button size="sm" variant="secondary" onClick={fromToday}>Teile aus Look des Tages</Button>
        </div>
      </div>
      <Section title="Was trägst du?">
        <div className="grid grid-cols-3 gap-2">
          {(['base', 'mid', 'jacket', 'coat', 'bottom', 'shoes'] as Slot[]).map((s) => {
            const it = items.find((i) => i.id === sel[s]);
            return (
              <button key={s} onClick={() => setPicking(s)} className={cx('press rounded-2xl border p-2 text-left', it ? 'border-ink' : 'border-line bg-surface')}>
                <div className="aspect-square">{it ? <ItemImage item={it} className="h-full w-full" /> : <div className="grid h-full place-items-center t-small text-faint">+</div>}</div>
                <div className="mt-1 truncate text-[0.72rem]">{it?.name ?? { base: 'Oberteil', mid: 'Strick/Layer', jacket: 'Jacke', coat: 'Mantel', bottom: 'Hose', shoes: 'Schuhe' }[s as string]}</div>
              </button>
            );
          })}
        </div>
      </Section>
      <Field label="Notiz für Claude (optional)" className="mt-5"><TextArea value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. erstes Date, Restaurant in Basel, will entspannt wirken" /></Field>
      {look && (
        <Section title="Bewertung">
          <LookCard look={look} items={items} ctx={ctx} onChange={(l) => setSel(Object.fromEntries(Object.entries(l.slots).filter(([s]) => CLOTHING_SLOTS.includes(s as Slot))) as any)} />
        </Section>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button icon={<MessageCircle size={15} />} onClick={async () => {
          const worn = Object.values(look?.slots ?? sel).map((id) => items.find((i) => i.id === id)).filter(Boolean) as Item[];
          const ok = await copyAndOpen(lookCheckPrompt({ profile, items, occasion, worn, look: look ?? undefined, weather: wx, note }), prefs.claudeUrl);
          toast(ok ? 'Text kopiert. In Claude einfügen und dein Foto anhängen.' : 'Claude geöffnet');
        }}>Mit Foto in Claude prüfen</Button>
        {look && <Button variant="secondary" onClick={async () => { await markWorn(look.slots, { occasion, score: look.score, photoId: photo ?? undefined }); await db.outfits.put({ id: uid(), name: look.title, slots: look.slots, occasion, score: look.score, source: 'lookcheck', photoId: photo ?? undefined, createdAt: Date.now(), updatedAt: Date.now() }); toast('Look gespeichert und als getragen notiert'); }}>Speichern + getragen</Button>}
      </div>
      <p className="t-small mt-3 text-faint">Dein Foto bleibt auf dem Gerät. Zu Claude gelangt es nur, wenn du es dort selbst anhängst.</p>
      <Sheet open={!!picking} onClose={() => setPicking(null)} title="Teil wählen">
        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => { const n = { ...sel }; delete n[picking!]; setSel(n); setPicking(null); }} className="press grid aspect-square place-items-center rounded-2xl border border-line t-small text-muted">Keins</button>
          {picking && slotItems(picking).map((i) => (
            <button key={i.id} onClick={() => { setSel({ ...sel, [picking]: i.id }); setPicking(null); }} className="press rounded-2xl border border-line p-2 text-left">
              <div className="aspect-square"><ItemImage item={i} className="h-full w-full" /></div>
              <div className="mt-1 truncate text-[0.72rem]">{i.name}</div>
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

function Week() {
  const base = useEngineBase();
  const { items, profile, learned, recent, weather } = base;
  const [occ, setOcc] = useState('office');
  const [weekend, setWeekend] = useState('weekend');
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i + 1));
  const looks = useMemo(() => {
    if (!items.length) return [];
    const used: Record<string, number> = { ...recent };
    return days.map((d, i) => {
      const dow = new Date(d + 'T12:00:00').getDay();
      const o = dow === 0 || dow === 6 ? weekend : occ;
      const l = generate({ items, profile, learned, occasion: o, weather: base.ctxFor(o, d), recent: used, seed: seedFrom(d + o), count: 1 }).looks[0];
      if (l) for (const id of Object.values(l.slots)) if (id) used[id] = 1;
      return { date: d, occasion: o, look: l };
    });
  }, [items, occ, weekend, weather, learned]);
  const savePlans = async () => {
    for (const x of looks) if (x.look) {
      await db.plans.where('date').equals(x.date).delete();
      await db.plans.put({ id: uid(), date: x.date, occasion: x.occasion, slots: x.look.slots, createdAt: Date.now() });
    }
    toast('Woche im Kalender geplant');
  };
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Werktage"><Select value={occ} onChange={setOcc} options={OCCASIONS.map((o) => ({ id: o.id, label: o.de }))} /></Field>
        <Field label="Wochenende"><Select value={weekend} onChange={setWeekend} options={OCCASIONS.map((o) => ({ id: o.id, label: o.de }))} /></Field>
      </div>
      <p className="t-small mt-2 text-muted">Jeder Tag mit eigener Wettervorhersage, ohne Wiederholungen.</p>
      <div className="mt-4 space-y-3">
        {looks.map((x) => (
          <Card key={x.date} className="p-3">
            <div className="mb-2 flex items-baseline justify-between"><span className="font-medium">{fmtDate(x.date, { weekday: 'long', day: 'numeric', month: 'short' })}</span><span className="t-small text-muted">{OCCASIONS.find((o) => o.id === x.occasion)?.de}{x.look ? ` · ${grade(x.look.score)}/10` : ''}</span></div>
            {x.look ? (
              <div className="flex gap-2 overflow-x-auto">
                {(['coat', 'jacket', 'mid', 'base', 'bottom', 'shoes', 'wrist', 'fragrance'] as Slot[]).filter((s) => x.look!.slots[s]).map((s) => { const it = items.find((i) => i.id === x.look!.slots[s]); return it ? <div key={s} className="w-16 shrink-0"><div className="aspect-square rounded-xl bg-photo"><ItemImage item={it} className="h-full w-full p-1" /></div></div> : null; })}
              </div>
            ) : <span className="t-small text-muted">Kein Look möglich</span>}
          </Card>
        ))}
      </div>
      {looks.some((x) => x.look) && <Button block className="mt-5" onClick={savePlans}>Woche in den Kalender übernehmen</Button>}
    </div>
  );
}

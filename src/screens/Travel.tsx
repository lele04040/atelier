import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plane, Search, Trash2, Check, MapPin } from 'lucide-react';
import { db, uid, today, addDays } from '../lib/db';
import { geocode, weatherForRange } from '../lib/weather';
import { fmtDate, fmtTemp } from '../lib/i18n';
import type { Place, Trip, Slot } from '../lib/types';
import { SUB } from '../lib/taxonomy';
import { planTrip, capsuleStats, ACTIVITIES } from '../engine/travel';
import { OCC } from '../engine/occasions';
import { useEngineBase } from '../lib/hooks';
import { Badge, Button, Card, Chip, Empty, Field, Input, Page, Section, Segmented, Spinner, Toggle, cx, toast } from '../ui/kit';
import { ItemImage } from '../ui/media';
import { go, useRoute } from '../lib/router';
import { WeatherIcon } from './Today';

export default function Travel() {
  const route = useRoute();
  const id = route.parts[1];
  const trips = useLiveQuery(() => db.trips.orderBy('start').reverse().toArray(), []) ?? [];
  if (id === 'new') return <NewTrip />;
  if (id) return <TripView id={id} />;
  return (
    <Page backBtn kicker="Koffer und Capsule" title="Reisen" action={<Button size="sm" icon={<Plane size={15} />} onClick={() => go('/travel/new')}>Neue Reise</Button>}>
      {!trips.length ? <Empty title="Noch keine Reise" text="Gib Ziel, Daten und Aktivitäten ein. ATELIER holt das Wetter und packt aus deiner Garderobe." action={<Button onClick={() => go('/travel/new')}>Reise planen</Button>} icon={<Plane size={28} />} /> : (
        <div className="space-y-3">{trips.map((t) => (
          <Card key={t.id} onClick={() => go(`/travel/${t.id}`)}>
            <div className="flex items-center justify-between"><div><div className="t-title text-[1.3rem]">{t.place.name}</div><div className="t-small text-muted">{t.place.country} · {fmtDate(t.start)} bis {fmtDate(t.end)}</div></div>
              <Badge tone="accent">{Object.values(t.packed).filter(Boolean).length}/{(t.plan?.itemIds.length ?? 0) + (t.plan?.extras.length ?? 0)} gepackt</Badge></div>
          </Card>
        ))}</div>
      )}
    </Page>
  );
}

function NewTrip() {
  const base = useEngineBase();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [start, setStart] = useState(addDays(today(), 14));
  const [end, setEnd] = useState(addDays(today(), 21));
  const [acts, setActs] = useState<string[]>(['restaurant', 'city']);
  const [luggage, setLuggage] = useState<'carry_on' | 'checked'>('checked');
  const [laundry, setLaundry] = useState(false);
  const [busy, setBusy] = useState('');
  const search = async () => { setBusy('Suche Ort'); try { setResults(await geocode(q)); } catch { toast('Ortssuche braucht Internet'); } setBusy(''); };
  const create = async () => {
    if (!place) return;
    setBusy('Wetter und Packliste werden erstellt');
    const wx = await weatherForRange(place, start, end);
    const plan = planTrip({ days: wx.days, start, end, activities: acts, luggage, laundry }, { items: base.items, profile: base.profile, learned: base.learned, seed: Date.now() % 9999 });
    const trip: Trip = { id: uid(), name: place.name, place, start, end, activities: acts, luggage, laundry, packed: {}, createdAt: Date.now(),
      plan: { itemIds: [...plan.itemIds, ...plan.scents, ...plan.care], days: plan.days.map((d) => ({ date: d.date, occasion: d.occasion, slots: d.slots })), extras: [...plan.notes.map((n) => `ℹ ${n}`), ...plan.extras], climate: wx.days, climateSource: wx.source === 'none' ? 'manual' : wx.source } };
    await db.trips.put(trip);
    setBusy('');
    go(`/travel/${trip.id}`);
  };
  return (
    <Page backBtn kicker="Neue Reise" title="Wohin geht's?">
      <div className="flex gap-2"><Input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} placeholder="Stadt, z. B. Fortaleza" /><Button onClick={search} icon={<Search size={15} />}>Suchen</Button></div>
      {results.length > 0 && !place && <div className="card mt-3 divide-y divide-line p-0">{results.map((r) => <button key={r.id} onClick={() => { setPlace(r); setResults([]); }} className="press flex w-full items-center gap-3 px-4 py-3 text-left"><MapPin size={16} className="text-muted" /><span>{r.name}<span className="t-small text-muted"> · {[r.admin, r.country].filter(Boolean).join(', ')}</span></span></button>)}</div>}
      {place && <Card className="mt-3 flex items-center justify-between"><span><b className="font-medium">{place.name}</b> <span className="t-small text-muted">{place.country}</span></span><button className="t-small underline" onClick={() => setPlace(null)}>ändern</button></Card>}
      <div className="mt-5 grid grid-cols-2 gap-3"><Field label="Hinflug"><Input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></Field><Field label="Rückflug"><Input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></Field></div>
      <Section title="Aktivitäten"><div className="flex flex-wrap gap-2">{ACTIVITIES.map((a) => <Chip key={a.id} active={acts.includes(a.id)} onClick={() => setActs(acts.includes(a.id) ? acts.filter((x) => x !== a.id) : [...acts, a.id])}>{a.de}</Chip>)}</div></Section>
      <Section title="Gepäck"><Segmented value={luggage} onChange={setLuggage} options={[{ id: 'carry_on', label: 'Nur Handgepäck' }, { id: 'checked', label: 'Koffer' }]} /><Toggle checked={laundry} onChange={setLaundry} label="Waschmöglichkeit vor Ort" /></Section>
      {busy && <div className="mt-4"><Spinner label={busy} /></div>}
      <Button block className="mt-6" disabled={!place || !!busy} onClick={create}>Packliste erstellen</Button>
      <p className="t-small mt-3 text-faint">Bis 16 Tage im Voraus nutzt ATELIER die Vorhersage, danach das Mittel der gleichen Tage der letzten Jahre.</p>
    </Page>
  );
}

function TripView({ id }: { id: string }) {
  const trip = useLiveQuery(() => db.trips.get(id), [id]);
  const base = useEngineBase();
  const [tab, setTab] = useState<'pack' | 'days' | 'weather'>('pack');
  if (!trip) return <Page backBtn><Spinner /></Page>;
  const byId = new Map(base.items.map((i) => [i.id, i]));
  const plan = trip.plan;
  const toggle = (k: string) => db.trips.update(trip.id, { packed: { ...trip.packed, [k]: !trip.packed[k] } });
  const stats = plan ? capsuleStats(plan.itemIds, base.items) : null;
  const clim = plan?.climate ?? [];
  const avgMax = clim.length ? clim.reduce((a, d) => a + d.tMax, 0) / clim.length : undefined;
  const avgMin = clim.length ? clim.reduce((a, d) => a + d.tMin, 0) / clim.length : undefined;
  const groups: { title: string; ids: string[] }[] = plan ? [
    { title: 'Kleidung', ids: plan.itemIds.filter((i) => ['tops', 'shirts', 'knit', 'bottoms', 'outer'].includes(byId.get(i)?.group ?? '')) },
    { title: 'Schuhe & Accessoires', ids: plan.itemIds.filter((i) => ['shoes', 'acc', 'jewelry', 'watch'].includes(byId.get(i)?.group ?? '')) },
    { title: 'Duft & Pflege', ids: plan.itemIds.filter((i) => ['fragrance', 'deo', 'face', 'hair', 'styling', 'body'].includes(byId.get(i)?.group ?? '')) },
  ] : [];
  return (
    <Page backBtn kicker={`${fmtDate(trip.start)} bis ${fmtDate(trip.end)}`} title={trip.place.name} action={<button onClick={async () => { if (confirm('Reise löschen?')) { await db.trips.delete(trip.id); go('/travel'); } }} className="press grid h-10 w-10 place-items-center rounded-full border border-line" aria-label="Löschen"><Trash2 size={16} /></button>}>
      <Card className="flex items-center gap-4">
        <WeatherIcon code={clim[0]?.code} size={30} />
        <div className="flex-1"><div className="font-serif text-2xl">{fmtTemp(avgMax)} / {fmtTemp(avgMin)}</div><div className="t-small text-muted">{plan?.climateSource === 'forecast' ? 'Vorhersage' : plan?.climateSource === 'history' ? 'Mittel der letzten Jahre' : 'ohne Wetterdaten'} · {clim.filter((d) => (d.precipProb ?? 0) >= 50).length} Regentage</div></div>
        {stats && <div className="text-right"><div className="font-serif text-2xl">{stats.combos}</div><div className="t-small text-muted">Kombinationen</div></div>}
      </Card>
      <div className="mt-5"><Segmented value={tab} onChange={setTab} options={[{ id: 'pack', label: 'Packliste' }, { id: 'days', label: 'Outfits' }, { id: 'weather', label: 'Wetter' }]} /></div>
      {tab === 'pack' && plan && (
        <>
          {groups.map((g) => g.ids.length > 0 && (
            <Section key={g.title} title={g.title}>
              <div className="card divide-y divide-line p-0">{g.ids.map((iid) => { const it = byId.get(iid); if (!it) return null; return (
                <button key={iid} onClick={() => toggle(iid)} className="press flex w-full items-center gap-3 px-4 py-2.5 text-left">
                  <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border', trip.packed[iid] ? 'border-ink bg-ink text-on-ink' : 'border-line')}>{trip.packed[iid] && <Check size={14} />}</span>
                  <div className="h-10 w-10 shrink-0 rounded-lg bg-photo"><ItemImage item={it} className="h-full w-full p-1" /></div>
                  <span className={cx('flex-1 truncate', trip.packed[iid] && 'text-muted line-through')}>{it.name}</span>
                  <span className="t-small text-faint">{SUB[it.sub]?.de}</span>
                </button>); })}</div>
            </Section>
          ))}
          <Section title="Ausserdem">
            <div className="card divide-y divide-line p-0">{plan.extras.map((x) => x.startsWith('ℹ') ? <p key={x} className="t-small px-4 py-3 text-muted">{x.slice(2)}</p> : (
              <button key={x} onClick={() => toggle(x)} className="press flex w-full items-center gap-3 px-4 py-3 text-left">
                <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border', trip.packed[x] ? 'border-ink bg-ink text-on-ink' : 'border-line')}>{trip.packed[x] && <Check size={14} />}</span>
                <span className={cx(trip.packed[x] && 'text-muted line-through')}>{x}</span>
              </button>))}</div>
          </Section>
          <Button variant="secondary" block className="mt-5" onClick={async () => { for (const iid of plan.itemIds) { const it = byId.get(iid); if (it && ['available'].includes(it.status) && ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'shoes'].includes(it.group)) await db.items.update(iid, { status: 'travel' }); } toast('Teile auf „Auf Reisen“ gesetzt'); }}>Kleidung als „Auf Reisen“ markieren</Button>
        </>
      )}
      {tab === 'days' && plan && (
        <div className="mt-5 space-y-3">{plan.days.map((d) => (
          <Card key={d.date} className="p-3">
            <div className="mb-2 flex justify-between"><span className="font-medium">{fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span><span className="t-small text-muted">{OCC[d.occasion]?.de}</span></div>
            <div className="flex gap-2 overflow-x-auto">{(['coat', 'jacket', 'mid', 'base', 'bottom', 'shoes', 'wrist'] as Slot[]).filter((s) => d.slots[s]).map((s) => { const it = byId.get(d.slots[s]!); return it ? <div key={s} className="w-16 shrink-0"><div className="aspect-square rounded-xl bg-photo"><ItemImage item={it} className="h-full w-full p-1" /></div></div> : null; })}</div>
          </Card>
        ))}</div>
      )}
      {tab === 'weather' && (
        <div className="mt-5 card divide-y divide-line p-0">{clim.map((d) => (
          <div key={d.date} className="flex items-center gap-3 px-4 py-2.5">
            <span className="w-24 t-small">{fmtDate(d.date)}</span><WeatherIcon code={d.code} size={18} />
            <span className="flex-1 tabular-nums">{fmtTemp(d.tMax)} / {fmtTemp(d.tMin)}</span>
            <span className="t-small text-muted">{d.humidity ? `${Math.round(d.humidity)}% ` : ''}{d.precipProb !== undefined ? `Regen ${d.precipProb}%` : ''}</span>
          </div>
        ))}</div>
      )}
    </Page>
  );
}

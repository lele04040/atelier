import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Sun, CloudSun, Cloud, CloudFog, CloudDrizzle, CloudRain, CloudSnow, CloudLightning, RefreshCw, ScanLine, MapPin, CalendarDays, ShieldCheck, Heart, LocateFixed } from 'lucide-react';
import { useEngineBase } from '../lib/hooks';
import { db, today, getSetting, setSetting, uid } from '../lib/db';
import { describe } from '../lib/weather';
import { fmtDate, fmtTemp } from '../lib/i18n';
import { generate, evaluate, seedFrom, type Look, type EngineCtx } from '../engine/outfit';
import { OCCASIONS } from '../engine/occasions';
import { freshIdeas } from '../engine/ideas';
import { Button, Chip, ChipRow, Empty, Page, Section, cx, toast } from '../ui/kit';
import { LookCard } from '../ui/LookCard';
import { Collage } from '../ui/media';
import { go } from '../lib/router';
import { grade } from '../engine/outfit';

const ICONS = { sun: Sun, partly: CloudSun, cloud: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, snow: CloudSnow, storm: CloudLightning };

export function WeatherIcon({ code, size = 22 }: { code?: number; size?: number }) {
  const I = ICONS[describe(code).icon];
  return <I size={size} strokeWidth={1.4} />;
}

function greeting() {
  const h = new Date().getHours();
  return h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : 'Guten Abend';
}

function useMyLocation() {
  if (!navigator.geolocation) { toast('Standort nicht verfügbar'); return; }
  navigator.geolocation.getCurrentPosition(async (pos) => {
    await db.places.put({ id: uid(), name: 'Mein Standort', lat: Math.round(pos.coords.latitude * 100) / 100, lon: Math.round(pos.coords.longitude * 100) / 100, isHome: true });
    toast('Standort gespeichert');
  }, () => toast('Standort nicht freigegeben. Ort suchen geht auch.'), { timeout: 15000, maximumAge: 3600_000 });
}

export default function Today() {
  const base = useEngineBase();
  const { items, profile, learned, prefs, home, weather, recent } = base;
  const [occasion, setOccasion] = useState('daily');
  const [shuffle, setShuffle] = useState(0);
  const [override, setOverride] = useState<Look | null>(null);
  const plan = useLiveQuery(() => db.plans.where('date').equals(today()).first(), []);
  const lastBackup = useLiveQuery(() => db.settings.get('lastBackupAt').then((r) => r?.value as number | undefined), []);
  const dirtySince = useLiveQuery(() => db.settings.get('dirtySince').then((r) => r?.value as number | undefined), []);

  useEffect(() => { getSetting<number>(`shuffle:${today()}`, 0).then(setShuffle); }, []);
  useEffect(() => setOverride(null), [occasion, shuffle]);

  const wx = base.ctxFor(occasion);
  const ctx: EngineCtx = { items, profile, learned, occasion, weather: wx, recent, seed: seedFrom(today() + occasion) + shuffle * 97, count: 4, favoriteCombos: base.favoriteCombos };
  const allWear = useLiveQuery(() => db.wear.toArray(), []) ?? [];
  const allOutfits = useLiveQuery(() => db.outfits.toArray(), []) ?? [];
  const ideas = useMemo(() => (items.filter((i) => ['tops', 'shirts', 'knit', 'bottoms', 'shoes'].includes(i.group)).length >= 6 ? freshIdeas({ items, profile, learned, weather: base.ctxFor('daily'), recent, seed: seedFrom('ideas' + today()), favoriteCombos: base.favoriteCombos }, allWear, allOutfits) : []), [items, allWear.length, allOutfits.length, learned, profile]);
  const favLooks = useLiveQuery(() => db.outfits.filter((o) => !!o.favorite && o.kind !== 'combo').toArray(), []) ?? [];
  const result = useMemo(() => (items.length ? generate(ctx) : { looks: [], missing: [] }), [items, occasion, shuffle, wx?.feels, wx?.rain, learned, profile, base.favoriteCombos]);
  const planned = useMemo(() => (plan ? evaluate(plan.slots, { ...ctx, occasion: plan.occasion || occasion }) : null), [plan, items]);
  const main = override ?? planned ?? result.looks[0];
  const alts = result.looks.filter((l) => l !== main).slice(0, 3);
  const wardrobeCount = items.filter((i) => ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'shoes'].includes(i.group)).length;
  const backupDue = items.length > 0 && (!lastBackup || Date.now() - lastBackup > 14 * 86400000) && !!dirtySince;
  const d = weather?.days.find((x) => x.date === today());
  const desc = describe(weather?.code);

  const reshuffle = async () => { const n = shuffle + 1; setShuffle(n); await setSetting(`shuffle:${today()}`, n); };

  return (
    <Page kicker={fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long' })} title={greeting()}>
      {/* weather strip */}
      {home === null && !base.manual ? (
        <div className="card p-4">
          <div className="flex items-center gap-3"><WeatherIcon code={2} size={30} /><div><div className="font-medium">Wetter für deine Looks</div><div className="t-small text-muted">Einmal Standort freigeben, fertig.</div></div></div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" icon={<LocateFixed size={15} />} onClick={() => useMyLocation()}>Standort verwenden</Button>
            <Button size="sm" variant="secondary" onClick={() => go('/settings?tab=places')}>Ort suchen</Button>
          </div>
        </div>
      ) : (
      <button onClick={() => go('/settings?tab=places')} className="press card flex w-full items-center gap-4 p-4 text-left">
        <div className="text-accent"><WeatherIcon code={weather?.code} size={34} /></div>
        <div className="min-w-0 flex-1">
          {weather ? (
            <>
              <div className="flex items-baseline gap-2"><span className="font-serif text-3xl">{fmtTemp(weather.temp, prefs.tempUnit)}</span><span className="t-small text-muted">gefühlt {fmtTemp(weather.feels, prefs.tempUnit)}</span></div>
              <div className="t-small truncate text-muted"><MapPin size={12} className="mr-1 inline" />{weather.place} · {desc.de}{d ? ` · ${fmtTemp(d.tMax)} / ${fmtTemp(d.tMin)}` : ''}{d?.precipProb !== undefined ? ` · Regen ${d.precipProb}%` : ''}{d?.uv !== undefined ? ` · UV ${Math.round(d.uv)}` : ''}</div>
            </>
          ) : home === null ? (
            <><div className="font-medium">Standort festlegen</div><div className="t-small text-muted">Für Wetter und passende Looks</div></>
          ) : base.manual ? (
            <><div className="font-medium">{base.manual.temp}° (manuell)</div><div className="t-small text-muted">Offline-Eingabe</div></>
          ) : (
            <div className="t-small text-muted loading">Wetter wird geladen</div>
          )}
        </div>
        {weather && base.weatherState === 'offline' && <span className="t-small text-warn">offline</span>}
      </button>
      )}
      {weather && (
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
          {weather.days.slice(1, 8).map((x) => (
            <div key={x.date} className="flex w-14 shrink-0 flex-col items-center rounded-2xl border border-line bg-surface py-2 text-center">
              <div className="t-label text-[0.6rem] text-muted">{fmtDate(x.date, { weekday: 'short' })}</div>
              <div className="my-1 text-muted"><WeatherIcon code={x.code} size={18} /></div>
              <div className="text-[0.8rem] tabular-nums">{fmtTemp(x.tMax)}</div>
              <div className="text-[0.7rem] tabular-nums text-faint">{fmtTemp(x.tMin)}</div>
            </div>
          ))}
        </div>
      )}

      {backupDue && (
        <button onClick={() => go('/settings?tab=backup')} className="press mt-4 flex w-full items-center gap-3 rounded-2xl border border-accent/40 bg-accent-soft p-3 text-left">
          <ShieldCheck size={20} className="text-accent" />
          <span className="t-small"><b className="font-medium">Sicherung empfohlen.</b> Neue Daten seit der letzten Sicherung.</span>
        </button>
      )}

      {(() => { const own = items.filter((i) => !i.demo && !['sold', 'archived'].includes(i.status)); const n = own.filter((i) => !i.imageId).length; return own.length >= 3 && n > 0 ? (
        <button onClick={() => go('/photos')} className="press mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left">
          <span className="t-small"><b className="font-medium">{n} ohne echtes Bild.</b> Echte Fotos machen deine Looks realistisch.</span><span className="t-small text-accent">Ergänzen</span>
        </button>) : null; })()}

      <Section title="Anlass">
        <ChipRow>
          {OCCASIONS.map((o) => <Chip key={o.id} active={occasion === o.id} onClick={() => setOccasion(o.id)}>{o.de}</Chip>)}
        </ChipRow>
      </Section>

      <Section title={planned && !override ? 'Geplanter Look' : 'Look des Tages'} action={main && <button onClick={reshuffle} className="press flex items-center gap-1.5 t-small text-muted"><RefreshCw size={14} />Neu mischen</button>}>
        {!items.length ? (
          <Empty title="Deine Garderobe wartet" text="Scanne deine ersten Teile oder probiere ATELIER mit der Demo-Garderobe aus." icon={<ScanLine size={30} />} action={<div className="flex flex-wrap justify-center gap-2"><Button onClick={() => go('/scan')}>Erste Teile scannen</Button><Button variant="secondary" onClick={() => go('/settings?tab=data')}>Demo laden</Button></div>} />
        ) : !main ? (
          <Empty title="Fast bereit" text={`Für einen kompletten Look fehlen noch: ${result.missing.join(', ') || 'passende Teile für dieses Wetter oder diesen Anlass'}.`} action={<Button onClick={() => go('/scan')}>Teile hinzufügen</Button>} />
        ) : (
          <LookCard look={main} items={items} ctx={ctx} onChange={setOverride} subtitle={[wx ? `${Math.round(wx.feels)}° gefühlt` : null, wx?.rain ? 'Regen' : null, home?.name].filter(Boolean).join(' · ')} />
        )}
        {wardrobeCount > 0 && wardrobeCount < 8 && <p className="t-small mt-3 text-muted">Tipp: Ab etwa 15 Kleidungsstücken werden die Looks deutlich abwechslungsreicher.</p>}
      </Section>

      {ideas.length > 0 && (
        <Section title="Neue Ideen von ATELIER" action={<span className="t-small text-muted">noch nie getragen</span>}>
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {ideas.map((l, i) => (
              <button key={i} onClick={() => { setOverride(l); window.scrollTo({ top: 200, behavior: 'smooth' }); }} className="press card w-[70%] shrink-0 snap-start p-3 text-left sm:w-[44%]">
                <div className="mb-2 flex items-baseline justify-between"><span className="rounded-full bg-accent px-2 py-0.5 text-[0.62rem] font-medium tracking-wider text-on-ink">NEU</span><span className="font-serif text-xl">{grade(l.score)}</span></div>
                <Collage slots={l.slots} items={items} layout="grid" />
                <div className="mt-2 truncate font-serif text-lg">{l.title}</div>
                <div className="t-small truncate text-muted">{OCCASIONS.find((o) => o.id === l.occasion)?.de}</div>
              </button>
            ))}
          </div>
        </Section>
      )}

      {favLooks.length > 0 && (
        <Section title="Deine Lieblingslooks" action={<button onClick={() => go('/favorites')} className="t-small text-muted">Alle</button>}>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {favLooks.slice(0, 8).map((o) => (
              <button key={o.id} onClick={() => go(`/outfits/${o.id}`)} className="press w-40 shrink-0 text-left">
                <Collage slots={o.slots} items={items} layout="flatlay" positions={o.positions} />
                <div className="mt-1 flex items-center gap-1 truncate font-serif text-base"><Heart size={12} className="shrink-0 fill-accent text-accent" />{o.name}</div>
              </button>
            ))}
          </div>
        </Section>
      )}

      {alts.length > 0 && (
        <Section title="Alternativen">
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {alts.map((l, i) => (
              <button key={i} onClick={() => { setOverride(l); window.scrollTo({ top: 200, behavior: 'smooth' }); }} className="press card w-[72%] shrink-0 snap-start p-3 text-left sm:w-[46%]">
                <div className="mb-2 flex items-baseline justify-between"><span className="t-label text-muted">{['Sicher', 'Elegant', 'Mutig'][i] ?? 'Variante'}</span><span className="font-serif text-xl">{grade(l.score)}</span></div>
                <Collage slots={l.slots} items={items} layout="flatlay" />
                <div className="mt-2 truncate font-serif text-lg">{l.title}</div>
              </button>
            ))}
          </div>
        </Section>
      )}

      <Section>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => go('/scan')} className={cx('press card flex flex-col gap-2 p-4 text-left')}><ScanLine size={20} className="text-accent" /><span className="font-medium">Scannen</span><span className="t-small text-muted">Foto, Barcode, Name</span></button>
          <button onClick={() => go('/calendar')} className="press card flex flex-col gap-2 p-4 text-left"><CalendarDays size={20} className="text-accent" /><span className="font-medium">Woche planen</span><span className="t-small text-muted">7 Looks mit Wetter</span></button>
        </div>
      </Section>
    </Page>
  );
}

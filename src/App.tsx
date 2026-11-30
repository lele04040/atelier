import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Sun as SunI, Shirt, ScanLine, Sparkles, User, Fingerprint, Delete, PersonStanding } from 'lucide-react';
import { useRoute, go } from './lib/router';
import { usePrefs, useSettingRaw } from './lib/settings';
import { setLang, t } from './lib/i18n';
import { db, setSetting } from './lib/db';
import { checkPin, getLock, unlockBiometric } from './lib/lock';
import { loadDemo } from './lib/demo';
import { Toaster, Button, TextArea, cx, toast } from './ui/kit';
import Today from './screens/Today';
import Wardrobe from './screens/Wardrobe';
import ItemDetail from './screens/ItemDetail';
import Scan from './screens/Scan';
import Stylist from './screens/Stylist';
import Profile from './screens/Profile';
import Fragrance from './screens/Fragrance';
import Grooming from './screens/Grooming';
import Travel from './screens/Travel';
import Discover from './screens/Discover';
import Favorites from './screens/Favorites';
import Photos from './screens/Photos';
import SettingsScreen, { applyProfileCode } from './screens/Settings';
import { Calendar, Analytics, Laundry, Outfits, Guide } from './screens/More';
import { restoreBackup, isEncrypted } from './lib/backup';
const TryOn = lazy(() => import('./screens/TryOn'));

const TABS = [
  { id: 'today', de: 'Heute', I: SunI },
  { id: 'wardrobe', de: 'Garderobe', I: Shirt },
  { id: 'scan', de: 'Scan', I: ScanLine },
  { id: 'tryon', de: 'Anprobe', I: PersonStanding },
  { id: 'stylist', de: 'Stylist', I: Sparkles },
  { id: 'profile', de: 'Profil', I: User },
];
const TAB_OF: Record<string, string> = { item: 'wardrobe', fragrance: 'profile', grooming: 'profile', travel: 'profile', discover: 'profile', calendar: 'profile', analytics: 'profile', laundry: 'profile', outfits: 'profile', settings: 'profile', guide: 'profile', favorites: 'profile', photos: 'wardrobe' };

function useTheme(theme: 'system' | 'light' | 'dark') {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#0D0D0C' : '#F5F2EC'));
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

export default function App() {
  const prefs = usePrefs();
  const route = useRoute();
  const onboarded = useSettingRaw<boolean>('onboarded');
  const [locked, setLocked] = useState<boolean | null>(null);
  const hiddenAt = useRef<number | null>(null);
  useTheme(prefs.theme);
  setLang(prefs.lang);

  useEffect(() => { getLock().then((l) => setLocked(!!l?.enabled)); }, []);
  useEffect(() => {
    const on = async () => {
      if (document.visibilityState === 'hidden') hiddenAt.current = Date.now();
      else if (hiddenAt.current && Date.now() - hiddenAt.current > prefs.autoLockMin * 60_000) {
        const l = await getLock();
        if (l?.enabled) setLocked(true);
      }
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, [prefs.autoLockMin]);

  if (locked === null || onboarded === undefined) return <Splash />;
  if (locked) return <LockScreen onUnlock={() => setLocked(false)} />;
  if (!onboarded) return <Onboarding />;

  const top = route.parts[0] || 'today';
  const active = TAB_OF[top] ?? top;
  let screen: React.ReactNode;
  switch (top) {
    case 'wardrobe': screen = <Wardrobe />; break;
    case 'item': screen = <ItemDetail id={route.parts[1]} />; break;
    case 'scan': screen = <Scan />; break;
    case 'stylist': screen = <Stylist />; break;
    case 'profile': screen = <Profile />; break;
    case 'fragrance': screen = <Fragrance />; break;
    case 'grooming': screen = <Grooming />; break;
    case 'travel': screen = <Travel />; break;
    case 'discover': screen = <Discover />; break;
    case 'favorites': screen = <Favorites />; break;
    case 'photos': screen = <Photos />; break;
    case 'calendar': screen = <Calendar />; break;
    case 'analytics': screen = <Analytics />; break;
    case 'laundry': screen = <Laundry />; break;
    case 'outfits': screen = <Outfits />; break;
    case 'settings': screen = <SettingsScreen />; break;
    case 'guide': screen = <Guide />; break;
    case 'tryon': screen = <Suspense fallback={<div className="grid min-h-[60dvh] place-items-center t-small text-muted">3D wird geladen</div>}><TryOn /></Suspense>; break;
    default: screen = <Today />;
  }
  return (
    <div className="min-h-dvh bg-bg">
      <main key={route.path} className="rise">{screen}</main>
      <nav className="glass fixed inset-x-0 bottom-0 z-40 border-t border-line pb-safe" aria-label="Hauptnavigation">
        <div className="mx-auto flex max-w-xl items-stretch justify-around px-2 pt-1.5">
          {TABS.map(({ id, de, I }) => {
            const on = active === id;
            const center = id === 'scan';
            return (
              <button key={id} onClick={() => go(`/${id}`)} aria-current={on ? 'page' : undefined} className="press flex flex-1 flex-col items-center gap-1 py-1.5">
                {center ? (
                  <span className={cx('grid h-11 w-11 place-items-center rounded-full', on ? 'bg-accent text-on-ink' : 'bg-ink text-on-ink')}><I size={20} strokeWidth={1.6} /></span>
                ) : (
                  <I size={22} strokeWidth={on ? 1.9 : 1.4} className={on ? 'text-ink' : 'text-faint'} />
                )}
                {!center && <span className={cx('text-[0.66rem] tracking-wide', on ? 'text-ink' : 'text-faint')}>{t(de)}</span>}
              </button>
            );
          })}
        </div>
      </nav>
      <Toaster />
    </div>
  );
}

function Wordmark({ big }: { big?: boolean }) {
  return (
    <div className="text-center">
      <svg viewBox="0 0 100 80" className={cx('mx-auto', big ? 'h-20' : 'h-12')} aria-hidden="true"><path d="M50 6 L18 74 M50 6 L82 74 M30 50 H70" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>
      <div className={cx('wordmark mt-3', big ? 'text-4xl' : 'text-2xl')}>Atelier</div>
      <div className="wordmark mt-2 text-[0.62rem] text-muted">The Art of Personal Style</div>
    </div>
  );
}

function Splash() {
  return <div className="grid min-h-dvh place-items-center bg-bg text-ink"><Wordmark /></div>;
}

function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [bio, setBio] = useState(false);
  useEffect(() => { getLock().then((l) => { if (l?.credId) { setBio(true); unlockBiometric().then((ok) => ok && onUnlock()); } }); }, []);
  const press = async (d: string) => {
    const next = (pin + d).slice(0, 8);
    setPin(next); setErr('');
    if (next.length >= 4) {
      const r = await checkPin(next);
      if (r === 'ok') onUnlock();
      else if (r === 'wait') { setErr('Zu viele Versuche, kurz warten'); setPin(''); }
      else if (next.length >= 8) { setErr('Falsche PIN'); setPin(''); }
    }
  };
  useEffect(() => { if (pin.length >= 4 && pin.length < 8) { const tmo = setTimeout(async () => { const r = await checkPin(pin); if (r === 'ok') onUnlock(); else { setErr(r === 'wait' ? 'Zu viele Versuche, kurz warten' : 'Falsche PIN'); setPin(''); } }, 900); return () => clearTimeout(tmo); } }, [pin]);
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-bg px-6 text-ink pt-safe pb-safe">
      <Wordmark />
      <div className="flex gap-3">{Array.from({ length: Math.max(4, pin.length) }).map((_, i) => <span key={i} className={cx('h-3 w-3 rounded-full border border-ink', i < pin.length && 'bg-ink')} />)}</div>
      <div className="h-5 t-small text-bad">{err}</div>
      <div className="grid grid-cols-3 gap-4">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} onClick={() => press(d)} className="press h-16 w-16 rounded-full border border-line bg-surface font-serif text-2xl">{d}</button>)}
        <button onClick={() => unlockBiometric().then((ok) => ok && onUnlock())} disabled={!bio} className="press grid h-16 w-16 place-items-center rounded-full disabled:opacity-0" aria-label="Face ID"><Fingerprint size={24} /></button>
        <button onClick={() => press('0')} className="press h-16 w-16 rounded-full border border-line bg-surface font-serif text-2xl">0</button>
        <button onClick={() => setPin(pin.slice(0, -1))} className="press grid h-16 w-16 place-items-center rounded-full" aria-label="Löschen"><Delete size={22} /></button>
      </div>
    </div>
  );
}

function Onboarding() {
  const [step, setStep] = useState<'start' | 'code' | 'restore'>('start');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [pass, setPass] = useState('');
  const [file, setFile] = useState<Uint8Array | null>(null);
  const finish = async (to = '/today') => { await setSetting('onboarded', true); go(to); };
  const standalone = typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone);
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  return (
    <div className="min-h-dvh bg-[#0D0D0C] px-6 text-[#EEEAE2] pt-safe pb-safe">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center py-10">
        <div className="rise"><Wordmark big /></div>
        <p className="mt-10 text-center font-serif text-xl italic text-[#cfc9bd]">Dein privater Stylist. Kennt jedes Teil, jeden Duft und das Wetter von morgen.</p>
        {ios && !standalone && (
          <div className="mt-8 rounded-2xl border border-white/15 p-4 text-[0.85rem] text-[#cfc9bd]">
            <b className="text-white">Zuerst installieren:</b> unten auf Teilen tippen, dann „Zum Home-Bildschirm“. Danach ATELIER vom Home-Bildschirm öffnen und hier weitermachen. iOS speichert Safari und App getrennt.
          </div>
        )}
        {step === 'start' && (
          <div className="mt-8 space-y-3">
            <Button block size="lg" variant="accent" onClick={() => finish('/today')}>Loslegen</Button>
            <Button block className="!bg-white/10 !text-white" onClick={() => setStep('restore')}>Sicherung wiederherstellen (neues Handy)</Button>
            <div className="flex justify-center gap-5 pt-2 text-[0.8rem] text-[#9a958c]">
              <button className="underline" onClick={() => setStep('code')}>Startprofil-Code</button>
              <button className="underline" onClick={async () => { setBusy(true); await loadDemo(); await finish(); }}>{busy ? 'Lädt' : 'Demo ausprobieren'}</button>
            </div>
            <p className="pt-2 text-center text-[0.75rem] text-[#7b766d]">Dein Stil ist schon eingestellt: Modern Old Money, Quiet Luxury, Silberschmuck, Kreuzkette, links Uhr oder Armband. Alles änderbar unter Profil.</p>
          </div>
        )}
        {step === 'code' && (
          <div className="mt-8">
            <Button block variant="accent" onClick={async () => { try { const t = await navigator.clipboard.readText(); setCode(t); if (await applyProfileCode(t)) { toast('Profil übernommen'); finish('/today'); } else toast('Kein gültiger Code in der Zwischenablage'); } catch { toast('Bitte unten einfügen'); } }}>Aus Zwischenablage einfügen</Button>
            <TextArea value={code} onChange={(e) => setCode(e.target.value)} placeholder="oder hier einfügen: ATELIER-PROFIL:{…}" className="mt-3 !border-white/20 !bg-white/5 font-mono text-[0.75rem] !text-white" />
            <div className="mt-3 flex gap-2"><Button className="flex-1 !bg-white/10 !text-white" onClick={() => setStep('start')}>Zurück</Button><Button variant="accent" className="flex-1" onClick={async () => { if (await applyProfileCode(code)) { toast('Profil übernommen'); finish('/today'); } else toast('Code ungültig'); }}>Übernehmen</Button></div>
          </div>
        )}
        {step === 'restore' && (
          <div className="mt-8 space-y-3">
            <label className="press block cursor-pointer rounded-full border border-white/20 px-4 py-3 text-center text-[0.9rem]">{file ? 'Datei gewählt' : 'Sicherungsdatei wählen'}<input type="file" accept=".zip,.atelier,application/zip,application/octet-stream" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setFile(new Uint8Array(await f.arrayBuffer())); }} /></label>
            {file && isEncrypted(file) && <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Passwort der Sicherung" className="h-11 w-full rounded-2xl border border-white/20 bg-white/5 px-4 text-white outline-none" />}
            <div className="flex gap-2"><Button className="flex-1 !bg-white/10 !text-white" onClick={() => setStep('start')}>Zurück</Button><Button variant="accent" className="flex-1" disabled={!file} loading={busy} onClick={async () => { setBusy(true); try { const m = await restoreBackup(file!, { passphrase: pass || undefined, mode: 'replace' }); toast(`${m.counts.items ?? 0} Teile wiederhergestellt`); await finish(); } catch (e: any) { toast(e?.message === 'PASSWORD_REQUIRED' ? 'Passwort nötig' : e?.message || 'Fehler'); } setBusy(false); }}>Wiederherstellen</Button></div>
          </div>
        )}
        <p className="mt-10 text-center text-[0.72rem] text-[#7b766d]">Deine Daten bleiben auf diesem Gerät. Keine Konten, keine Werbung, kein Tracking.</p>
      </div>
      <Toaster />
    </div>
  );
}
void db;

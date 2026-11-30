import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Upload, ShieldCheck, Lock, Fingerprint, Trash2, MapPin, FileSpreadsheet } from 'lucide-react';
import { db, setSetting, requestPersistence, uid } from '../lib/db';
import { usePrefs, updatePrefs, updateProfile, parseProfileCode, useSetting } from '../lib/settings';
import { createBackup, deliverFile, restoreBackup, itemsCsv, isEncrypted } from '../lib/backup';
import { getLock, setPin, disableLock, enrollBiometrics, biometricsAvailable, type LockConfig } from '../lib/lock';
import { geocode } from '../lib/weather';
import { loadDemo, removeDemo } from '../lib/demo';
import type { Place } from '../lib/types';
import { Badge, Button, Card, Field, Input, Page, Section, Segmented, Select, Spinner, TextArea, Toggle, toast } from '../ui/kit';
import { useRoute } from '../lib/router';
import { AI_MODELS } from '../scan/engines';

type Tab = 'general' | 'places' | 'lock' | 'backup' | 'data';

export default function SettingsScreen() {
  const route = useRoute();
  const [tab, setTab] = useState<Tab>((route.query.get('tab') as Tab) || 'general');
  return (
    <Page backBtn title="Einstellungen">
      <div className="no-scrollbar -mx-4 overflow-x-auto px-4"><div className="min-w-[520px]"><Segmented value={tab} onChange={setTab} options={[{ id: 'general', label: 'Allgemein' }, { id: 'places', label: 'Orte' }, { id: 'lock', label: 'Sperre' }, { id: 'backup', label: 'Sicherung' }, { id: 'data', label: 'Daten' }]} /></div></div>
      {tab === 'general' && <General />}
      {tab === 'places' && <Places />}
      {tab === 'lock' && <LockTab />}
      {tab === 'backup' && <Backup />}
      {tab === 'data' && <Data />}
    </Page>
  );
}

function General() {
  const p = usePrefs();
  return (
    <>
      <Section title="Darstellung"><Segmented value={p.theme} onChange={(v) => updatePrefs({ theme: v })} options={[{ id: 'system', label: 'System' }, { id: 'light', label: 'Hell' }, { id: 'dark', label: 'Dunkel' }]} /></Section>
      <Section title="Sprache"><Segmented value={p.lang} onChange={(v) => updatePrefs({ lang: v })} options={[{ id: 'de', label: 'Deutsch' }, { id: 'en', label: 'English (teilweise)' }]} /></Section>
      <Section title="Einheiten">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Temperatur"><Select value={p.tempUnit} onChange={(v) => updatePrefs({ tempUnit: v as any })} options={[{ id: 'C', label: '°C' }, { id: 'F', label: '°F' }]} /></Field>
          <Field label="Währung"><Select value={p.currency} onChange={(v) => updatePrefs({ currency: v as any })} options={['CHF', 'EUR', 'USD', 'BRL'].map((c) => ({ id: c, label: c }))} /></Field>
        </div>
      </Section>
      <Section title="Claude-Brücke">
        <Card>
          <p className="t-small text-muted">„In Claude fragen“ kopiert einen fertigen Text mit deinem Profil und deiner Garderobe und öffnet Claude. Dort einfügen, Foto anhängen. Nutzt dein bestehendes Abo, keine API-Kosten, nichts wird automatisch gesendet.</p>
          <Field label="Adresse" className="mt-3"><Input value={p.claudeUrl} onChange={(e) => updatePrefs({ claudeUrl: e.target.value })} /></Field>
        </Card>
      </Section>
      <Section title="Experimentelle KI (optional)">
        <Card className="t-small space-y-1 text-muted">
          <p>Freistellen: {AI_MODELS.background.id}, {AI_MODELS.background.size}. Lizenz: {AI_MODELS.background.license}.</p>
          <p>Kategorie: {AI_MODELS.classify.id}, {AI_MODELS.classify.size}. Lizenz: {AI_MODELS.classify.license}.</p>
          <p>Laden nur, wenn du beim Scannen darauf tippst. Danach offline im Browser-Speicher.</p>
        </Card>
      </Section>
    </>
  );
}

function Places() {
  const places = useLiveQuery(() => db.places.toArray(), []) ?? [];
  const manual = useSetting<{ temp: number; rain: boolean; humidity: number } | null>('manualWeather', null);
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const add = async (p: Place, home: boolean) => {
    if (home) for (const x of places) if (x.isHome) await db.places.update(x.id, { isHome: false });
    await db.places.put({ ...p, id: uid(), isHome: home || !places.length });
    setRes([]); setQ('');
  };
  return (
    <>
      <Section title="Ort suchen">
        <div className="flex gap-2"><Input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={async (e) => { if (e.key === 'Enter') { setBusy(true); try { setRes(await geocode(q)); } catch { toast('Braucht Internet'); } setBusy(false); } }} placeholder="z. B. Zürich" /><Button onClick={async () => { setBusy(true); try { setRes(await geocode(q)); } catch { toast('Braucht Internet'); } setBusy(false); }}>Suchen</Button></div>
        {busy && <div className="mt-3"><Spinner /></div>}
        {res.length > 0 && <div className="card mt-3 divide-y divide-line p-0">{res.map((r) => (
          <div key={r.id} className="flex items-center gap-2 px-4 py-2.5"><MapPin size={15} className="text-muted" /><span className="flex-1">{r.name} <span className="t-small text-muted">{[r.admin, r.country].filter(Boolean).join(', ')}</span></span><Button size="sm" onClick={() => add(r, true)}>Zuhause</Button><Button size="sm" variant="secondary" onClick={() => add(r, false)}>Merken</Button></div>
        ))}</div>}
      </Section>
      <Section title="Gespeicherte Orte">
        {!places.length ? <p className="t-small text-muted">Noch kein Ort. Dein Zuhause bestimmt das Wetter auf Today.</p> : <div className="card divide-y divide-line p-0">{places.map((p) => (
          <div key={p.id} className="flex items-center gap-2 px-4 py-2.5"><span className="flex-1">{p.name} <span className="t-small text-muted">{p.country}</span></span>{p.isHome ? <Badge tone="accent">Zuhause</Badge> : <Button size="sm" variant="secondary" onClick={() => add(p, true).then(() => db.places.delete(p.id))}>Als Zuhause</Button>}<button onClick={() => db.places.delete(p.id)} className="press p-2 text-muted" aria-label="Löschen"><Trash2 size={15} /></button></div>
        ))}</div>}
      </Section>
      <Section title="Wetter manuell (offline)">
        <Card>
          <Toggle checked={!!manual} onChange={(v) => setSetting('manualWeather', v ? { temp: 15, rain: false, humidity: 60 } : null)} label="Manuelles Wetter verwenden" hint="Überschreibt das Live-Wetter für heute" />
          {manual && <div className="mt-2 grid grid-cols-2 gap-3">
            <Field label="Gefühlt °C"><Input inputMode="numeric" value={manual.temp} onChange={(e) => setSetting('manualWeather', { ...manual, temp: Number(e.target.value) || 0 })} /></Field>
            <Field label="Luftfeuchte %"><Input inputMode="numeric" value={manual.humidity} onChange={(e) => setSetting('manualWeather', { ...manual, humidity: Number(e.target.value) || 0 })} /></Field>
            <div className="col-span-2"><Toggle checked={manual.rain} onChange={(v) => setSetting('manualWeather', { ...manual, rain: v })} label="Regen" /></div>
          </div>}
        </Card>
        <p className="t-small mt-3 text-faint">Wetterdaten: Open-Meteo (CC BY 4.0), frei für private Nutzung, ohne Konto.</p>
      </Section>
    </>
  );
}

function LockTab() {
  const [lock, setLock] = useState<LockConfig | null>(null);
  const [pin, setPinV] = useState('');
  const [bio, setBio] = useState(false);
  const p = usePrefs();
  const refresh = () => getLock().then(setLock);
  useEffect(() => { refresh(); biometricsAvailable().then(setBio); }, []);
  return (
    <>
      <Section title="App-Sperre">
        <Card>
          <div className="flex items-center gap-3"><Lock size={20} className="text-accent" /><span className="flex-1">{lock?.enabled ? 'Sperre aktiv' : 'Keine Sperre'}</span>{lock?.enabled && <Badge tone="good">PIN</Badge>}{lock?.credId && <Badge tone="good">Face ID</Badge>}</div>
          <Field label={lock?.enabled ? 'Neue PIN' : 'PIN festlegen (4 bis 8 Ziffern)'} className="mt-4"><Input type="password" inputMode="numeric" autoComplete="new-password" value={pin} onChange={(e) => setPinV(e.target.value.replace(/\D/g, '').slice(0, 8))} /></Field>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button disabled={pin.length < 4} onClick={async () => { await setPin(pin); setPinV(''); await refresh(); toast('PIN gesetzt'); }}>PIN speichern</Button>
            {lock?.enabled && bio && <Button variant="secondary" icon={<Fingerprint size={15} />} onClick={async () => { try { toast((await enrollBiometrics()) ? 'Face ID aktiviert' : 'Nicht aktiviert'); } catch { toast('Face ID nicht verfügbar'); } refresh(); }}>Face ID einrichten</Button>}
            {lock?.enabled && <Button variant="danger" onClick={async () => { if (confirm('Sperre entfernen?')) { await disableLock(); refresh(); } }}>Sperre entfernen</Button>}
          </div>
        </Card>
        <Field label="Automatisch sperren nach" className="mt-4"><Select value={String(p.autoLockMin)} onChange={(v) => updatePrefs({ autoLockMin: Number(v) })} options={[{ id: '0', label: 'Sofort' }, { id: '1', label: '1 Minute' }, { id: '3', label: '3 Minuten' }, { id: '10', label: '10 Minuten' }, { id: '60', label: '1 Stunde' }]} /></Field>
        <p className="t-small mt-3 text-faint">Die PIN wird nur als Hash gespeichert. Face ID nutzt einen lokalen Passkey (experimentell). Die Sperre schützt die App-Oberfläche, deine Daten schützt zusätzlich die iPhone-Sperre und das Passwort deiner Sicherung.</p>
      </Section>
    </>
  );
}

function Backup() {
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [busy, setBusy] = useState('');
  const [file, setFile] = useState<Uint8Array | null>(null);
  const [needPass, setNeedPass] = useState(false);
  const [restorePass, setRestorePass] = useState('');
  const [mode, setMode] = useState<'replace' | 'merge'>('replace');
  const last = useSetting<number | null>('lastBackupAt', null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => { navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null)); }, []);
  const doExport = async () => {
    if (pass && pass !== pass2) { toast('Passwörter stimmen nicht überein'); return; }
    setBusy('Sicherung wird erstellt');
    try {
      const b = await createBackup({ passphrase: pass || undefined });
      const r = await deliverFile(b.bytes, b.name, pass ? 'application/octet-stream' : 'application/zip');
      if (r !== 'cancelled') { await setSetting('lastBackupAt', Date.now()); await setSetting('dirtySince', null); toast('Sicherung erstellt'); }
    } catch (e: any) { toast(e?.message || 'Fehler'); }
    setBusy('');
  };
  const doRestore = async () => {
    if (!file) return;
    if (mode === 'replace' && !confirm('Alle aktuellen Daten werden durch die Sicherung ersetzt. Fortfahren?')) return;
    setBusy('Wird wiederhergestellt');
    try {
      const meta = await restoreBackup(file, { passphrase: restorePass || undefined, mode });
      toast(`Wiederhergestellt: ${meta.counts.items ?? 0} Teile`);
      setFile(null); setNeedPass(false); setRestorePass('');
    } catch (e: any) { toast(e?.message === 'PASSWORD_REQUIRED' ? 'Passwort nötig' : e?.message || 'Fehler'); }
    setBusy('');
  };
  return (
    <>
      <Section title="Status">
        <Card className="flex items-center gap-3"><ShieldCheck size={20} className="text-accent" /><div className="flex-1"><div>{last ? `Letzte Sicherung ${new Date(last).toLocaleDateString('de-CH')}` : 'Noch keine Sicherung'}</div><div className="t-small text-muted">Dauerhafter Speicher: {persisted === null ? 'unbekannt' : persisted ? 'gewährt' : 'nicht gewährt'}</div></div>{!persisted && <Button size="sm" variant="secondary" onClick={async () => setPersisted(await requestPersistence())}>Anfragen</Button>}</Card>
      </Section>
      <Section title="Sicherung erstellen">
        <Card>
          <p className="t-small text-muted">Enthält alle Teile, Fotos, Looks, Reisen und Einstellungen. Mit Passwort wird die Datei AES-256-verschlüsselt. Auf dem iPhone: „In Dateien sichern“ und iCloud Drive wählen.</p>
          <div className="mt-3 grid grid-cols-2 gap-3"><Field label="Passwort (empfohlen)"><Input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="new-password" /></Field><Field label="Wiederholen"><Input type="password" value={pass2} onChange={(e) => setPass2(e.target.value)} autoComplete="new-password" /></Field></div>
          <Button className="mt-4" block icon={<Download size={16} />} loading={busy === 'Sicherung wird erstellt'} onClick={doExport}>{pass ? 'Verschlüsselt sichern' : 'Ohne Passwort sichern'}</Button>
          <p className="t-small mt-2 text-faint">Passwort vergessen heisst: Sicherung verloren. Notiere es sicher.</p>
        </Card>
      </Section>
      <Section title="Wiederherstellen (z. B. neues Handy)">
        <Card>
          <label className="press inline-flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2.5 text-[0.88rem]"><Upload size={16} />Sicherungsdatei wählen<input type="file" accept=".zip,.atelier,application/zip,application/octet-stream" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const b = new Uint8Array(await f.arrayBuffer()); setFile(b); setNeedPass(isEncrypted(b)); }} /></label>
          {file && <>
            {needPass && <Field label="Passwort der Sicherung" className="mt-3"><Input type="password" value={restorePass} onChange={(e) => setRestorePass(e.target.value)} /></Field>}
            <div className="mt-3"><Segmented value={mode} onChange={setMode} options={[{ id: 'replace', label: 'Ersetzen' }, { id: 'merge', label: 'Zusammenführen' }]} /></div>
            <Button className="mt-3" block loading={busy === 'Wird wiederhergestellt'} onClick={doRestore}>Wiederherstellen</Button>
          </>}
        </Card>
      </Section>
      <Section title="Export">
        <Button variant="secondary" icon={<FileSpreadsheet size={16} />} onClick={async () => deliverFile(itemsCsv(await db.items.toArray()), 'atelier-garderobe.csv', 'text/csv')}>Garderobe als CSV</Button>
      </Section>
    </>
  );
}

function Data() {
  const demoCount = useLiveQuery(() => db.items.filter((i) => !!i.demo).count(), []) ?? 0;
  const [code, setCode] = useState('');
  return (
    <>
      <Section title="Startprofil-Code">
        <Card>
          <p className="t-small text-muted">Füge deinen persönlichen Startprofil-Code ein (aus dem Chat). Er setzt Stil, Farben, Schmuckregeln und deinen Wohnort.</p>
          <TextArea className="mt-3 font-mono text-[0.75rem]" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ATELIER-PROFIL:{…}" />
          <Button className="mt-3" disabled={!code.trim()} onClick={async () => { const ok = await applyProfileCode(code); toast(ok ? 'Profil übernommen' : 'Code ungültig'); if (ok) setCode(''); }}>Übernehmen</Button>
        </Card>
      </Section>
      <Section title="Demo-Garderobe">
        <Card>
          <p className="t-small text-muted">Zum Ausprobieren: rund 45 Beispielteile, als DEMO markiert. Entfernen löscht nur Demo-Teile.</p>
          <div className="mt-3 flex gap-2">
            {!demoCount ? <Button onClick={async () => toast(`${await loadDemo()} Demo-Teile geladen`)}>Demo laden</Button> : <Button variant="danger" onClick={async () => toast(`${await removeDemo()} Demo-Teile entfernt`)}>Demo entfernen ({demoCount})</Button>}
          </div>
        </Card>
      </Section>
      <Section title="Alles löschen">
        <Card>
          <p className="t-small text-muted">Löscht alle Teile, Fotos, Looks und Einstellungen auf diesem Gerät. Vorher sichern.</p>
          <Button className="mt-3" variant="danger" icon={<Trash2 size={15} />} onClick={async () => { if (confirm('Wirklich ALLES löschen?') && confirm('Letzte Bestätigung: unwiderruflich löschen?')) { await db.delete(); location.reload(); } }}>Alle Daten löschen</Button>
        </Card>
      </Section>
      <Section title="Über ATELIER">
        <Card className="t-small space-y-1 text-muted">
          <p>Version 0.5 · Phase 1 bis 3, Favoriten, Anprobe, Mitbewegen, echte Bilder · Privat, lokal, ohne Konto.</p>
          <p>Offene Bausteine: React, Dexie, Tailwind CSS, Lucide (ISC), barcode-detector/zxing-wasm (MIT), Tesseract.js (Apache-2.0), fflate (MIT), Schriften Jost und Cormorant Garamond (OFL).</p>
          <p>Daten: Open-Meteo (CC BY 4.0), Open Beauty Facts (ODbL). 3D: three.js (MIT), Bewegung: MediaPipe (Apache-2.0). Parfüm- und Pflegekatalog aus Allgemeinwissen, bitte prüfen.</p>
        </Card>
      </Section>
    </>
  );
}

export async function applyProfileCode(code: string) {
  const parsed = parseProfileCode(code);
  if (!parsed) return false;
  await updateProfile(parsed.profile);
  if (parsed.home) {
    const existing = await db.places.toArray();
    for (const x of existing) if (x.isHome) await db.places.update(x.id, { isHome: false });
    await db.places.put({ id: uid(), name: parsed.home.name, lat: parsed.home.lat, lon: parsed.home.lon, country: parsed.home.country, isHome: true });
  }
  return true;
}

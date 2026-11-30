import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, today } from './db';
import { useLearned, useProfile, usePrefs, useSetting } from './settings';
import { getForecast, ctxFromDay, WEATHER_PRESETS, type WeatherCtx } from './weather';
import type { Item, Place, WeatherNow } from './types';
import { recentFromWear, type EngineCtx } from '../engine/outfit';

export function useItems(): Item[] {
  return useLiveQuery(() => db.items.toArray(), []) ?? [];
}
export function useItemsLoaded(): Item[] | undefined {
  return useLiveQuery(() => db.items.toArray(), []);
}

export function useHome(): Place | null | undefined {
  return useLiveQuery(async () => (await db.places.filter((p) => !!p.isHome).first()) ?? null, []);
}

export function useWeather(place: Place | null | undefined) {
  const [w, setW] = useState<WeatherNow | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'offline'>('idle');
  const manual = useSetting<{ temp: number; rain: boolean; humidity: number } | null>('manualWeather', null);
  useEffect(() => {
    if (!place) return;
    let alive = true;
    const run = async (force = false) => {
      setState('loading');
      const r = await getForecast(place, force);
      if (!alive) return;
      setW(r);
      setState(r ? (Date.now() - r.fetchedAt > 3 * 3600_000 ? 'offline' : 'ok') : 'offline');
    };
    run();
    const t = setInterval(() => run(), 30 * 60_000);
    return () => { alive = false; clearInterval(t); };
  }, [place?.lat, place?.lon]);
  return { weather: w, state, manual };
}

/** Engine context for a date / occasion, including live or preset weather. */
export function useEngineBase() {
  const items = useItems();
  const profile = useProfile();
  const learned = useLearned();
  const prefs = usePrefs();
  const home = useHome();
  const { weather, state, manual } = useWeather(home);
  const wear = useLiveQuery(() => db.wear.where('date').aboveOrEqual(new Date(Date.now() - 15 * 86400000).toISOString().slice(0, 10)).toArray(), []) ?? [];
  const recent = useMemo(() => recentFromWear(wear, today()), [wear]);
  const combos = useLiveQuery(() => db.outfits.filter((o) => o.kind === 'combo').toArray(), []) ?? [];
  const favoriteCombos = useMemo(() => combos.map((c) => ({ name: c.name, ids: Object.values(c.slots).filter(Boolean) as string[] })), [combos]);
  const ctxFor = (occasion: string, date = today(), preset?: string): EngineCtx['weather'] => {
    if (preset && preset !== 'live' && WEATHER_PRESETS[preset]) return WEATHER_PRESETS[preset];
    if (manual && date === today()) return { feels: manual.temp, max: manual.temp + 3, min: manual.temp - 4, rain: manual.rain, precipProb: manual.rain ? 80 : 10, wind: 10, humidity: manual.humidity, uv: 3, source: 'manual' };
    const evening = ['date', 'restaurant', 'evening', 'gala'].includes(occasion);
    const day = weather?.days.find((d) => d.date === date);
    const c = ctxFromDay(day, evening, date === today() ? 'live' : 'forecast');
    if (c && date === today() && weather?.humidity !== undefined) c.humidity = weather.humidity;
    return c;
  };
  return { items, profile, learned, prefs, home, weather, weatherState: state, recent, ctxFor, manual, favoriteCombos };
}

export type WeatherCtxT = WeatherCtx;

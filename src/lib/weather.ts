// Open-Meteo: free for non-commercial use, no API key, CORS open (verified 30.11.2026).
import type { DayWeather, Place, WeatherNow } from './types';
import { addDays, daysBetween, getSetting, setSetting, today, uid } from './db';

const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const ARCHIVE = 'https://archive-api.open-meteo.com/v1/archive';
const DAILY = 'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max,relative_humidity_2m_mean';
const ARCHIVE_DAILY = 'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum,wind_speed_10m_max,relative_humidity_2m_mean';

export async function geocode(name: string, lang = 'de'): Promise<Place[]> {
  const r = await fetch(`${GEO}?name=${encodeURIComponent(name.trim())}&count=8&language=${lang}&format=json`);
  if (!r.ok) throw new Error('Ortssuche nicht erreichbar');
  const j = await r.json();
  return (j.results || []).map((x: any) => ({
    id: uid(), name: x.name, country: x.country, admin: x.admin1, lat: x.latitude, lon: x.longitude, timezone: x.timezone,
  }));
}

function mapDaily(d: any): DayWeather[] {
  const n = d?.time?.length ?? 0;
  const out: DayWeather[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      date: d.time[i],
      tMax: d.temperature_2m_max?.[i] ?? NaN,
      tMin: d.temperature_2m_min?.[i] ?? NaN,
      feelsMax: d.apparent_temperature_max?.[i] ?? d.temperature_2m_max?.[i],
      feelsMin: d.apparent_temperature_min?.[i] ?? d.temperature_2m_min?.[i],
      precip: d.precipitation_sum?.[i] ?? 0,
      precipProb: d.precipitation_probability_max?.[i] ?? undefined,
      wind: d.wind_speed_10m_max?.[i] ?? 0,
      uv: d.uv_index_max?.[i] ?? undefined,
      humidity: d.relative_humidity_2m_mean?.[i] ?? undefined,
      code: d.weather_code?.[i] ?? undefined,
    });
  }
  return out.filter((x) => Number.isFinite(x.tMax));
}

const TTL = 30 * 60 * 1000;

/** Forecast for a place, cached in IndexedDB. Falls back to cache when offline or rate-limited. */
export async function getForecast(place: Place, force = false): Promise<WeatherNow | null> {
  const key = `wx:${place.lat.toFixed(2)},${place.lon.toFixed(2)}`;
  const cached = await getSetting<WeatherNow | null>(key, null);
  if (!force && cached && Date.now() - cached.fetchedAt < TTL) return cached;
  try {
    const url = `${FORECAST}?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=${DAILY}&timezone=auto&forecast_days=16`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    const w: WeatherNow = {
      place: place.name,
      temp: j.current?.temperature_2m,
      feels: j.current?.apparent_temperature,
      humidity: j.current?.relative_humidity_2m,
      wind: j.current?.wind_speed_10m,
      code: j.current?.weather_code,
      fetchedAt: Date.now(),
      days: mapDaily(j.daily),
    };
    await setSetting(key, w);
    return w;
  } catch {
    return cached; // may be null
  }
}

/** Typical weather for dates beyond the forecast: same dates in the last `years` years (archive). */
export async function getHistoricClimate(place: Place, start: string, end: string, years = 3): Promise<DayWeather[]> {
  const len = Math.min(daysBetween(start, end), 60);
  const all: DayWeather[][] = [];
  const safeStart = start.replace(/-02-29$/, '-02-28');
  const lastFull = addDays(today(), -6); // archive lags a few days
  for (let y = 1; y <= years + 1 && all.length < years; y++) {
    const s = `${Number(safeStart.slice(0, 4)) - y}${safeStart.slice(4)}`;
    if (addDays(s, len) > lastFull) continue;
    const e = addDays(s, len);
    try {
      const r = await fetch(`${ARCHIVE}?latitude=${place.lat}&longitude=${place.lon}&start_date=${s}&end_date=${e}&daily=${ARCHIVE_DAILY}&timezone=auto`);
      if (r.ok) all.push(mapDaily((await r.json()).daily));
    } catch { /* ignore one year */ }
  }
  if (!all.length) return [];
  const out: DayWeather[] = [];
  for (let i = 0; i <= len; i++) {
    const rows = all.map((a) => a[i]).filter(Boolean);
    if (!rows.length) continue;
    const avg = (f: (d: DayWeather) => number | undefined) => {
      const v = rows.map(f).filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined;
    };
    const rainyShare = rows.filter((d) => d.precip >= 1).length / rows.length;
    out.push({
      date: addDays(start, i),
      tMax: avg((d) => d.tMax)!, tMin: avg((d) => d.tMin)!,
      feelsMax: avg((d) => d.feelsMax)!, feelsMin: avg((d) => d.feelsMin)!,
      precip: avg((d) => d.precip) ?? 0, precipProb: Math.round(rainyShare * 100),
      wind: avg((d) => d.wind) ?? 0, humidity: avg((d) => d.humidity),
      uv: Math.abs(place.lat) < 25 ? 10 : undefined,
      code: rainyShare > 0.5 ? 61 : 2,
    });
  }
  return out;
}

/** Weather for any date range: forecast where possible, history otherwise. */
export async function weatherForRange(place: Place, start: string, end: string): Promise<{ days: DayWeather[]; source: 'forecast' | 'history' | 'none' }> {
  const ahead = daysBetween(today(), start);
  if (ahead <= 14) {
    const f = await getForecast(place);
    const days = f?.days.filter((d) => d.date >= start && d.date <= end) ?? [];
    if (days.length && daysBetween(start, end) < 16 - Math.max(0, ahead)) return { days, source: 'forecast' };
    if (days.length) {
      const rest = await getHistoricClimate(place, addDays(days[days.length - 1].date, 1), end);
      return { days: [...days, ...rest], source: 'forecast' };
    }
  }
  const h = await getHistoricClimate(place, start, end);
  return { days: h, source: h.length ? 'history' : 'none' };
}

// WMO weather codes
export function describe(code?: number): { de: string; en: string; icon: 'sun' | 'partly' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm' } {
  const c = code ?? 2;
  if (c === 0) return { de: 'Klar', en: 'Clear', icon: 'sun' };
  if (c <= 2) return { de: 'Leicht bewölkt', en: 'Partly cloudy', icon: 'partly' };
  if (c === 3) return { de: 'Bedeckt', en: 'Overcast', icon: 'cloud' };
  if (c === 45 || c === 48) return { de: 'Nebel', en: 'Fog', icon: 'fog' };
  if (c >= 51 && c <= 57) return { de: 'Niesel', en: 'Drizzle', icon: 'drizzle' };
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return { de: 'Regen', en: 'Rain', icon: 'rain' };
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { de: 'Schnee', en: 'Snow', icon: 'snow' };
  if (c >= 95) return { de: 'Gewitter', en: 'Thunderstorm', icon: 'storm' };
  return { de: 'Wechselhaft', en: 'Changeable', icon: 'partly' };
}

/** Context the style engine needs. */
export interface WeatherCtx {
  feels: number; // effective temperature for the outfit
  max: number;
  min: number;
  rain: boolean;
  precipProb: number;
  wind: number;
  humidity: number;
  uv: number;
  code?: number;
  source: 'live' | 'forecast' | 'history' | 'manual' | 'preset' | 'none';
  label?: string;
}

export function ctxFromDay(d: DayWeather | undefined, evening = false, source: WeatherCtx['source'] = 'forecast'): WeatherCtx | null {
  if (!d) return null;
  const feels = evening ? 0.35 * d.feelsMax + 0.65 * d.feelsMin : 0.65 * d.feelsMax + 0.35 * d.feelsMin;
  return {
    feels: Math.round(feels * 10) / 10, max: d.feelsMax, min: d.feelsMin,
    rain: (d.precipProb ?? 0) >= 55 || d.precip >= 2.5, precipProb: d.precipProb ?? (d.precip > 1 ? 60 : 10),
    wind: d.wind, humidity: d.humidity ?? 60, uv: d.uv ?? 3, code: d.code, source,
  };
}

/** Presets from the masterprompt modes (Winter, Herbst, Frühling, Regenwetter, Brasilien, Sommerurlaub). */
export const WEATHER_PRESETS: Record<string, WeatherCtx> = {
  winter: { feels: 0, max: 3, min: -4, rain: false, precipProb: 20, wind: 12, humidity: 75, uv: 1, source: 'preset', label: 'Winter' },
  autumn: { feels: 11, max: 14, min: 7, rain: false, precipProb: 35, wind: 15, humidity: 75, uv: 2, source: 'preset', label: 'Herbst' },
  spring: { feels: 15, max: 18, min: 9, rain: false, precipProb: 30, wind: 12, humidity: 65, uv: 4, source: 'preset', label: 'Frühling' },
  rain: { feels: 10, max: 12, min: 7, rain: true, precipProb: 85, wind: 22, humidity: 90, uv: 1, source: 'preset', label: 'Regenwetter' },
  brazil: { feels: 31, max: 33, min: 26, rain: false, precipProb: 30, wind: 20, humidity: 78, uv: 11, source: 'preset', label: 'Brasilien' },
  summer: { feels: 27, max: 30, min: 19, rain: false, precipProb: 15, wind: 10, humidity: 55, uv: 8, source: 'preset', label: 'Sommerurlaub' },
};

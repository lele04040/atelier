// Core data types for ATELIER. See DATA_MODEL.md.

export type Group =
  | 'tops' | 'shirts' | 'knit' | 'bottoms' | 'outer' | 'shoes'
  | 'jewelry' | 'watch' | 'acc'
  | 'fragrance' | 'deo' | 'face' | 'hair' | 'styling' | 'body';

export type Slot =
  | 'base' | 'mid' | 'jacket' | 'coat' | 'bottom' | 'shoes'
  | 'belt' | 'scarf' | 'head' | 'eyes' | 'bag' | 'socks' | 'gloves'
  | 'neck' | 'wrist' | 'ring'
  | 'fragrance' | 'deo' | 'styling' | 'care' | 'none';

export type Status =
  | 'available' | 'wearing' | 'laundry' | 'cleaning' | 'lent' | 'travel' | 'repair'
  | 'empty' | 'low' | 'archived' | 'sold' | 'wishlist';

export type Fit = 'muscle' | 'slim' | 'regular' | 'straight' | 'relaxed' | 'oversized' | 'wide' | '';

export type Source = 'manual' | 'photo' | 'barcode' | 'qr' | 'ocr' | 'catalog' | 'link' | 'ai' | 'demo';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type Currency = 'CHF' | 'EUR' | 'USD' | 'BRL';

export type Character =
  | 'frisch' | 'aquatisch' | 'zitrisch' | 'holzig' | 'würzig' | 'aromatisch' | 'süss' | 'gourmand'
  | 'pudrig' | 'ledrig' | 'rauchig' | 'amber' | 'moschus' | 'grün' | 'blumig' | 'clean' | 'seifig'
  | 'cremig' | 'tropisch' | 'elegant' | 'dunkel' | 'warm' | 'oud' | 'fruchtig';

export type Concentration = 'EdC' | 'EdT' | 'EdP' | 'Parfum' | 'Extrait' | 'Elixir' | '';

export interface FragranceDetails {
  concentration?: Concentration;
  family?: string;
  top?: string[];
  heart?: string[];
  base?: string[];
  characters?: Character[];
  sizeMl?: number;
  remainingPct?: number;
  longevity?: number; // 1..5 personally observed
  projection?: number; // 1..5 personally observed
  effects?: string[];
  notesSource?: 'catalog' | 'manual' | 'barcode' | 'unknown';
}

export interface DeoDetails {
  deoType?: 'spray' | 'roll-on' | 'stick' | 'cream' | 'body-spray';
  antiperspirant?: boolean;
  scent?: 'neutral' | 'light' | 'strong';
  characters?: Character[];
  line?: string; // fragrance line, e.g. "Bleu de Chanel"
  volumeMl?: number;
  remainingPct?: number;
  effectiveness?: number;
  skinOk?: 'yes' | 'no' | 'unknown';
}

export interface CareDetails {
  actives?: string[];
  when?: 'AM' | 'PM' | 'both';
  frequency?: string; // e.g. "täglich", "2x pro Woche"
  step?: number; // ordering hint
  volumeMl?: number;
  remainingPct?: number;
  usage?: string;
  skinOk?: 'yes' | 'no' | 'unknown';
}

export interface JewelryDetails {
  material?: string;
  metal?: 'silver' | 'gold' | 'rose' | 'steel' | 'black' | 'mixed' | '';
  widthMm?: number;
  lengthCm?: number;
  weightG?: number;
  clasp?: string;
  stone?: string;
  water?: 'yes' | 'no' | 'unknown';
  shower?: 'yes' | 'no' | 'unknown';
  saltwater?: 'yes' | 'no' | 'unknown';
  meaning?: string;
  occasions?: string[];
}

export interface WatchDetails {
  caseShape?: 'round' | 'rectangular' | 'square' | 'tonneau' | 'other';
  caseMm?: number;
  dial?: string;
  strapMaterial?: 'steel' | 'leather' | 'rubber' | 'nato' | 'titanium' | 'gold' | 'other';
  strapColor?: string;
  metal?: 'silver' | 'gold' | 'rose' | 'steel' | 'black' | 'titanium' | '';
  waterResistanceM?: number;
  smart?: boolean;
}

export interface Item {
  id: string;
  group: Group;
  sub: string;
  name: string;
  brand?: string;
  colors: string[]; // named palette ids, primary first
  pattern?: string;
  material?: string;
  fit?: Fit;
  size?: string;
  quantity?: number; // e.g. 5 identical basic tees
  formality?: number; // 1..5 override
  warmth?: number; // override
  seasons?: Season[];
  tags?: string[];
  hasLogo?: boolean;
  status: Status;
  favorite?: boolean;
  rating?: number; // 1..5
  wearCount: number;
  lastWorn?: string; // YYYY-MM-DD
  purchaseDate?: string;
  price?: number;
  currency?: Currency;
  currentValue?: number;
  retailer?: string;
  url?: string;
  barcode?: string;
  articleNo?: string;
  care?: string;
  location?: string;
  notes?: string;
  imageId?: string; // original
  imageSource?: "photo" | "paste" | "link" | "shop" | "obf" | "web";
  imageCredit?: string; // where a web image came from (host or product)
  cutoutId?: string; // transparent PNG
  thumbId?: string;
  hash?: string; // perceptual hash for duplicate detection
  fragrance?: FragranceDetails;
  deo?: DeoDetails;
  careInfo?: CareDetails;
  jewelry?: JewelryDetails;
  watch?: WatchDetails;
  priority?: number; // wishlist 1..3
  source?: Source;
  unconfirmed?: string[]; // field names that were auto-suggested and not yet confirmed
  demo?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface StoredImage {
  id: string;
  blob: Blob;
  kind: 'original' | 'cutout' | 'thumb' | 'look' | 'selfie';
  w?: number;
  h?: number;
  createdAt: number;
}

export interface LayoutPos {
  x: number; // percent of canvas width (centre)
  y: number;
  w: number; // percent width
  r?: number; // rotation deg
  z?: number;
}

export interface Outfit {
  id: string;
  name: string;
  slots: Partial<Record<Slot, string>>;
  occasion?: string;
  style?: string;
  score?: number;
  layout?: string;
  positions?: Record<string, LayoutPos>;
  notes?: string;
  favorite?: boolean;
  source?: 'generated' | 'manual' | 'lookcheck' | 'travel';
  kind?: 'look' | 'combo'; // combo = favourite combination of a few pieces
  photoId?: string;
  demo?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface WearEntry {
  id: string;
  date: string; // YYYY-MM-DD
  itemIds: string[];
  outfitId?: string;
  occasion?: string;
  score?: number;
  rating?: number;
  notes?: string;
  weather?: { t?: number; code?: number; place?: string };
  photoId?: string;
  demo?: boolean;
  createdAt: number;
}

export interface Plan {
  id: string;
  date: string;
  occasion?: string;
  slots: Partial<Record<Slot, string>>;
  note?: string;
  createdAt: number;
}

export type FeedbackTag =
  | 'like' | 'dislike' | 'would_wear' | 'worn' | 'too_loud' | 'too_boring' | 'too_formal' | 'too_sporty'
  | 'too_warm' | 'too_cold' | 'uncomfortable' | 'bad_fit' | 'bad_colors' | 'bad_fragrance'
  | 'bad_jewelry' | 'scent_strong' | 'scent_weak';

export interface Feedback {
  id: string;
  date: string;
  itemIds: string[];
  occasion?: string;
  tags: FeedbackTag[];
  createdAt: number;
}

export interface Place {
  id: string;
  name: string;
  country?: string;
  admin?: string;
  lat: number;
  lon: number;
  timezone?: string;
  isHome?: boolean;
}

export interface Trip {
  id: string;
  name: string;
  place: Place;
  start: string;
  end: string;
  activities: string[];
  dresscode?: string;
  luggage: 'carry_on' | 'checked';
  laundry: boolean;
  packed: Record<string, boolean>;
  plan?: TripPlanStored;
  createdAt: number;
}

export interface TripPlanStored {
  itemIds: string[];
  days: { date: string; occasion: string; slots: Partial<Record<Slot, string>> }[];
  extras: string[];
  climate?: DayWeather[];
  climateSource?: 'forecast' | 'history' | 'manual';
}

export interface Routine {
  id: string;
  kind: string;
  steps: { itemId: string; note?: string }[];
  custom?: boolean;
  createdAt: number;
}

export interface DayWeather {
  date: string;
  tMax: number;
  tMin: number;
  feelsMax: number;
  feelsMin: number;
  precip: number; // mm
  precipProb?: number; // %
  wind: number; // km/h
  uv?: number;
  humidity?: number;
  code?: number;
}

export interface WeatherNow {
  place: string;
  temp: number;
  feels: number;
  humidity?: number;
  wind?: number;
  code?: number;
  fetchedAt: number;
  days: DayWeather[];
  manual?: boolean;
}

export interface Profile {
  name?: string;
  gender?: 'male' | 'female' | 'diverse';
  heightCm?: number;
  build?: string;
  wristCm?: string;
  handedness?: 'right' | 'left';
  styles: string[];
  colors: string[];
  avoidColors: string[];
  rules: {
    alwaysNecklace: boolean;
    necklaceId?: string;
    oneOnLeftWrist: boolean;
    rightWristFree: boolean;
    silver: boolean;
    noLogos: boolean;
    maxAccessories: number;
  };
  hair: { part: 'middle' | 'side' | 'none'; natural: boolean; simple: boolean };
  goals?: string[];
  experiment: number; // 0..100
}

export interface Learned {
  warmthOffset: number; // °C shift, + means "I run cold"
  sprayOffset: number;
  formality: Record<string, number>; // occasion -> offset
  items: Record<string, number>; // item id -> affinity
  colorPairs: Record<string, number>;
  subs: Record<string, number>;
}

// Occasions (Anlass), style modes (Stil) and weather presets from the masterprompt's 33 modes.

export type WristPref = 'watch' | 'bracelet' | 'either' | 'none';

export interface Occasion {
  id: string;
  de: string;
  en: string;
  formality: number; // target 1..5
  tolerance: number; // allowed deviation per item
  evening?: boolean;
  outdoor?: boolean;
  scentMax: number; // max fragrance intensity 0..5
  scentWish: string[]; // preferred characters
  wrist: WristPref;
  necklaceVisible: 'yes' | 'no' | 'auto';
  bag?: boolean;
  belt?: boolean;
  highLowOk?: boolean; // sneakers with tailoring welcome
  effect: string; // what the look should convey
}

export const OCCASIONS: Occasion[] = [
  { id: 'daily', de: 'Alltag', en: 'Everyday', formality: 2.8, tolerance: 1.8, scentMax: 3, scentWish: ['frisch', 'holzig', 'aromatisch', 'clean'], wrist: 'either', necklaceVisible: 'auto', highLowOk: true, effect: 'gepflegt und mühelos' },
  { id: 'office', de: 'Büro', en: 'Office', formality: 3.5, tolerance: 1.4, scentMax: 2.5, scentWish: ['clean', 'frisch', 'holzig', 'pudrig', 'aromatisch'], wrist: 'watch', necklaceVisible: 'auto', bag: true, belt: true, highLowOk: true, effect: 'kompetent und unaufgeregt' },
  { id: 'banking', de: 'Banking', en: 'Banking', formality: 4.5, tolerance: 1, scentMax: 2, scentWish: ['clean', 'holzig', 'pudrig'], wrist: 'watch', necklaceVisible: 'no', bag: true, belt: true, effect: 'seriös und vertrauenswürdig' },
  { id: 'business_casual', de: 'Business Casual', en: 'Business casual', formality: 3.6, tolerance: 1.3, scentMax: 2.5, scentWish: ['clean', 'holzig', 'aromatisch'], wrist: 'watch', necklaceVisible: 'auto', belt: true, highLowOk: true, effect: 'souverän ohne Krawatte' },
  { id: 'business_formal', de: 'Business Formal', en: 'Business formal', formality: 4.8, tolerance: 0.8, scentMax: 2, scentWish: ['holzig', 'pudrig', 'clean'], wrist: 'watch', necklaceVisible: 'no', belt: true, effect: 'formell und präzise' },
  { id: 'date', de: 'Date Night', en: 'Date night', formality: 3.4, tolerance: 1.5, evening: true, scentMax: 3.5, scentWish: ['holzig', 'amber', 'würzig', 'süss', 'warm', 'aromatisch'], wrist: 'either', necklaceVisible: 'yes', highLowOk: true, effect: 'selbstbewusst, warm und gepflegt' },
  { id: 'restaurant', de: 'Restaurant', en: 'Restaurant', formality: 3.6, tolerance: 1.3, evening: true, scentMax: 2.5, scentWish: ['holzig', 'aromatisch', 'clean'], wrist: 'either', necklaceVisible: 'auto', highLowOk: true, effect: 'elegant, aber entspannt' },
  { id: 'cafe', de: 'Café', en: 'Café', formality: 2.6, tolerance: 1.6, scentMax: 3, scentWish: ['frisch', 'zitrisch', 'clean', 'grün'], wrist: 'bracelet', necklaceVisible: 'yes', highLowOk: true, effect: 'lässig und aufgeräumt' },
  { id: 'evening', de: 'Abendveranstaltung', en: 'Evening event', formality: 4.1, tolerance: 1.1, evening: true, scentMax: 3.5, scentWish: ['holzig', 'amber', 'ledrig', 'würzig'], wrist: 'watch', necklaceVisible: 'auto', belt: true, effect: 'präsent und stilsicher' },
  { id: 'wedding', de: 'Hochzeit', en: 'Wedding', formality: 4.6, tolerance: 0.9, scentMax: 3, scentWish: ['holzig', 'blumig', 'pudrig', 'aromatisch'], wrist: 'watch', necklaceVisible: 'no', belt: true, effect: 'festlich, ohne den Brautleuten die Show zu stehlen' },
  { id: 'gala', de: 'Gala', en: 'Gala', formality: 5, tolerance: 0.7, evening: true, scentMax: 3.5, scentWish: ['holzig', 'amber', 'oud', 'pudrig'], wrist: 'watch', necklaceVisible: 'no', belt: true, effect: 'maximal elegant' },
  { id: 'leisure', de: 'Freizeit', en: 'Leisure', formality: 2.2, tolerance: 1.8, outdoor: true, scentMax: 3, scentWish: ['frisch', 'zitrisch', 'aromatisch', 'grün'], wrist: 'bracelet', necklaceVisible: 'yes', highLowOk: true, effect: 'entspannt und sportlich' },
  { id: 'weekend', de: 'Wochenende', en: 'Weekend', formality: 2.4, tolerance: 1.8, scentMax: 3, scentWish: ['frisch', 'holzig', 'aromatisch'], wrist: 'bracelet', necklaceVisible: 'yes', highLowOk: true, effect: 'lässig mit Anspruch' },
  { id: 'gym', de: 'Gym', en: 'Gym', formality: 1, tolerance: 1.2, scentMax: 0.5, scentWish: ['clean', 'frisch'], wrist: 'none', necklaceVisible: 'auto', effect: 'funktional' },
  { id: 'airport', de: 'Flughafen', en: 'Airport', formality: 2.6, tolerance: 1.6, scentMax: 2, scentWish: ['clean', 'frisch', 'holzig'], wrist: 'either', necklaceVisible: 'auto', bag: true, highLowOk: true, effect: 'bequem und trotzdem hochwertig' },
  { id: 'travel', de: 'Reise', en: 'Travel', formality: 2.5, tolerance: 1.7, scentMax: 2.5, scentWish: ['frisch', 'clean'], wrist: 'either', necklaceVisible: 'auto', bag: true, highLowOk: true, effect: 'unkompliziert und gepflegt' },
  { id: 'beach', de: 'Strand', en: 'Beach', formality: 1.3, tolerance: 1.3, outdoor: true, scentMax: 1.5, scentWish: ['zitrisch', 'aquatisch', 'frisch', 'tropisch'], wrist: 'none', necklaceVisible: 'auto', effect: 'sonnig und leicht' },
  { id: 'surprise', de: 'Überraschung', en: 'Surprise me', formality: 3, tolerance: 2.2, scentMax: 3, scentWish: [], wrist: 'either', necklaceVisible: 'auto', highLowOk: true, effect: 'neu und trotzdem du' },
];
export const OCC: Record<string, Occasion> = Object.fromEntries(OCCASIONS.map((o) => [o.id, o]));

export interface StyleMode {
  id: string;
  de: string;
  tags: string[]; // matches SubDef.tags
  palette?: 'all_black' | 'black_white' | 'monochrome';
  colors?: string[];
  formalityShift?: number;
  title: string[]; // look name ideas
}

export const STYLES: StyleMode[] = [
  { id: 'modern_old_money', de: 'Modern Old Money', tags: ['old_money', 'quiet_luxury', 'smart_casual'], colors: ['navy', 'beige', 'cream', 'white', 'camel', 'brown', 'grey', 'black'], title: ['The Modern Gentleman', 'Heritage, Reworked', 'Riviera Evening'] },
  { id: 'classic_old_money', de: 'Classic Old Money', tags: ['old_money', 'classic'], colors: ['navy', 'beige', 'cream', 'camel', 'brown', 'white', 'lightblue'], formalityShift: 0.4, title: ['Country Club', 'Old Money Classic', 'Estate Weekend'] },
  { id: 'quiet_luxury', de: 'Quiet Luxury', tags: ['quiet_luxury', 'minimal', 'old_money'], colors: ['cream', 'offwhite', 'beige', 'camel', 'grey', 'navy', 'black', 'brown'], title: ['Quiet Confidence', 'Understated', 'Soft Power'] },
  { id: 'smart_casual', de: 'Smart Casual', tags: ['smart_casual', 'minimal'], title: ['Easy Elegance', 'Off-Duty Sharp', 'Smart, Not Stiff'] },
  { id: 'minimal_street', de: 'Minimalist Streetwear', tags: ['streetwear', 'minimal'], colors: ['black', 'white', 'grey', 'anthracite', 'offwhite', 'olive'], formalityShift: -0.6, title: ['Clean Street', 'City Uniform', 'Monochrome Street'] },
  { id: 'european', de: 'European Elegance', tags: ['old_money', 'quiet_luxury', 'classic'], title: ['European Elegance', 'Milanese Morning', 'Parisian Ease'] },
  { id: 'contemporary', de: 'Contemporary Menswear', tags: ['minimal', 'smart_casual', 'quiet_luxury'], title: ['Contemporary Edit', 'Modern Lines', 'New Tailoring'] },
  { id: 'business_casual', de: 'Business Casual', tags: ['business', 'smart_casual', 'old_money'], formalityShift: 0.3, title: ['The Boardroom, Relaxed', 'Desk to Dinner', 'Business, Softened'] },
  { id: 'modern_classic', de: 'Modern Classic', tags: ['classic', 'smart_casual', 'old_money'], title: ['Modern Classic', 'Timeless Today', 'The Essentials'] },
  { id: 'monochrome', de: 'Monochrome', tags: ['minimal', 'quiet_luxury'], palette: 'monochrome', title: ['Monochrome Study', 'One Tone', 'Tonal Edit'] },
  { id: 'all_black', de: 'All Black', tags: ['minimal', 'streetwear', 'quiet_luxury'], palette: 'all_black', title: ['Midnight Edit', 'All Black Everything', 'After Dark'] },
  { id: 'black_white', de: 'Black and White', tags: ['minimal', 'smart_casual'], palette: 'black_white', title: ['Contrast Study', 'Black on White', 'Graphic Clean'] },
  { id: 'clean', de: 'Clean Aesthetic', tags: ['minimal', 'quiet_luxury', 'smart_casual'], colors: ['white', 'offwhite', 'cream', 'beige', 'grey', 'lightgrey', 'black'], title: ['Clean Aesthetic', 'Fresh Linen', 'Pure Lines'] },
];
export const STYLE: Record<string, StyleMode> = Object.fromEntries(STYLES.map((s) => [s.id, s]));

export const PRESETS = [
  { id: 'live', de: 'Wetter live' },
  { id: 'rain', de: 'Regenwetter' },
  { id: 'winter', de: 'Winter' },
  { id: 'autumn', de: 'Herbst' },
  { id: 'spring', de: 'Frühling' },
  { id: 'summer', de: 'Sommerurlaub' },
  { id: 'brazil', de: 'Brasilien' },
];

export const VARIANTS = [
  { id: 'safe', de: 'Sicher', hint: 'bewährt, wenig Risiko' },
  { id: 'elegant', de: 'Elegant', hint: 'eine Stufe feiner' },
  { id: 'modern', de: 'Modern', hint: 'High-Low, aktuelle Proportionen' },
  { id: 'bold', de: 'Mutig', hint: 'Neues probieren, selten Getragenes' },
  { id: 'minimal', de: 'Minimal', hint: 'wenig Farben, wenig Accessoires' },
] as const;
export type Variant = (typeof VARIANTS)[number]['id'] | 'default';

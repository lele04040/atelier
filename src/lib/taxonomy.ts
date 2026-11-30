import type { Group, Season, Slot, Status } from './types';

// Garment silhouette keys (see ui/garments.tsx)
export type Shape =
  | 'tee' | 'tank' | 'polo' | 'longsleeve' | 'shirt' | 'knit' | 'turtleneck' | 'hoodie' | 'cardigan' | 'vest'
  | 'trousers' | 'jeans' | 'shorts' | 'coat' | 'jacket' | 'blazer' | 'puffer'
  | 'sneaker' | 'boot' | 'loafer' | 'sandal'
  | 'necklace' | 'bracelet' | 'ring' | 'watch'
  | 'belt' | 'scarf' | 'sunglasses' | 'bag' | 'cap' | 'beanie' | 'tie' | 'socks' | 'gloves' | 'wallet'
  | 'bottle' | 'deo' | 'tube' | 'jar' | 'dropper' | 'spray';

export interface SubDef {
  id: string;
  group: Group;
  de: string;
  en: string;
  slot: Slot;
  formality: number; // 1 casual .. 5 formal
  warmth: number; // layer warmth points
  shape: Shape;
  tags?: string[]; // style tags inferred from the type
  hot?: boolean; // made for heat
  cold?: boolean; // made for cold
}

export const GROUPS: { id: Group; de: string; en: string; kind: 'wear' | 'jewel' | 'scent' | 'care' }[] = [
  { id: 'tops', de: 'Oberteile', en: 'Tops', kind: 'wear' },
  { id: 'shirts', de: 'Hemden', en: 'Shirts', kind: 'wear' },
  { id: 'knit', de: 'Strick & Sweat', en: 'Knitwear', kind: 'wear' },
  { id: 'bottoms', de: 'Hosen', en: 'Trousers', kind: 'wear' },
  { id: 'outer', de: 'Jacken & Mäntel', en: 'Outerwear', kind: 'wear' },
  { id: 'shoes', de: 'Schuhe', en: 'Shoes', kind: 'wear' },
  { id: 'jewelry', de: 'Schmuck', en: 'Jewellery', kind: 'jewel' },
  { id: 'watch', de: 'Uhren', en: 'Watches', kind: 'jewel' },
  { id: 'acc', de: 'Accessoires', en: 'Accessories', kind: 'wear' },
  { id: 'fragrance', de: 'Parfüm', en: 'Fragrance', kind: 'scent' },
  { id: 'deo', de: 'Deo', en: 'Deodorant', kind: 'scent' },
  { id: 'face', de: 'Gesicht', en: 'Face', kind: 'care' },
  { id: 'hair', de: 'Haarpflege', en: 'Hair care', kind: 'care' },
  { id: 'styling', de: 'Haarstyling', en: 'Styling', kind: 'care' },
  { id: 'body', de: 'Körper & Rasur', en: 'Body', kind: 'care' },
];

const S = (
  id: string, group: Group, de: string, en: string, slot: Slot, formality: number, warmth: number, shape: Shape,
  tags: string[] = [], extra: Partial<SubDef> = {},
): SubDef => ({ id, group, de, en, slot, formality, warmth, shape, tags, ...extra });

const OM = 'old_money', QL = 'quiet_luxury', SC = 'smart_casual', ST = 'streetwear', MIN = 'minimal', BUS = 'business', CL = 'classic', SP = 'sport';

export const SUBS: SubDef[] = [
  // Oberteile
  S('tee', 'tops', 'Basic T-Shirt', 'Basic T-shirt', 'base', 2, 1, 'tee', [MIN, SC, ST]),
  S('tee_muscle', 'tops', 'Muscle-Fit-Shirt', 'Muscle-fit tee', 'base', 2.2, 1, 'tee', [MIN, SC]),
  S('tee_oversized', 'tops', 'Oversized T-Shirt', 'Oversized tee', 'base', 1.5, 1, 'tee', [ST]),
  S('tee_vneck', 'tops', 'V-Neck T-Shirt', 'V-neck tee', 'base', 2, 1, 'tee', [MIN]),
  S('henley', 'tops', 'Henley', 'Henley', 'base', 2.3, 1.1, 'tee', [SC]),
  S('polo', 'tops', 'Poloshirt', 'Polo shirt', 'base', 3, 1, 'polo', [OM, SC, CL]),
  S('polo_knit', 'tops', 'Strick-Polo', 'Knitted polo', 'base', 3.3, 1.2, 'polo', [OM, QL]),
  S('longsleeve', 'tops', 'Langarmshirt', 'Long-sleeve tee', 'base', 2, 1.3, 'longsleeve', [MIN]),
  S('thermal', 'tops', 'Thermo-Oberteil', 'Thermal top', 'base', 1.5, 1.6, 'longsleeve', [], { cold: true }),
  S('tank', 'tops', 'Tanktop', 'Tank top', 'base', 1, 0.5, 'tank', [SP], { hot: true }),
  S('sport_tee', 'tops', 'Funktionsshirt', 'Training top', 'base', 1, 0.8, 'tee', [SP]),
  // Hemden
  S('shirt_business', 'shirts', 'Businesshemd', 'Business shirt', 'base', 4.2, 1.2, 'shirt', [BUS, CL]),
  S('shirt_oxford', 'shirts', 'Oxford-Hemd', 'Oxford shirt', 'base', 3.3, 1.3, 'shirt', [OM, SC, CL]),
  S('shirt_linen', 'shirts', 'Leinenhemd', 'Linen shirt', 'base', 3, 0.8, 'shirt', [OM, QL, SC], { hot: true }),
  S('shirt_casual', 'shirts', 'Freizeithemd', 'Casual shirt', 'base', 2.6, 1.2, 'shirt', [SC]),
  S('shirt_short', 'shirts', 'Kurzarmhemd', 'Short-sleeve shirt', 'base', 2.4, 0.8, 'shirt', [SC], { hot: true }),
  S('shirt_dress', 'shirts', 'Elegantes Hemd', 'Dress shirt', 'base', 4.5, 1.2, 'shirt', [BUS, CL]),
  S('flannel', 'shirts', 'Flanellhemd', 'Flannel shirt', 'base', 2, 1.6, 'shirt', [], { cold: true }),
  S('overshirt', 'shirts', 'Overshirt', 'Overshirt', 'mid', 2.6, 1.8, 'shirt', [SC, MIN]),
  // Strick & Sweat
  S('crewneck', 'knit', 'Crewneck-Pullover', 'Crewneck', 'mid', 3.1, 2, 'knit', [OM, QL, SC, MIN]),
  S('turtleneck', 'knit', 'Rollkragenpullover', 'Turtleneck', 'mid', 3.6, 2.3, 'turtleneck', [OM, QL, MIN], { cold: true }),
  S('mockneck', 'knit', 'Mock-Neck-Pullover', 'Mock neck', 'mid', 3.5, 2.1, 'turtleneck', [QL, MIN, SC]),
  S('vneck_knit', 'knit', 'V-Neck-Pullover', 'V-neck knit', 'mid', 3.2, 1.8, 'knit', [OM, CL]),
  S('halfzip', 'knit', 'Half-Zip', 'Half-zip', 'mid', 2.9, 2, 'knit', [OM, SC]),
  S('quarterzip', 'knit', 'Quarter-Zip', 'Quarter-zip', 'mid', 3, 2, 'knit', [OM, SC]),
  S('fullzip', 'knit', 'Strickjacke mit Zip', 'Full-zip knit', 'mid', 2.6, 2, 'cardigan', [SC]),
  S('cardigan', 'knit', 'Cardigan', 'Cardigan', 'mid', 3, 1.8, 'cardigan', [OM, QL]),
  S('sweater_vest', 'knit', 'Pullunder', 'Sweater vest', 'mid', 3, 1.2, 'vest', [OM]),
  S('sweatshirt', 'knit', 'Sweatshirt', 'Sweatshirt', 'mid', 1.7, 2, 'knit', [ST, MIN]),
  S('hoodie', 'knit', 'Hoodie', 'Hoodie', 'mid', 1.2, 2.2, 'hoodie', [ST, SP]),
  S('zip_hoodie', 'knit', 'Zip-Hoodie', 'Zip hoodie', 'mid', 1.2, 2.1, 'hoodie', [ST, SP]),
  // Hosen
  S('suit_trousers', 'bottoms', 'Anzugshose', 'Suit trousers', 'bottom', 4.4, 1, 'trousers', [OM, QL, BUS, SC, MIN]),
  S('trousers', 'bottoms', 'Stoffhose', 'Tailored trousers', 'bottom', 3.9, 1.1, 'trousers', [OM, QL, SC]),
  S('chinos', 'bottoms', 'Chino', 'Chinos', 'bottom', 3, 1, 'trousers', [OM, SC, CL]),
  S('jeans', 'bottoms', 'Jeans', 'Jeans', 'bottom', 2.4, 1.2, 'jeans', [SC, ST]),
  S('linen_trousers', 'bottoms', 'Leinenhose', 'Linen trousers', 'bottom', 3, 0.7, 'trousers', [OM, QL], { hot: true }),
  S('cargo', 'bottoms', 'Cargohose', 'Cargo trousers', 'bottom', 1.5, 1.1, 'trousers', [ST]),
  S('joggers', 'bottoms', 'Jogginghose', 'Joggers', 'bottom', 1, 1.2, 'trousers', [SP, ST]),
  S('shorts', 'bottoms', 'Shorts', 'Shorts', 'bottom', 1.6, 0.3, 'shorts', [SC], { hot: true }),
  S('swim', 'bottoms', 'Badehose', 'Swim shorts', 'bottom', 1, 0.2, 'shorts', [], { hot: true }),
  // Jacken & Mäntel
  S('wool_coat', 'outer', 'Wollmantel', 'Wool coat', 'coat', 4.1, 4, 'coat', [OM, QL, MIN, CL], { cold: true }),
  S('chesterfield', 'outer', 'Chesterfield-Mantel', 'Chesterfield coat', 'coat', 4.5, 4, 'coat', [OM, CL], { cold: true }),
  S('trench', 'outer', 'Trenchcoat', 'Trench coat', 'coat', 3.9, 2.5, 'coat', [OM, CL]),
  S('winter_coat', 'outer', 'Wintermantel', 'Winter coat', 'coat', 3.2, 5, 'coat', [], { cold: true }),
  S('down_jacket', 'outer', 'Daunenjacke', 'Down jacket', 'coat', 2, 5.5, 'puffer', [ST], { cold: true }),
  S('leather_jacket', 'outer', 'Lederjacke', 'Leather jacket', 'jacket', 2.7, 2.5, 'jacket', [SC, ST, MIN]),
  S('suede_jacket', 'outer', 'Wildlederjacke', 'Suede jacket', 'jacket', 3.1, 2.3, 'jacket', [OM, QL, SC]),
  S('harrington', 'outer', 'Harrington-Jacke', 'Harrington', 'jacket', 2.7, 2, 'jacket', [OM, SC, CL]),
  S('bomber', 'outer', 'Bomberjacke', 'Bomber jacket', 'jacket', 2, 2.5, 'jacket', [ST]),
  S('jean_jacket', 'outer', 'Jeansjacke', 'Denim jacket', 'jacket', 1.8, 2, 'jacket', [ST]),
  S('transitional', 'outer', 'Übergangsjacke', 'Light jacket', 'jacket', 2.6, 2.4, 'jacket', [SC]),
  S('rain_jacket', 'outer', 'Regenjacke', 'Rain jacket', 'jacket', 1.6, 1.6, 'jacket', [SP]),
  S('blazer', 'outer', 'Blazer', 'Blazer', 'jacket', 4.1, 1.5, 'blazer', [OM, BUS, SC, CL]),
  S('sport_coat', 'outer', 'Sakko', 'Sport coat', 'jacket', 3.7, 1.8, 'blazer', [OM, SC, CL]),
  S('waistcoat', 'outer', 'Weste', 'Waistcoat', 'mid', 4, 0.8, 'vest', [OM, BUS]),
  // Schuhe
  S('sneaker_minimal', 'shoes', 'Minimal-Sneaker', 'Minimal sneakers', 'shoes', 2.7, 0, 'sneaker', [MIN, SC, ST, QL]),
  S('sneaker_leather', 'shoes', 'Leder-Sneaker', 'Leather sneakers', 'shoes', 2.6, 0, 'sneaker', [SC, ST, MIN]),
  S('sneaker_retro', 'shoes', 'Retro-Sneaker', 'Retro sneakers', 'shoes', 1.8, 0, 'sneaker', [ST]),
  S('sneaker_sport', 'shoes', 'Sport-/Laufschuh', 'Running shoes', 'shoes', 1, 0, 'sneaker', [SP]),
  S('loafer', 'shoes', 'Loafer', 'Loafers', 'shoes', 3.9, 0, 'loafer', [OM, QL, CL]),
  S('penny_loafer', 'shoes', 'Penny Loafer', 'Penny loafers', 'shoes', 3.7, 0, 'loafer', [OM, CL]),
  S('chelsea', 'shoes', 'Chelsea Boots', 'Chelsea boots', 'shoes', 3.6, 0.2, 'boot', [OM, MIN, SC]),
  S('desert_boot', 'shoes', 'Desert Boots', 'Desert boots', 'shoes', 2.6, 0.2, 'boot', [SC]),
  S('oxford_shoe', 'shoes', 'Oxford-Schuh', 'Oxford shoes', 'shoes', 5, 0, 'loafer', [BUS, CL]),
  S('derby', 'shoes', 'Derby-Schuh', 'Derby shoes', 'shoes', 4.4, 0, 'loafer', [BUS, CL]),
  S('boots', 'shoes', 'Stiefel', 'Boots', 'shoes', 2.4, 0.3, 'boot', [], { cold: true }),
  S('sandals', 'shoes', 'Sandalen', 'Sandals', 'shoes', 1.2, 0, 'sandal', [], { hot: true }),
  S('slippers', 'shoes', 'Hausschuhe', 'Slippers', 'none', 0, 0, 'sandal'),
  // Schmuck
  S('cross_necklace', 'jewelry', 'Kreuzkette', 'Cross necklace', 'neck', 3, 0, 'necklace'),
  S('necklace', 'jewelry', 'Halskette', 'Necklace', 'neck', 3, 0, 'necklace'),
  S('pendant', 'jewelry', 'Anhänger', 'Pendant', 'neck', 3, 0, 'necklace'),
  S('tennis_bracelet', 'jewelry', 'Tennisarmband', 'Tennis bracelet', 'wrist', 3.5, 0, 'bracelet'),
  S('chain_bracelet', 'jewelry', 'Panzerarmband', 'Chain bracelet', 'wrist', 2.5, 0, 'bracelet'),
  S('cord_bracelet', 'jewelry', 'Kordelarmband', 'Cord bracelet', 'wrist', 1.5, 0, 'bracelet'),
  S('bangle', 'jewelry', 'Armreif', 'Bangle', 'wrist', 3, 0, 'bracelet'),
  S('leather_bracelet', 'jewelry', 'Lederarmband', 'Leather bracelet', 'wrist', 2, 0, 'bracelet'),
  S('signet_ring', 'jewelry', 'Siegelring', 'Signet ring', 'ring', 3.5, 0, 'ring'),
  S('ring', 'jewelry', 'Ring', 'Ring', 'ring', 3, 0, 'ring'),
  S('jewelry_other', 'jewelry', 'Weiteres Schmuckstück', 'Other jewellery', 'none', 3, 0, 'ring'),
  // Uhren
  S('dress_watch', 'watch', 'Dresswatch', 'Dress watch', 'wrist', 4.5, 0, 'watch', [OM, BUS, CL]),
  S('steel_watch', 'watch', 'Edelstahluhr', 'Steel watch', 'wrist', 3.6, 0, 'watch', [OM, SC, BUS]),
  S('leather_watch', 'watch', 'Uhr mit Lederband', 'Leather-strap watch', 'wrist', 3.8, 0, 'watch', [OM, CL]),
  S('minimal_watch', 'watch', 'Minimalistische Uhr', 'Minimal watch', 'wrist', 3.2, 0, 'watch', [MIN]),
  S('sport_watch', 'watch', 'Sportuhr', 'Sports watch', 'wrist', 2.4, 0, 'watch', [SP]),
  S('vintage_watch', 'watch', 'Vintage-Uhr', 'Vintage watch', 'wrist', 3.6, 0, 'watch', [OM, CL]),
  S('smartwatch', 'watch', 'Smartwatch', 'Smartwatch', 'wrist', 1.8, 0, 'watch', [SP]),
  // Accessoires
  S('scarf', 'acc', 'Schal', 'Scarf', 'scarf', 3.2, 0.8, 'scarf', [OM, QL], { cold: true }),
  S('belt', 'acc', 'Gürtel', 'Belt', 'belt', 3.5, 0, 'belt'),
  S('sunglasses', 'acc', 'Sonnenbrille', 'Sunglasses', 'eyes', 2.8, 0, 'sunglasses'),
  S('glasses', 'acc', 'Brille', 'Glasses', 'none', 3, 0, 'sunglasses'),
  S('bag', 'acc', 'Tasche', 'Bag', 'bag', 3.3, 0, 'bag'),
  S('backpack', 'acc', 'Rucksack', 'Backpack', 'bag', 2, 0, 'bag'),
  S('wallet', 'acc', 'Geldbörse', 'Wallet', 'none', 3, 0, 'wallet'),
  S('gloves', 'acc', 'Handschuhe', 'Gloves', 'gloves', 3, 0.3, 'gloves', [], { cold: true }),
  S('beanie', 'acc', 'Mütze', 'Beanie', 'head', 2, 0.3, 'beanie', [ST], { cold: true }),
  S('cap', 'acc', 'Cap', 'Cap', 'head', 1.5, 0, 'cap', [ST, SP]),
  S('tie', 'acc', 'Krawatte', 'Tie', 'none', 5, 0, 'tie', [BUS]),
  S('pocket_square', 'acc', 'Einstecktuch', 'Pocket square', 'none', 4.5, 0, 'tie', [OM]),
  S('cufflinks', 'acc', 'Manschettenknöpfe', 'Cufflinks', 'none', 5, 0, 'ring', [BUS]),
  S('socks', 'acc', 'Socken', 'Socks', 'socks', 2.5, 0, 'socks'),
  // Duft
  S('perfume', 'fragrance', 'Parfüm', 'Fragrance', 'fragrance', 3, 0, 'bottle'),
  S('aftershave', 'fragrance', 'Aftershave', 'Aftershave', 'none', 3, 0, 'bottle'),
  S('deo_spray', 'deo', 'Deo-Spray', 'Deodorant spray', 'deo', 2, 0, 'spray'),
  S('roll_on', 'deo', 'Roll-on', 'Roll-on', 'deo', 2, 0, 'deo'),
  S('deo_stick', 'deo', 'Deo-Stick', 'Deodorant stick', 'deo', 2, 0, 'deo'),
  S('deo_cream', 'deo', 'Deo-Creme', 'Deodorant cream', 'deo', 2, 0, 'jar'),
  S('antiperspirant', 'deo', 'Antitranspirant', 'Antiperspirant', 'deo', 2, 0, 'deo'),
  S('body_spray', 'deo', 'Body Spray', 'Body spray', 'deo', 1.5, 0, 'spray'),
  // Gesicht
  S('cleanser', 'face', 'Gesichtsreiniger', 'Cleanser', 'care', 0, 0, 'tube'),
  S('toner', 'face', 'Toner / Säure', 'Toner / exfoliant', 'care', 0, 0, 'bottle'),
  S('serum', 'face', 'Serum', 'Serum', 'care', 0, 0, 'dropper'),
  S('moisturizer', 'face', 'Feuchtigkeitscreme', 'Moisturiser', 'care', 0, 0, 'jar'),
  S('spf', 'face', 'Sonnenschutz', 'Sunscreen', 'care', 0, 0, 'tube'),
  S('eye', 'face', 'Augenpflege', 'Eye care', 'care', 0, 0, 'dropper'),
  S('mask', 'face', 'Gesichtsmaske', 'Face mask', 'care', 0, 0, 'jar'),
  S('peeling', 'face', 'Peeling', 'Peel', 'care', 0, 0, 'dropper'),
  S('lip', 'face', 'Lippenpflege', 'Lip care', 'care', 0, 0, 'tube'),
  // Haare
  S('shampoo', 'hair', 'Shampoo', 'Shampoo', 'care', 0, 0, 'bottle'),
  S('conditioner', 'hair', 'Conditioner', 'Conditioner', 'care', 0, 0, 'bottle'),
  S('hair_mask', 'hair', 'Haarmaske', 'Hair mask', 'care', 0, 0, 'jar'),
  S('hair_oil', 'hair', 'Haaröl', 'Hair oil', 'care', 0, 0, 'dropper'),
  S('leave_in', 'hair', 'Leave-in', 'Leave-in', 'care', 0, 0, 'spray'),
  S('dandruff', 'hair', 'Schuppenpflege', 'Anti-dandruff', 'care', 0, 0, 'bottle'),
  S('hair_serum', 'hair', 'Kopfhaut-Serum', 'Scalp serum', 'care', 0, 0, 'dropper'),
  // Styling
  S('sea_salt', 'styling', 'Sea Salt Spray', 'Sea salt spray', 'styling', 0, 0, 'spray'),
  S('styling_cream', 'styling', 'Styling Cream', 'Styling cream', 'styling', 0, 0, 'tube'),
  S('clay', 'styling', 'Clay', 'Clay', 'styling', 0, 0, 'jar'),
  S('pomade', 'styling', 'Pomade', 'Pomade', 'styling', 0, 0, 'jar'),
  S('wax', 'styling', 'Haarwachs', 'Wax', 'styling', 0, 0, 'jar'),
  S('powder', 'styling', 'Styling Powder', 'Styling powder', 'styling', 0, 0, 'bottle'),
  S('hairspray', 'styling', 'Haarspray', 'Hairspray', 'styling', 0, 0, 'spray'),
  S('gel', 'styling', 'Haargel', 'Gel', 'styling', 0, 0, 'tube'),
  // Körper
  S('shower_gel', 'body', 'Duschgel', 'Shower gel', 'care', 0, 0, 'bottle'),
  S('body_lotion', 'body', 'Bodylotion', 'Body lotion', 'care', 0, 0, 'bottle'),
  S('body_cream', 'body', 'Körpercreme', 'Body cream', 'care', 0, 0, 'jar'),
  S('body_oil', 'body', 'Körperöl', 'Body oil', 'care', 0, 0, 'dropper'),
  S('shaving', 'body', 'Rasur', 'Shaving', 'care', 0, 0, 'tube'),
  S('beard', 'body', 'Bartpflege', 'Beard care', 'care', 0, 0, 'dropper'),
];

export const SUB: Record<string, SubDef> = Object.fromEntries(SUBS.map((s) => [s.id, s]));
export const subsOf = (g: Group) => SUBS.filter((s) => s.group === g);
export const groupOf = (g: Group) => GROUPS.find((x) => x.id === g)!;

export const WEAR_GROUPS: Group[] = ['tops', 'shirts', 'knit', 'bottoms', 'outer', 'shoes', 'acc'];
export const CARE_GROUPS: Group[] = ['face', 'hair', 'styling', 'body'];

export const STATUS: { id: Status; de: string; en: string; tone: 'ok' | 'away' | 'warn' | 'off' }[] = [
  { id: 'available', de: 'Verfügbar', en: 'Available', tone: 'ok' },
  { id: 'wearing', de: 'Wird getragen', en: 'Wearing', tone: 'ok' },
  { id: 'laundry', de: 'In der Wäsche', en: 'In the wash', tone: 'away' },
  { id: 'cleaning', de: 'In der Reinigung', en: 'At the cleaners', tone: 'away' },
  { id: 'lent', de: 'Verliehen', en: 'Lent', tone: 'away' },
  { id: 'travel', de: 'Auf Reisen', en: 'Travelling', tone: 'away' },
  { id: 'repair', de: 'Reparatur nötig', en: 'Needs repair', tone: 'warn' },
  { id: 'low', de: 'Fast leer', en: 'Running low', tone: 'warn' },
  { id: 'empty', de: 'Leer', en: 'Empty', tone: 'off' },
  { id: 'archived', de: 'Archiviert', en: 'Archived', tone: 'off' },
  { id: 'sold', de: 'Verkauft', en: 'Sold', tone: 'off' },
  { id: 'wishlist', de: 'Wunschliste', en: 'Wishlist', tone: 'off' },
];
export const statusDef = (s: Status) => STATUS.find((x) => x.id === s)!;
/** Items the generator may use. */
export const USABLE: Status[] = ['available', 'wearing', 'low'];
export const OWNED_STATUSES: Status[] = ['available', 'wearing', 'laundry', 'cleaning', 'lent', 'travel', 'repair', 'low', 'empty'];

export const SEASONS: { id: Season; de: string }[] = [
  { id: 'spring', de: 'Frühling' },
  { id: 'summer', de: 'Sommer' },
  { id: 'autumn', de: 'Herbst' },
  { id: 'winter', de: 'Winter' },
];

export const FITS = [
  { id: 'muscle', de: 'Muscle Fit' }, { id: 'slim', de: 'Slim Fit' }, { id: 'regular', de: 'Regular Fit' },
  { id: 'straight', de: 'Straight Fit' }, { id: 'relaxed', de: 'Relaxed Fit' }, { id: 'oversized', de: 'Oversized' },
  { id: 'wide', de: 'Wide Leg' },
] as const;

export const MATERIALS = [
  'Baumwolle', 'Pima-Baumwolle', 'Leinen', 'Wolle', 'Merino', 'Kaschmir', 'Seide', 'Leder', 'Wildleder', 'Denim',
  'Jersey', 'Polyester', 'Nylon', 'Viskose', 'Cord', 'Flanell', 'Tweed', 'Fleece', 'Daune', 'Canvas', 'Gummi',
  'Silber 925', 'Edelstahl', 'Titan', 'Gold', 'Weissgold',
];

/** Warmth bonus by material for knits/outer. */
export function materialWarmth(material?: string): number {
  const m = (material || '').toLowerCase();
  if (/kaschmir|cashmere|merino|wolle|wool|tweed|flanell/.test(m)) return 0.35;
  if (/daune|down|fleece/.test(m)) return 0.6;
  if (/leinen|linen|seersucker/.test(m)) return -0.35;
  return 0;
}

export const isWear = (g: Group) => WEAR_GROUPS.includes(g);
export const isCare = (g: Group) => CARE_GROUPS.includes(g);

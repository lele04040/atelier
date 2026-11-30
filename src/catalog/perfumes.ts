// Curated fragrance catalogue (general knowledge, key notes only). Shown as "Katalog, bitte prüfen".
import type { Character, Concentration } from '../lib/types';

export interface PerfumeEntry {
  brand: string;
  name: string;
  conc: Concentration;
  family: string;
  top: string[];
  heart: string[];
  base: string[];
  ch: Character[];
  seasons: ('spring' | 'summer' | 'autumn' | 'winter')[];
  effects: string[];
}

const P = (brand: string, name: string, conc: Concentration, family: string, top: string, heart: string, base: string, ch: Character[], seasons: PerfumeEntry['seasons'], effects: string[]): PerfumeEntry =>
  ({ brand, name, conc, family, top: top.split(', ').filter(Boolean), heart: heart.split(', ').filter(Boolean), base: base.split(', ').filter(Boolean), ch, seasons, effects });

const ALL = ['spring', 'summer', 'autumn', 'winter'] as PerfumeEntry['seasons'];
const WARM = ['spring', 'summer'] as PerfumeEntry['seasons'];
const COLD = ['autumn', 'winter'] as PerfumeEntry['seasons'];
const MILD = ['spring', 'autumn'] as PerfumeEntry['seasons'];

export const PERFUMES: PerfumeEntry[] = [
  P('Dior', 'Sauvage', 'EdT', 'Aromatisch Fougère', 'Bergamotte, Pfeffer', 'Lavendel, Sichuan-Pfeffer, Geranie', 'Ambroxan, Zeder, Labdanum', ['frisch', 'aromatisch', 'würzig'], ALL, ['Maskulin', 'Frisch', 'Selbstbewusst']),
  P('Dior', 'Sauvage', 'EdP', 'Amber Fougère', 'Bergamotte', 'Lavendel, Sternanis, Muskatnuss', 'Ambroxan, Vanille', ['frisch', 'würzig', 'aromatisch', 'warm'], ALL, ['Maskulin', 'Selbstbewusst']),
  P('Dior', 'Sauvage Elixir', 'Elixir', 'Würzig Amber', 'Grapefruit, Zimt, Muskatnuss, Kardamom', 'Lavendel', 'Lakritz, Sandelholz, Amber, Patchouli', ['würzig', 'warm', 'amber', 'dunkel'], COLD, ['Maskulin', 'Geheimnisvoll', 'Luxuriös']),
  P('Dior', 'Homme Intense', 'EdP', 'Pudrig Iris', 'Lavendel', 'Iris, Ambrette, Birne', 'Vetiver, Zeder', ['pudrig', 'elegant', 'holzig', 'cremig'], COLD, ['Elegant', 'Romantisch', 'Luxuriös']),
  P('Dior', 'Homme', 'EdT', 'Holzig Iris', 'Bergamotte, rosa Pfeffer', 'Iris, Kaschmirholz', 'Vetiver, Patchouli', ['holzig', 'pudrig', 'elegant'], ALL, ['Elegant', 'Professionell']),
  P('Chanel', 'Bleu de Chanel', 'EdP', 'Holzig Aromatisch', 'Grapefruit, Zitrone, Minze, rosa Pfeffer', 'Ingwer, Muskatnuss, Jasmin', 'Weihrauch, Vetiver, Zeder, Sandelholz', ['holzig', 'aromatisch', 'frisch', 'elegant'], ALL, ['Elegant', 'Professionell', 'Selbstbewusst']),
  P('Chanel', 'Bleu de Chanel', 'Parfum', 'Holzig', 'Zitrus, Lavendel', 'Geranie', 'Sandelholz, Zeder, Amber', ['holzig', 'cremig', 'elegant'], ALL, ['Elegant', 'Luxuriös']),
  P('Chanel', 'Allure Homme Sport', 'EdT', 'Frisch Zitrisch', 'Orange, Mandarine, Meeresnoten, Aldehyde', 'Pfeffer, Neroli, Zeder', 'Tonkabohne, Vanille, weisser Moschus, Vetiver', ['frisch', 'zitrisch', 'aquatisch', 'clean'], WARM, ['Sportlich', 'Frisch', 'Sauber']),
  P('Creed', 'Aventus', 'EdP', 'Fruchtig Chypre', 'Ananas, Bergamotte, Apfel, schwarze Johannisbeere', 'Birke, Patchouli, Jasmin', 'Moschus, Eichenmoos, Ambra, Vanille', ['fruchtig', 'rauchig', 'holzig', 'frisch'], ALL, ['Selbstbewusst', 'Luxuriös', 'Maskulin']),
  P('Creed', 'Silver Mountain Water', 'EdP', 'Frisch Zitrisch', 'Bergamotte, Mandarine', 'Grüner Tee, schwarze Johannisbeere', 'Moschus, Petitgrain, Sandelholz', ['frisch', 'clean', 'grün', 'zitrisch'], WARM, ['Frisch', 'Sauber', 'Zurückhaltend']),
  P('Creed', 'Green Irish Tweed', 'EdP', 'Grün Fougère', 'Zitronenverbene, Iris', 'Veilchenblatt', 'Ambra, Sandelholz', ['grün', 'frisch', 'elegant'], MILD, ['Elegant', 'Frisch']),
  P('Tom Ford', 'Oud Wood', 'EdP', 'Holzig Oud', 'Rosenholz, Kardamom', 'Oud, Sandelholz, Vetiver', 'Tonkabohne, Amber', ['oud', 'holzig', 'warm', 'elegant'], COLD, ['Luxuriös', 'Geheimnisvoll', 'Elegant']),
  P('Tom Ford', 'Tobacco Vanille', 'EdP', 'Gourmand Tabak', 'Tabakblatt, Gewürze', 'Vanille, Kakao, Tonkabohne', 'getrocknete Früchte, Holz', ['gourmand', 'süss', 'warm', 'würzig'], ['winter'], ['Warm', 'Luxuriös', 'Geheimnisvoll']),
  P('Tom Ford', 'Noir Extreme', 'EdP', 'Würzig Gourmand', 'Kardamom, Muskatnuss, Safran, Mandarine', 'Kulfi, Rose, Orangenblüte', 'Vanille, Amber, Sandelholz', ['süss', 'würzig', 'gourmand', 'warm'], COLD, ['Romantisch', 'Warm']),
  P('Tom Ford', 'Neroli Portofino', 'EdP', 'Zitrisch Aromatisch', 'Bergamotte, Mandarine, Zitrone', 'Neroli, Orangenblüte, Lavendel', 'Amber, Angelika', ['zitrisch', 'frisch', 'aromatisch'], ['summer'], ['Sommerlich', 'Frisch', 'Entspannt']),
  P('Tom Ford', 'Ombré Leather', 'EdP', 'Leder', 'Kardamom', 'Leder, Jasmin', 'Amber, Moos, Patchouli', ['ledrig', 'warm', 'dunkel'], COLD, ['Maskulin', 'Geheimnisvoll']),
  P('Giorgio Armani', 'Acqua di Giò Profondo', 'EdP', 'Aquatisch Aromatisch', 'Meeresnoten, Bergamotte, grüne Mandarine', 'Rosmarin, Lavendel, Zypresse', 'Mineralnoten, Moschus, Patchouli', ['aquatisch', 'frisch', 'aromatisch'], WARM, ['Frisch', 'Sommerlich', 'Sauber']),
  P('Giorgio Armani', 'Acqua di Giò', 'EdT', 'Aquatisch Zitrisch', 'Limette, Zitrone, Bergamotte', 'Meeresnoten, Jasmin, Rosmarin', 'Weisser Moschus, Zeder, Patchouli', ['aquatisch', 'zitrisch', 'frisch'], ['summer'], ['Frisch', 'Sommerlich']),
  P('Giorgio Armani', 'Stronger With You Intensely', 'EdP', 'Amber Gourmand', 'Rosa Pfeffer, Wacholder, Mandarine', 'Toffee, Zimt, Lavendel, Salbei', 'Vanille, Amber, Tonkabohne, Wildleder', ['süss', 'gourmand', 'warm', 'würzig'], COLD, ['Romantisch', 'Warm', 'Selbstbewusst']),
  P('Giorgio Armani', 'Code', 'EdT', 'Würzig Orientalisch', 'Zitrone, Bergamotte', 'Sternanis, Olivenblüte, Guajakholz', 'Leder, Tonkabohne, Tabak', ['würzig', 'warm', 'ledrig'], COLD, ['Geheimnisvoll', 'Romantisch']),
  P('Azzaro', 'The Most Wanted Parfum', 'Parfum', 'Würzig Holzig', 'Ingwer', 'Holznoten', 'Bourbon-Vanille', ['würzig', 'warm', 'süss', 'holzig'], COLD, ['Selbstbewusst', 'Warm']),
  P('Xerjoff', 'Erba Pura', 'EdP', 'Fruchtig Amber', 'Orange, Zitrone, Bergamotte', 'Fruchtnoten', 'Weisser Moschus, Vanille, Amber', ['fruchtig', 'süss', 'amber', 'moschus'], ['spring', 'summer', 'autumn'], ['Luxuriös', 'Selbstbewusst', 'Sommerlich']),
  P('Yves Saint Laurent', 'Y', 'EdP', 'Aromatisch Fougère', 'Apfel, Ingwer, Bergamotte', 'Salbei, Wacholder, Geranie', 'Amberholz, Tonkabohne, Zeder, Vetiver', ['frisch', 'aromatisch', 'süss', 'holzig'], ALL, ['Selbstbewusst', 'Frisch', 'Romantisch']),
  P('Yves Saint Laurent', "La Nuit de L'Homme", 'EdT', 'Würzig Aromatisch', 'Kardamom, Bergamotte', 'Lavendel, Zeder', 'Vetiver, Kümmel', ['würzig', 'aromatisch', 'warm'], COLD, ['Romantisch', 'Geheimnisvoll']),
  P('Yves Saint Laurent', 'MYSLF', 'EdP', 'Holzig Blumig', 'Bergamotte', 'Orangenblüte', 'Patchouli, Holznoten', ['blumig', 'holzig', 'clean'], ALL, ['Elegant', 'Sauber']),
  P('Hermès', "Terre d'Hermès", 'EdT', 'Holzig Zitrisch', 'Orange, Grapefruit', 'Pfeffer, Pelargonie, Feuerstein', 'Vetiver, Zeder, Patchouli, Benzoe', ['holzig', 'zitrisch', 'elegant'], ALL, ['Elegant', 'Professionell', 'Maskulin']),
  P('Hermès', 'H24', 'EdT', 'Grün Aromatisch', 'Muskatellersalbei', 'Narzisse, Rosenholz', 'Sclarene', ['grün', 'frisch', 'clean'], MILD, ['Professionell', 'Sauber', 'Frisch']),
  P('Prada', "L'Homme", 'EdT', 'Pudrig Iris', 'Neroli, schwarzer Pfeffer, Kardamom', 'Iris, Veilchen, Geranie', 'Amber, Patchouli, Zeder', ['pudrig', 'clean', 'seifig', 'elegant'], ALL, ['Professionell', 'Sauber', 'Elegant']),
  P('Prada', 'Luna Rossa Carbon', 'EdT', 'Aromatisch Fougère', 'Bergamotte, Pfeffer', 'Lavendel, metallische Noten', 'Ambroxan, Patchouli', ['frisch', 'aromatisch', 'clean'], ALL, ['Frisch', 'Sportlich']),
  P('Valentino', 'Uomo Born in Roma Intense', 'EdP', 'Amber Vanille', 'Vanille', 'Lavendel', 'Vetiver', ['süss', 'warm', 'cremig'], COLD, ['Romantisch', 'Warm']),
  P('Jean Paul Gaultier', 'Le Male Elixir', 'Parfum', 'Amber Fougère', 'Lavendel, Minze', 'Vanille, Benzoe', 'Honig, Tonkabohne, Tabak', ['süss', 'amber', 'warm', 'gourmand'], ['winter'], ['Selbstbewusst', 'Warm']),
  P('Jean Paul Gaultier', 'Le Male Le Parfum', 'EdP', 'Pudrig Amber', 'Kardamom', 'Lavendel, Iris', 'Vanille, Holznoten', ['süss', 'pudrig', 'warm'], COLD, ['Romantisch', 'Elegant']),
  P('Jean Paul Gaultier', 'Le Beau', 'EdT', 'Frisch Tropisch', 'Bergamotte', 'Kokosnuss', 'Tonkabohne', ['tropisch', 'frisch', 'süss'], ['summer'], ['Sommerlich', 'Entspannt']),
  P('Versace', 'Eros', 'EdT', 'Aromatisch Fougère', 'Minze, grüner Apfel, Zitrone', 'Tonkabohne, Ambroxan, Geranie', 'Vanille, Vetiver, Eichenmoos, Zeder', ['süss', 'frisch', 'aromatisch'], COLD, ['Selbstbewusst', 'Romantisch']),
  P('Versace', 'Dylan Blue', 'EdT', 'Aromatisch Fougère', 'Bergamotte, Grapefruit, Feigenblatt', 'Veilchenblatt, Papyrus, Patchouli, Ambroxan', 'Mineralischer Moschus, Tonkabohne, Weihrauch', ['frisch', 'aromatisch', 'holzig'], ALL, ['Frisch', 'Maskulin']),
  P('Paco Rabanne', '1 Million', 'EdT', 'Würzig Leder', 'Grapefruit, Minze, Blutmandarine', 'Zimt, Rose', 'Amber, Leder, Holz, Patchouli', ['süss', 'würzig', 'ledrig'], COLD, ['Selbstbewusst']),
  P('Hugo Boss', 'Boss Bottled', 'EdT', 'Würzig Holzig', 'Apfel, Pflaume, Zitrone, Bergamotte', 'Zimt, Mahagoni, Nelke', 'Vanille, Sandelholz, Zeder, Vetiver', ['würzig', 'holzig', 'fruchtig'], MILD, ['Professionell', 'Maskulin']),
  P('Montblanc', 'Explorer', 'EdP', 'Holzig Aromatisch', 'Bergamotte, rosa Pfeffer, Muskatellersalbei', 'Vetiver, Leder', 'Ambroxan, Akigalawood, Patchouli', ['holzig', 'aromatisch', 'frisch'], ALL, ['Selbstbewusst', 'Maskulin']),
  P('Montblanc', 'Legend', 'EdT', 'Aromatisch Fougère', 'Bergamotte, Lavendel, Ananasblatt', 'Eichenmoos, Geranie, Apfel', 'Tonkabohne, Sandelholz', ['frisch', 'aromatisch', 'clean'], WARM, ['Frisch', 'Professionell']),
  P('Maison Margiela', 'Replica Jazz Club', 'EdT', 'Tabak Leder', 'Rosa Pfeffer, Neroli, Zitrone', 'Rum, Muskatellersalbei, Vetiver', 'Tabakblatt, Vanille, Styrax', ['warm', 'süss', 'rauchig'], COLD, ['Entspannt', 'Warm']),
  P('Maison Margiela', 'Replica By the Fireplace', 'EdT', 'Rauchig Gourmand', 'Nelke, rosa Pfeffer, Orangenblüte', 'Kastanie, Guajakholz, Wacholder', 'Vanille, Perubalsam, Cashmeran', ['rauchig', 'gourmand', 'warm'], ['winter'], ['Warm', 'Entspannt']),
  P('Maison Margiela', 'Replica Lazy Sunday Morning', 'EdT', 'Clean Moschus', 'Birne', 'Maiglöckchen, Iris', 'Weisser Moschus', ['clean', 'moschus', 'seifig'], WARM, ['Sauber', 'Zurückhaltend', 'Entspannt']),
  P('Le Labo', 'Santal 33', 'EdP', 'Holzig Leder', 'Kardamom, Iris, Veilchen', 'Ambrox, Sandelholz, Papyrus', 'Zeder, Leder', ['holzig', 'ledrig', 'cremig'], ALL, ['Elegant', 'Geheimnisvoll']),
  P('Byredo', 'Gypsy Water', 'EdP', 'Holzig Aromatisch', 'Bergamotte, Zitrone, Pfeffer, Wacholder', 'Weihrauch, Kiefernnadeln, Iris', 'Amber, Vanille, Sandelholz', ['holzig', 'aromatisch', 'clean'], ALL, ['Entspannt', 'Elegant']),
  P('Maison Francis Kurkdjian', 'Baccarat Rouge 540', 'EdP', 'Amber Blumig', 'Safran, Jasmin', 'Amberholz, Ambra', 'Tannenharz, Zeder', ['amber', 'süss', 'holzig'], ALL, ['Luxuriös', 'Geheimnisvoll']),
  P('Maison Francis Kurkdjian', 'Aqua Universalis', 'EdT', 'Clean Zitrisch', 'Bergamotte, Zitrone', 'Maiglöckchen, Wicke', 'Moschus, Hölzer', ['clean', 'zitrisch', 'seifig'], WARM, ['Sauber', 'Professionell', 'Zurückhaltend']),
  P('Maison Francis Kurkdjian', 'Grand Soir', 'EdP', 'Amber', 'Amber', 'Benzoe', 'Tonkabohne, Vanille', ['amber', 'warm', 'süss'], ['winter'], ['Luxuriös', 'Warm']),
  P('Parfums de Marly', 'Layton', 'EdP', 'Würzig Fougère', 'Apfel, Lavendel, Bergamotte, Mandarine', 'Geranie, Veilchen, Jasmin', 'Vanille, Kardamom, Sandelholz, Pfeffer, Patchouli', ['süss', 'würzig', 'aromatisch', 'warm'], COLD, ['Selbstbewusst', 'Romantisch', 'Luxuriös']),
  P('Parfums de Marly', 'Pegasus', 'EdP', 'Amber Mandel', 'Heliotrop, Kreuzkümmel, Bergamotte', 'Bittermandel, Lavendel, Jasmin', 'Vanille, Sandelholz, Amber', ['süss', 'cremig', 'warm'], COLD, ['Romantisch', 'Elegant']),
  P('Initio', 'Oud for Greatness', 'EdP', 'Oud', 'Safran, Muskatnuss, Lavendel', 'Oud', 'Patchouli, Moschus', ['oud', 'dunkel', 'holzig'], ['winter'], ['Luxuriös', 'Geheimnisvoll']),
  P('Dolce & Gabbana', 'Light Blue Pour Homme', 'EdT', 'Zitrisch Aromatisch', 'Grapefruit, Bergamotte, Mandarine, Wacholder', 'Rosmarin, Sichuan-Pfeffer, Rosenholz', 'Moschus, Weihrauch, Eichenmoos', ['zitrisch', 'frisch', 'aquatisch'], ['summer'], ['Sommerlich', 'Frisch']),
  P('Dolce & Gabbana', 'The One for Men', 'EdP', 'Würzig Amber', 'Grapefruit, Koriander, Basilikum', 'Ingwer, Kardamom, Orangenblüte', 'Tabak, Amber, Zeder', ['würzig', 'warm', 'süss'], COLD, ['Romantisch', 'Elegant']),
  P('Burberry', 'Hero', 'EdT', 'Holzig', 'Bergamotte', 'Wacholder, schwarzer Pfeffer', 'Zeder', ['holzig', 'frisch', 'clean'], ALL, ['Professionell', 'Maskulin']),
  P('Calvin Klein', 'CK One', 'EdT', 'Zitrisch Clean', 'Bergamotte, Kardamom, Ananas, Zitrone', 'Grüner Tee, Jasmin', 'Moschus, Amber', ['zitrisch', 'clean', 'frisch'], ['summer'], ['Entspannt', 'Sauber']),
  P('Kilian', "Angels' Share", 'EdP', 'Gourmand Boozy', 'Cognac', 'Zimt, Tonkabohne, Eiche', 'Praline, Vanille, Sandelholz', ['gourmand', 'süss', 'warm'], ['winter'], ['Warm', 'Luxuriös']),
  P('Diptyque', 'Tam Dao', 'EdT', 'Holzig', 'Zypresse', 'Sandelholz', 'Zeder', ['holzig', 'cremig'], ALL, ['Elegant', 'Entspannt']),
  P('Jo Malone', 'Wood Sage & Sea Salt', 'EdC', 'Aromatisch Mineralisch', 'Ambrette', 'Meersalz', 'Salbei', ['frisch', 'aquatisch', 'aromatisch'], WARM, ['Entspannt', 'Frisch']),
  P('Acqua di Parma', 'Colonia', 'EdC', 'Zitrisch Aromatisch', 'Zitrone, Bergamotte, Orange', 'Lavendel, Rosmarin', 'Vetiver, Sandelholz', ['zitrisch', 'aromatisch', 'elegant'], ['summer'], ['Elegant', 'Sommerlich']),
  P('Lattafa', 'Khamrah', 'EdP', 'Würzig Gourmand', 'Zimt, Muskatnuss, Bergamotte', 'Datteln, Praline, Tuberose', 'Vanille, Tonkabohne, Amberholz, Myrrhe', ['gourmand', 'süss', 'würzig', 'warm'], ['winter'], ['Warm', 'Geheimnisvoll']),
  P('Viktor & Rolf', 'Spicebomb Extreme', 'EdP', 'Würzig', 'Schwarzer Pfeffer', 'Zimt, Safran', 'Tabak, Vanille', ['würzig', 'süss', 'warm'], ['winter'], ['Selbstbewusst', 'Warm']),
  P('Mancera', 'Cedrat Boise', 'EdP', 'Fruchtig Holzig', 'Zitrus, schwarze Johannisbeere', 'Patchouli, Jasmin', 'Leder, Vanille, Sandelholz, Moschus', ['fruchtig', 'holzig', 'frisch'], ALL, ['Selbstbewusst']),
  P('Issey Miyake', "L'Eau d'Issey Pour Homme", 'EdT', 'Zitrisch Aquatisch', 'Yuzu, Bergamotte, Zitrone', 'Muskatnuss, Seerose', 'Vetiver, Zeder, Moschus', ['zitrisch', 'aquatisch', 'frisch'], ['summer'], ['Frisch', 'Sauber']),
];

export const PERFUME_BRANDS = [...new Set(PERFUMES.map((p) => p.brand))];

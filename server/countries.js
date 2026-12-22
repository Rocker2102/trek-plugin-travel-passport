"use strict";
// Offline country & city resolution using Natural Earth 50m country polygons.
Object.defineProperty(exports, "__esModule", { value: true });
exports.COUNTRY_NAMES = exports.NAME_TO_CODE = exports.MICRO_BOXES = void 0;
exports.findCountryByCoords = findCountryByCoords;
exports.getCountryFromAddress = getCountryFromAddress;
exports.resolveCountryCode = resolveCountryCode;
exports.extractCity = extractCity;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const POLYGONS = require('./country-polygons.json');
exports.MICRO_BOXES = {
    HK: [113.83, 22.15, 114.43, 22.56],
    MO: [113.53, 22.1, 113.6, 22.21],
    SG: [103.6, 1.16, 104.09, 1.48],
    FO: [-7.7, 61.35, -6.2, 62.45],
    GI: [-5.37, 36.1, -5.33, 36.16],
    MV: [72.6, -0.75, 73.8, 7.15],
    MT: [14.18, 35.78, 14.58, 36.09],
    BH: [50.45, 25.79, 50.82, 26.3],
    MC: [7.4, 43.72, 7.45, 43.76],
    VA: [12.44, 41.9, 12.46, 41.91],
    SM: [12.4, 43.89, 12.52, 43.99],
    LI: [9.47, 47.04, 9.64, 47.27],
    AD: [1.41, 42.42, 1.79, 42.66],
    MU: [57.3, -20.53, 57.8, -19.98],
    SC: [55.15, -4.85, 55.95, -4.2],
    BB: [-59.66, 13.04, -59.41, 13.34],
    RE: [55.2, -21.4, 55.85, -20.85],
    AW: [-70.07, 12.4, -69.86, 12.63],
    CW: [-69.16, 12.0, -68.72, 12.4],
    BM: [-64.9, 32.24, -64.64, 32.4],
    KY: [-81.43, 19.25, -79.72, 19.76],
    JP_RYUKYU: [122.9, 24.0, 131.5, 28.0],
};
exports.NAME_TO_CODE = {
    'united states': 'US', 'united states of america': 'US', usa: 'US', 'u.s.': 'US', 'u.s.a.': 'US',
    'united kingdom': 'GB', uk: 'GB', 'great britain': 'GB', england: 'GB', scotland: 'GB', wales: 'GB',
    germany: 'DE', deutschland: 'DE',
    france: 'FR', frankreich: 'FR', 'metropolitan france': 'FR', 'france métropolitaine': 'FR',
    spain: 'ES', spanien: 'ES', espana: 'ES', 'españa': 'ES',
    italy: 'IT', italien: 'IT', italia: 'IT',
    switzerland: 'CH', schweiz: 'CH', suisse: 'CH', svizzera: 'CH',
    austria: 'AT', osterreich: 'AT', 'österreich': 'AT',
    netherlands: 'NL', niederlande: 'NL', nederland: 'NL',
    belgium: 'BE', belgien: 'BE', belgique: 'BE',
    portugal: 'PT', greece: 'GR', griechenland: 'GR',
    turkey: 'TR', turkiye: 'TR', 'türkiye': 'TR', turkei: 'TR',
    croatia: 'HR', kroatien: 'HR',
    'czech republic': 'CZ', czechia: 'CZ', tschechien: 'CZ',
    poland: 'PL', polen: 'PL',
    sweden: 'SE', schweden: 'SE',
    norway: 'NO', norwegen: 'NO',
    denmark: 'DK', danemark: 'DK', 'dänemark': 'DK', danmark: 'DK',
    'faroe islands': 'FO', 'føroyar': 'FO',
    finland: 'FI', finnland: 'FI', suomi: 'FI',
    ireland: 'IE', irland: 'IE',
    iceland: 'IS', island: 'IS', 'ísland': 'IS',
    hungary: 'HU', ungarn: 'HU',
    romania: 'RO', rumanien: 'RO',
    bulgaria: 'BG', bulgarien: 'BG',
    russia: 'RU', russland: 'RU', 'russian federation': 'RU',
    ukraine: 'UA', luxembourg: 'LU', luxemburg: 'LU',
    slovenia: 'SI', slovakia: 'SK', estonia: 'EE', latvia: 'LV', lithuania: 'LT',
    serbia: 'RS', montenegro: 'ME', albania: 'AL', 'north macedonia': 'MK',
    bosnia: 'BA', 'bosnia and herzegovina': 'BA', kosovo: 'XK',
    cyprus: 'CY', malta: 'MT', monaco: 'MC', liechtenstein: 'LI', andorra: 'AD', 'san marino': 'SM',
    vatican: 'VA', 'vatican city': 'VA', georgia: 'GE', armenia: 'AM', azerbaijan: 'AZ',
    japan: 'JP', nippon: 'JP', nihon: 'JP',
    china: 'CN', "people's republic of china": 'CN',
    'hong kong': 'HK', 'hong kong sar': 'HK',
    macau: 'MO', macao: 'MO', 'macau sar': 'MO',
    taiwan: 'TW',
    'south korea': 'KR', korea: 'KR', 'republic of korea': 'KR',
    india: 'IN', indien: 'IN', bharat: 'IN',
    thailand: 'TH', vietnam: 'VN', 'viet nam': 'VN',
    singapore: 'SG', singapur: 'SG',
    malaysia: 'MY', indonesia: 'ID', indonesien: 'ID', philippines: 'PH',
    cambodia: 'KH', laos: 'LA', myanmar: 'MM', nepal: 'NP', 'sri lanka': 'LK',
    bangladesh: 'BD', pakistan: 'PK', mongolia: 'MN',
    kazakhstan: 'KZ', uzbekistan: 'UZ', kyrgyzstan: 'KG', tajikistan: 'TJ', turkmenistan: 'TM',
    'united arab emirates': 'AE', uae: 'AE',
    'saudi arabia': 'SA', qatar: 'QA', oman: 'OM', kuwait: 'KW', bahrain: 'BH',
    jordan: 'JO', israel: 'IL', lebanon: 'LB', iran: 'IR', iraq: 'IQ',
    australia: 'AU', australien: 'AU', 'new zealand': 'NZ', neuseeland: 'NZ',
    canada: 'CA', kanada: 'CA', mexico: 'MX', mexiko: 'MX',
    brazil: 'BR', brasilien: 'BR', argentina: 'AR', chile: 'CL', peru: 'PE', colombia: 'CO',
    ecuador: 'EC', bolivia: 'BO', uruguay: 'UY', paraguay: 'PY', venezuela: 'VE',
    'costa rica': 'CR', panama: 'PA', cuba: 'CU', 'dominican republic': 'DO', jamaica: 'JM',
    egypt: 'EG', morocco: 'MA', tunisia: 'TN', 'south africa': 'ZA',
    kenya: 'KE', tanzania: 'TZ', ethiopia: 'ET', nigeria: 'NG', ghana: 'GH',
    mauritius: 'MU', maldives: 'MV', seychelles: 'SC',
};
exports.COUNTRY_NAMES = {
    AE: 'United Arab Emirates', AL: 'Albania', AM: 'Armenia', AR: 'Argentina', AT: 'Austria',
    AU: 'Australia', AZ: 'Azerbaijan', BA: 'Bosnia & Herzegovina', BE: 'Belgium', BG: 'Bulgaria',
    BH: 'Bahrain', BO: 'Bolivia', BR: 'Brazil', CA: 'Canada', CH: 'Switzerland', CL: 'Chile',
    CN: 'China', CO: 'Colombia', CR: 'Costa Rica', CU: 'Cuba', CY: 'Cyprus', CZ: 'Czechia',
    DE: 'Germany', DK: 'Denmark', DO: 'Dominican Republic', EC: 'Ecuador', EE: 'Estonia',
    EG: 'Egypt', ES: 'Spain', ET: 'Ethiopia', FI: 'Finland', FO: 'Faroe Islands', FR: 'France',
    GB: 'United Kingdom', GE: 'Georgia', GH: 'Ghana', GI: 'Gibraltar', GR: 'Greece', HK: 'Hong Kong',
    HR: 'Croatia', HU: 'Hungary', ID: 'Indonesia', IE: 'Ireland', IL: 'Israel', IN: 'India',
    IS: 'Iceland', IT: 'Italy', JM: 'Jamaica', JO: 'Jordan', JP: 'Japan', KE: 'Kenya',
    KG: 'Kyrgyzstan', KH: 'Cambodia', KR: 'South Korea', KW: 'Kuwait', KZ: 'Kazakhstan',
    LA: 'Laos', LB: 'Lebanon', LI: 'Liechtenstein', LK: 'Sri Lanka', LT: 'Lithuania',
    LU: 'Luxembourg', LV: 'Latvia', MA: 'Morocco', MC: 'Monaco', ME: 'Montenegro',
    MK: 'North Macedonia', MM: 'Myanmar', MN: 'Mongolia', MO: 'Macau', MT: 'Malta',
    MU: 'Mauritius', MV: 'Maldives', MX: 'Mexico', MY: 'Malaysia', NL: 'Netherlands',
    NO: 'Norway', NP: 'Nepal', NZ: 'New Zealand', OM: 'Oman', PA: 'Panama', PE: 'Peru',
    PH: 'Philippines', PK: 'Pakistan', PL: 'Poland', PT: 'Portugal', QA: 'Qatar', RO: 'Romania',
    RS: 'Serbia', RU: 'Russia', SA: 'Saudi Arabia', SC: 'Seychelles', SE: 'Sweden',
    SG: 'Singapore', SI: 'Slovenia', SK: 'Slovakia', SM: 'San Marino', TH: 'Thailand',
    TN: 'Tunisia', TR: 'Turkey', TW: 'Taiwan', TZ: 'Tanzania', UA: 'Ukraine', US: 'United States',
    UY: 'Uruguay', UZ: 'Uzbekistan', VN: 'Vietnam', XK: 'Kosovo', ZA: 'South Africa',
};
const VALID_CODES = new Set(POLYGONS.map((c) => c.c).concat(Object.keys(exports.MICRO_BOXES).map((k) => k.split('_')[0])));
function pointInRing(lng, lat, flat) {
    let inside = false;
    let xj = flat[flat.length - 2];
    let yj = flat[flat.length - 1];
    for (let i = 0; i < flat.length; i += 2) {
        const xi = flat[i];
        const yi = flat[i + 1];
        if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
            inside = !inside;
        }
        xj = xi;
        yj = yi;
    }
    return inside;
}
function pointInPart(lng, lat, part) {
    if (!pointInRing(lng, lat, part[0]))
        return false;
    for (let h = 1; h < part.length; h++) {
        if (pointInRing(lng, lat, part[h]))
            return false;
    }
    return true;
}
function sqDistToRing(lng, lat, flat) {
    const kx = Math.cos((lat * Math.PI) / 180);
    let best = Infinity;
    let ax = (flat[0] - lng) * kx;
    let ay = flat[1] - lat;
    for (let i = 2; i < flat.length; i += 2) {
        const bx = (flat[i] - lng) * kx;
        const by = flat[i + 1] - lat;
        const dx = bx - ax;
        const dy = by - ay;
        const len = dx * dx + dy * dy;
        let t = len > 0 ? -(ax * dx + ay * dy) / len : 0;
        if (t < 0)
            t = 0;
        else if (t > 1)
            t = 1;
        const ex = ax + t * dx;
        const ey = ay + t * dy;
        const d = ex * ex + ey * ey;
        if (d < best)
            best = d;
        ax = bx;
        ay = by;
    }
    return best;
}
function findCountryByCoords(lat, lng) {
    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        return null;
    }
    let microMatch = null;
    let microArea = Infinity;
    for (const [key, mb] of Object.entries(exports.MICRO_BOXES)) {
        if (lng >= mb[0] && lng <= mb[2] && lat >= mb[1] && lat <= mb[3]) {
            const area = (mb[2] - mb[0]) * (mb[3] - mb[1]);
            if (area < microArea) {
                microArea = area;
                microMatch = key.split('_')[0];
            }
        }
    }
    if (microMatch)
        return microMatch;
    const candidates = [];
    for (const c of POLYGONS) {
        for (let k = 0; k < c.b.length; k++) {
            const b = c.b[k];
            if (lng >= b[0] && lng <= b[2] && lat >= b[1] && lat <= b[3]) {
                candidates.push({ c, k, area: (b[2] - b[0]) * (b[3] - b[1]) });
            }
        }
    }
    candidates.sort((a, b) => a.area - b.area);
    for (const x of candidates) {
        if (pointInPart(lng, lat, x.c.p[x.k]))
            return x.c.c;
    }
    let bestCode = null;
    let bestDist = 2.25;
    for (const c of POLYGONS) {
        for (let k = 0; k < c.b.length; k++) {
            const b = c.b[k];
            const cx = Math.max(b[0], Math.min(lng, b[2]));
            const cy = Math.max(b[1], Math.min(lat, b[3]));
            const d2 = (cx - lng) * (cx - lng) + (cy - lat) * (cy - lat);
            if (d2 < bestDist) {
                const rd = sqDistToRing(lng, lat, c.p[k][0]);
                if (rd < bestDist) {
                    bestDist = rd;
                    bestCode = c.c;
                }
            }
        }
    }
    return bestCode;
}
function getCountryFromAddress(address) {
    if (!address || typeof address !== 'string')
        return null;
    const parts = address.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length === 0)
        return null;
    const firstNorm = parts[0].toLowerCase();
    if (exports.NAME_TO_CODE[firstNorm])
        return exports.NAME_TO_CODE[firstNorm];
    for (let i = parts.length - 1; i >= 0; i--) {
        const seg = parts[i].replace(/\b\d{4,7}(?:-\d{3,4})?\b/g, '').trim();
        if (!seg)
            continue;
        const norm = seg.toLowerCase();
        if (exports.NAME_TO_CODE[norm])
            return exports.NAME_TO_CODE[norm];
        if (seg.length === 2 && seg === seg.toUpperCase() && VALID_CODES.has(seg)) {
            return seg;
        }
        break;
    }
    for (let i = parts.length - 1; i >= Math.max(0, parts.length - 3); i--) {
        const norm = parts[i].toLowerCase();
        if (norm === 'hong kong' || norm === 'hong kong sar')
            return 'HK';
        if (norm === 'macau' || norm === 'macau sar' || norm === 'macao')
            return 'MO';
        if (norm === 'faroe islands')
            return 'FO';
    }
    return null;
}
function resolveCountryCode({ lat, lng, address, }) {
    const fromCoords = findCountryByCoords(lat, lng);
    if (fromCoords)
        return fromCoords;
    return getCountryFromAddress(address);
}
const ADMIN_PART_RE = /\b(prefecture|district|oblast|okrug|federal district|administrative district|administrative region|province|state|county|canton|wahlkreis|distretto|circolo|commune|municipality|metropolitan|sar)\b/i;
const KNOWN_STATES_OR_REGIONS = new Set([
    'andaman and nicobar islands', 'andhra pradesh', 'arunachal pradesh', 'assam', 'bihar',
    'chandigarh', 'chhattisgarh', 'dadra and nagar haveli', 'goa', 'gujarat', 'haryana',
    'himachal pradesh', 'jammu and kashmir', 'jharkhand', 'karnataka', 'kerala', 'ladakh',
    'madhya pradesh', 'maharashtra', 'manipur', 'meghalaya', 'mizoram', 'nagaland', 'odisha',
    'puducherry', 'punjab', 'rajasthan', 'sikkim', 'tamil nadu', 'telangana', 'tripura',
    'uttar pradesh', 'uttarakhand', 'west bengal', 'delhi',
    'ile-de-france', 'île-de-france', 'metropolitan france',
    'valais', 'wallis', 'valais/wallis', 'grisons', 'graubünden', 'ticino',
    'oberwallis', 'visp', 'maloja', 'gautam buddha nagar', 'dadri', 'shimajiri',
    'okinawa', 'yamanashi', 'fukuoka prefecture', 'osaka prefecture', 'kyoto prefecture',
    'chon buri', 'phang nga', 'phangnga', 'krabi',
]);
const CITY_STATES = new Set(['hong kong', 'singapore', 'macau', 'macao', 'monaco', 'vatican city']);
const CITY_SYNONYMS = {
    'genève': 'Geneva',
    'geneve': 'Geneva',
    'st moritz': 'St. Moritz',
    'hà nội': 'Hanoi',
    'ha noi': 'Hanoi',
    'bengaluru': 'Bengaluru',
    'bangalore': 'Bengaluru',
    'new delhi': 'New Delhi',
    'delhi': 'New Delhi',
    'matten bei interlaken': 'Interlaken',
    'mcleod ganj': 'Dharamshala',
    'dharamsala': 'Dharamshala',
    'calangute': 'Goa',
    'madgaon': 'Goa',
    'ao nang': 'Krabi',
    'ko phi phi': 'Krabi',
    'ko yao noi': 'Ko Yao Noi',
    'muang pattaya': 'Pattaya',
    'shinjuku city': 'Tokyo',
    'shinjuku': 'Tokyo',
    'chuo ward': '',
    'nishinari ward': '',
    'shimogyo ward': '',
    'sri vijaya puram': 'Port Blair',
    'dweep': 'Havelock Island',
    'anachal': 'Munnar',
    'baijnath': 'Bir',
};
const STREET_OR_BUILDING_RE = /(\d|^\s*no\.\s|\b(rd|road|street|st|ln|lane|ave|avenue|bis|pl\.|str\.|strasse|weg|gasse|hostel|hotel|resort|homestay|flat|floor|block|opp\.|behind|near|post office|corner)\b)/i;
function cleanSegment(seg) {
    return String(seg || '')
        .replace(/\b[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,4}\b/gi, '')
        .replace(/〒\s*\d{3}-?\d{4}/g, '')
        .replace(/\b\d{3}-\d{4}\b/g, '')
        .replace(/\b\d{4,7}(?:-\d{3,4})?\b/g, '')
        .replace(/\s+\d{3}$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}
function normalizeCityName(raw) {
    if (!raw)
        return null;
    const trimmed = raw.replace(/^[-–—,\s]+|[-–—,\s]+$/g, '').trim();
    if (!trimmed || !/\p{L}/u.test(trimmed))
        return null;
    const lower = trimmed.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(CITY_SYNONYMS, lower)) {
        return CITY_SYNONYMS[lower] || null;
    }
    return trimmed;
}
function isNonCityPart(seg) {
    if (!seg)
        return true;
    const lower = seg.toLowerCase();
    if (exports.NAME_TO_CODE[lower] && !CITY_STATES.has(lower))
        return true;
    if (seg.length === 2 && seg === seg.toUpperCase() && VALID_CODES.has(seg))
        return true;
    if (KNOWN_STATES_OR_REGIONS.has(lower))
        return true;
    if (ADMIN_PART_RE.test(lower))
        return true;
    if (/\bward$/i.test(lower))
        return true;
    if (/^\d+$/.test(seg))
        return true;
    if (CITY_SYNONYMS[lower] === '')
        return true;
    return false;
}
/** Extract canonical city name from a place/stay address and fallback title. */
function extractCity(address, fallbackName) {
    if (address && typeof address === 'string') {
        let parts = address.split(',').map(cleanSegment).filter(Boolean);
        for (let i = parts.length - 1; i >= Math.max(0, parts.length - 3); i--) {
            const lower = parts[i].toLowerCase();
            if (CITY_STATES.has(lower)) {
                return parts[i].replace(/\b\w/g, (c) => c.toUpperCase());
            }
        }
        if (parts.length >= 2 && exports.NAME_TO_CODE[parts[0].toLowerCase()]) {
            const leadCountry = exports.NAME_TO_CODE[parts[0].toLowerCase()];
            parts = parts.slice(1);
            if (leadCountry === 'JP') {
                for (let i = 0; i < parts.length; i++) {
                    const p = parts[i];
                    if (isNonCityPart(p))
                        continue;
                    const norm = normalizeCityName(p);
                    if (norm)
                        return norm;
                }
            }
        }
        while (parts.length > 0) {
            const last = parts[parts.length - 1];
            const lower = last.toLowerCase();
            if (exports.NAME_TO_CODE[lower] || (last.length === 2 && last === last.toUpperCase() && VALID_CODES.has(last))) {
                parts.pop();
            }
            else {
                break;
            }
        }
        if (parts.length === 1) {
            const norm = normalizeCityName(parts[0]);
            if (norm && !KNOWN_STATES_OR_REGIONS.has(parts[0].toLowerCase()))
                return norm;
        }
        if (parts.length >= 2 && !STREET_OR_BUILDING_RE.test(parts[0]) && !isNonCityPart(parts[0])) {
            const allAdminTail = parts.slice(1).every((p) => isNonCityPart(p));
            if (allAdminTail) {
                const norm0 = normalizeCityName(parts[0]);
                if (norm0)
                    return norm0;
            }
        }
        const minIdx = parts.length >= 3 ? 1 : 0;
        for (let i = parts.length - 1; i >= minIdx; i--) {
            const seg = parts[i];
            if (isNonCityPart(seg))
                continue;
            if (i === 0 && /\d/.test(seg) && parts.length > 1)
                continue;
            if (STREET_OR_BUILDING_RE.test(seg) && i < parts.length - 1)
                continue;
            const norm = normalizeCityName(seg);
            if (norm)
                return norm;
        }
        if (parts.length > 0) {
            const stripped = parts[0].replace(/^[\d/\s]+(?:หมู่ที่\s*\d+\s*)?/u, '').trim();
            if (stripped && !STREET_OR_BUILDING_RE.test(stripped)) {
                const norm = normalizeCityName(stripped);
                if (norm)
                    return norm;
            }
        }
    }
    if (fallbackName && typeof fallbackName === 'string') {
        const cleaned = cleanSegment(fallbackName);
        const norm = normalizeCityName(cleaned);
        if (norm && !exports.NAME_TO_CODE[norm.toLowerCase()])
            return norm;
    }
    return null;
}

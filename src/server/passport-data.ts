import type { Day, Place, Reservation, Trip } from 'trek-plugin-sdk';
import { COUNTRY_NAMES, extractCity, resolveCountryCode } from './countries';
import { zoneFromLocation } from './zones';

export const WORLD_COUNTRIES_TOTAL = 195;

export interface DurationToken {
  num: string;
  unit: string;
}

export interface AirDurationFormatted {
  tokens: DurationToken[];
  text: string;
  totalHours: number;
  daysAloft: string;
}

export interface FlightLegRecord {
  id: string;
  reservationId: number;
  tripId?: number;
  tripTitle: string;
  isArchived: boolean;
  isImportedTrip: boolean;
  isAirtrail: boolean;
  status: string;
  date: string;
  year: number;
  depTime: string;
  flightNumber: string;
  flightDigits: string;
  airlineCode: string;
  airlineName: string;
  fromCode: string;
  fromName: string;
  fromLat: number;
  fromLng: number;
  fromCountry: string | null;
  toCode: string;
  toName: string;
  toLat: number;
  toLng: number;
  toCountry: string | null;
  distanceKm: number;
  durationMin: number;
}

export interface StayRecord {
  id: string;
  tripId: number;
  tripTitle: string;
  isArchived: boolean;
  isImportedTrip: boolean;
  confirmation: string;
  startDate: string;
  endDate: string;
  year: number;
  nights: number;
  propertyName: string;
  placeKey: string;
  city: string;
  address: string;
  countryCode: string;
  countryName: string;
  lat: number | null;
  lng: number | null;
}

export const ICAO_TO_IATA: Record<string, string> = {
  AIC: 'AI',
  IGO: '6E',
  VTI: 'UK',
  AXB: 'IX',
  SEJ: 'SG',
  AKJ: 'QP',
  ANA: 'NH',
  AKX: 'EH',
  JAL: 'JL',
  JJP: 'GK',
  APJ: 'MM',
  RAC: 'RAC',
  SIA: 'SQ',
  TGW: 'TR',
  THA: 'TG',
  AIQ: 'FD',
  TVJ: 'VZ',
  HVN: 'VN',
  VJC: 'VJ',
  CPA: 'CX',
  SVA: 'SV',
  UAE: 'EK',
  ETD: 'EY',
  QTR: 'QR',
  MXD: 'OD',
  AXM: 'AK',
  AFL: 'SU',
  FLI: 'RC',
  ICE: 'FI',
  BAW: 'BA',
  DLH: 'LH',
  AFR: 'AF',
  KLM: 'KL',
  SWR: 'LX',
  THY: 'TK',
};

export const AIRLINE_NAMES: Record<string, string> = {
  AI: 'Air India',
  IX: 'Air India Express',
  '6E': 'IndiGo',
  UK: 'Vistara',
  QP: 'Akasa Air',
  SG: 'SpiceJet',
  NH: 'ANA',
  EH: 'ANA Wings',
  JL: 'Japan Airlines',
  GK: 'Jetstar Japan',
  MM: 'Peach Aviation',
  RAC: 'Ryukyu Air Commuter',
  SQ: 'Singapore Airlines',
  TR: 'Scoot',
  TG: 'Thai Airways',
  FD: 'Thai AirAsia',
  VZ: 'Thai VietJet Air',
  VN: 'Vietnam Airlines',
  VJ: 'VietJet Air',
  CX: 'Cathay Pacific',
  UO: 'HK Express',
  SV: 'Saudia',
  EK: 'Emirates',
  EY: 'Etihad Airways',
  QR: 'Qatar Airways',
  FZ: 'flydubai',
  G9: 'Air Arabia',
  WY: 'Oman Air',
  KU: 'Kuwait Airways',
  OD: 'Batik Air Malaysia',
  AK: 'AirAsia',
  MH: 'Malaysia Airlines',
  SU: 'Aeroflot',
  RC: 'Atlantic Airways',
  FI: 'Icelandair',
  BA: 'British Airways',
  LH: 'Lufthansa',
  AF: 'Air France',
  KL: 'KLM',
  LX: 'SWISS',
  TK: 'Turkish Airlines',
  OS: 'Austrian Airlines',
  AY: 'Finnair',
  SK: 'SAS',
  IB: 'Iberia',
  FR: 'Ryanair',
  U2: 'easyJet',
  W6: 'Wizz Air',
  BR: 'EVA Air',
  CI: 'China Airlines',
  KE: 'Korean Air',
  OZ: 'Asiana Airlines',
  GA: 'Garuda Indonesia',
  QZ: 'Indonesia AirAsia',
  PR: 'Philippine Airlines',
  '5J': 'Cebu Pacific',
  CA: 'Air China',
  MU: 'China Eastern',
  CZ: 'China Southern',
  HU: 'Hainan Airlines',
  LO: 'LOT Polish Airlines',
  SN: 'Brussels Airlines',
};

const NAME_TO_AIRLINE_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(AIRLINE_NAMES).map(([code, name]) => [name.toLowerCase(), code])
);
NAME_TO_AIRLINE_CODE['iceland air'] = 'FI';
NAME_TO_AIRLINE_CODE['icar air'] = 'RAC';

function parseMetadata(raw: unknown): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === 'object') return raw as Record<string, any>;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, any>) : {};
    } catch {
      return {};
    }
  }
  return {};
}

export function normalizeAirlineCode(
  flightNumber?: string | null,
  metaCode?: string | null,
  metaAirline?: string | null
): { code: string; name: string } {
  const fn = String(flightNumber || '').trim().toUpperCase();
  const fnMatch = fn.match(/^([A-Z]{2,3}|[0-9][A-Z]|[A-Z][0-9])\s*-?\s*\d/);
  let prefix = fnMatch ? fnMatch[1] : '';

  const rawCode = String(metaCode || '').trim().toUpperCase();
  if (!prefix && rawCode) prefix = rawCode;

  if (ICAO_TO_IATA[prefix]) prefix = ICAO_TO_IATA[prefix];

  const airlineStr = String(metaAirline || '').trim();
  const byName = airlineStr ? NAME_TO_AIRLINE_CODE[airlineStr.toLowerCase()] : '';

  const code = prefix || byName || (airlineStr ? airlineStr.toUpperCase().slice(0, 3) : '');
  let name = AIRLINE_NAMES[code] || airlineStr || code || 'Unknown Airline';
  if (code === 'RAC' && /^icar air$/i.test(name)) name = 'Ryukyu Air Commuter';

  return {
    code: code || name.toUpperCase(),
    name,
  };
}

function extractFlightNumber(text?: unknown): string {
  if (!text) return '';
  const m = String(text)
    .toUpperCase()
    .match(/\b(RAC|[A-Z]{2}|[0-9][A-Z]|[A-Z][0-9])\s*-?\s*(\d{1,4})\b/);
  return m ? `${m[1]}${m[2]}` : '';
}

function normalizeFlightDigits(flightNumber?: string | null): string {
  const m = String(flightNumber || '').toUpperCase().match(/\d+/);
  return m ? m[0].replace(/^0+/, '') || '0' : '';
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return 0;
  }
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function parseIsoDate(raw: unknown): string | null {
  if (!raw) return null;
  const m = String(raw).match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

function parseTimeHHMM(raw: unknown): string | null {
  if (!raw) return null;
  const s = String(raw).trim();
  const iso = s.match(/T(\d{2}:\d{2})/);
  if (iso) return iso[1];
  const dt = s.match(/\b(\d{2}:\d{2})/);
  return dt ? dt[1] : null;
}

function diffDays(startIso: string, endIso: string): number {
  if (!startIso || !endIso) return 0;
  const a = Date.parse(`${startIso}T00:00:00Z`);
  const b = Date.parse(`${endIso}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

const tzFormatterCache = new Map<string, Intl.DateTimeFormat>();
function getTzOffsetMinutes(utcMs: number, timeZone: string): number {
  let fmt = tzFormatterCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    tzFormatterCache.set(timeZone, fmt);
  }
  const parts = fmt.formatToParts(new Date(utcMs));
  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  const localAsUtc = Date.UTC(
    map.year,
    map.month - 1,
    map.day,
    hour,
    map.minute,
    map.second
  );
  return (localAsUtc - utcMs) / 60000;
}

function localDateTimeToUtcMs(dateIso: string, timeHHMM: string, timeZone: string): number | null {
  if (!dateIso || !timeHHMM) return null;
  const dm = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const tm = timeHHMM.match(/^(\d{1,2}):(\d{2})/);
  if (!dm || !tm) return null;

  const naiveUtc = Date.UTC(
    Number(dm[1]),
    Number(dm[2]) - 1,
    Number(dm[3]),
    Number(tm[1]),
    Number(tm[2]),
    0
  );
  try {
    const off1 = getTzOffsetMinutes(naiveUtc, timeZone);
    const guess1 = naiveUtc - off1 * 60000;
    const off2 = getTzOffsetMinutes(guess1, timeZone);
    return naiveUtc - off2 * 60000;
  } catch {
    return null;
  }
}

function estimateFlightDurationMin(distanceKm: number): number {
  if (!distanceKm || distanceKm <= 0) return 60;
  return Math.max(30, Math.round((distanceKm / 780) * 60 + 35));
}

export function computeFlightDuration({
  depDate,
  depTime,
  depTz,
  depLat,
  depLng,
  arrDate,
  arrTime,
  arrTz,
  arrLat,
  arrLng,
  distanceKm,
}: {
  depDate: string | null;
  depTime: string | null;
  depTz?: string | null;
  depLat: number;
  depLng: number;
  arrDate: string | null;
  arrTime: string | null;
  arrTz?: string | null;
  arrLat: number;
  arrLng: number;
  distanceKm: number;
}): number {
  const est = estimateFlightDurationMin(distanceKm);
  if (!depDate || !depTime || !arrTime) return est;

  const resolvedDepTz = depTz || zoneFromLocation(depLat, depLng).zone;
  const resolvedArrTz = arrTz || zoneFromLocation(arrLat, arrLng).zone;
  const effectiveArrDate = arrDate || depDate;

  const depUtc = localDateTimeToUtcMs(depDate, depTime, resolvedDepTz);
  let arrUtc = localDateTimeToUtcMs(effectiveArrDate, arrTime, resolvedArrTz);
  if (depUtc == null || arrUtc == null) return est;

  if (arrUtc <= depUtc && !arrDate) {
    arrUtc += 86400000;
  }
  let mins = Math.round((arrUtc - depUtc) / 60000);
  if (mins <= 0 && effectiveArrDate === depDate) {
    mins += 1440;
  }
  if (mins <= 15 || mins > 1200) return est;
  if (distanceKm > 50 && (mins < est * 0.4 || mins > est * 3.0)) return est;
  return mins;
}

function isImportedTitle(title?: unknown): boolean {
  return /\(imported\)\s*$/i.test(String(title || '').trim());
}

function cleanPlaceTitle(title?: unknown): string {
  if (!title) return '';
  return String(title)
    .replace(/^(check-?in\s+(?:at|to)\s+|stay\s+(?:at|in)\s+|hotel:\s*)/i, '')
    .trim();
}

function airportCityLabel(name?: unknown, code?: string): string {
  if (!name) return code || '';
  const cleaned = String(name)
    .replace(/\s*\([A-Z]{3}\)\s*$/i, '')
    .replace(/\s*(International|Intl\.?|Airport)\b/gi, '')
    .trim();
  return cleaned || code || '';
}

function buildFlightLegs(
  res: Reservation & Record<string, any>,
  trip: Trip | null,
  daysMap?: Map<number, Day> | null
): FlightLegRecord[] {
  const meta = parseMetadata(res.metadata);
  const endpoints = Array.isArray(res.endpoints)
    ? [...(res.endpoints as Array<Record<string, any>>)].sort(
        (a, b) => (Number(a.sequence) || 0) - (Number(b.sequence) || 0)
      )
    : [];

  if (endpoints.length < 2) return [];

  const metaLegs: Array<Record<string, any>> = Array.isArray(meta.legs) ? meta.legs : [];
  const legs: FlightLegRecord[] = [];

  for (let i = 0; i < endpoints.length - 1; i++) {
    const dep = endpoints[i];
    const arr = endpoints[i + 1];
    const depLat = Number(dep.lat);
    const depLng = Number(dep.lng);
    const arrLat = Number(arr.lat);
    const arrLng = Number(arr.lng);

    if (
      !Number.isFinite(depLat) ||
      !Number.isFinite(depLng) ||
      !Number.isFinite(arrLat) ||
      !Number.isFinite(arrLng)
    ) {
      continue;
    }

    const fromCode = String(dep.code || '').trim().toUpperCase() || airportCityLabel(dep.name, 'DEP');
    const toCode = String(arr.code || '').trim().toUpperCase() || airportCityLabel(arr.name, 'ARR');

    const matchingMetaLeg =
      metaLegs.find(
        (l) =>
          String(l.from || '').toUpperCase() === fromCode &&
          String(l.to || '').toUpperCase() === toCode
      ) ||
      (metaLegs.length === endpoints.length - 1 ? metaLegs[i] : null);

    const depDayDate =
      matchingMetaLeg?.dep_day_id != null && daysMap
        ? daysMap.get(Number(matchingMetaLeg.dep_day_id))?.date
        : null;
    const arrDayDate =
      matchingMetaLeg?.arr_day_id != null && daysMap
        ? daysMap.get(Number(matchingMetaLeg.arr_day_id))?.date
        : null;

    const depDate =
      parseIsoDate(depDayDate) ||
      parseIsoDate(dep.local_date) ||
      (i === 0 ? parseIsoDate(res.reservation_time) : null) ||
      parseIsoDate(trip?.start_date);
    if (!depDate) continue;

    const arrDate =
      parseIsoDate(arrDayDate) ||
      parseIsoDate(arr.local_date) ||
      (i === endpoints.length - 2 ? parseIsoDate(res.reservation_end_time) : null) ||
      depDate;

    const depTime =
      parseTimeHHMM(matchingMetaLeg?.dep_time) ||
      parseTimeHHMM(dep.local_time) ||
      (i === 0 ? parseTimeHHMM(res.reservation_time) : null);

    const arrTime =
      parseTimeHHMM(matchingMetaLeg?.arr_time) ||
      (endpoints.length === 2 || i === endpoints.length - 2
        ? parseTimeHHMM(arr.local_time) || parseTimeHHMM(res.reservation_end_time)
        : null);

    const legFnRaw =
      matchingMetaLeg?.flight_number ||
      (i === 0 ? meta.flight_number : '') ||
      extractFlightNumber(res.title);
    const flightNumber = String(legFnRaw || '').replace(/\s+/g, '').toUpperCase();

    const metaAirline = matchingMetaLeg?.airline || meta.airline;
    const metaAirlineCode = matchingMetaLeg?.airline_code || (i === 0 ? meta.airline_code : '');
    const airlineInfo = normalizeAirlineCode(flightNumber, metaAirlineCode, metaAirline);

    const distanceKm = Math.round(haversineKm(depLat, depLng, arrLat, arrLng));
    const durationMin = computeFlightDuration({
      depDate,
      depTime,
      depTz: dep.timezone || (i === 0 ? meta.departure_timezone : null),
      depLat,
      depLng,
      arrDate,
      arrTime,
      arrTz: arr.timezone || (i === endpoints.length - 2 ? meta.arrival_timezone : null),
      arrLat,
      arrLng,
      distanceKm,
    });

    const fromCountry = resolveCountryCode({ lat: depLat, lng: depLng, address: String(dep.name || '') });
    const toCountry = resolveCountryCode({ lat: arrLat, lng: arrLng, address: String(arr.name || '') });

    legs.push({
      id: endpoints.length > 2 ? `${res.id}:${i}` : String(res.id),
      reservationId: res.id,
      tripId: res.trip_id,
      tripTitle: trip?.title || '',
      isArchived: Boolean(trip?.is_archived),
      isImportedTrip: isImportedTitle(trip?.title),
      isAirtrail: res.external_source === 'airtrail',
      status: String(res.status || 'confirmed'),
      date: depDate,
      year: Number(depDate.slice(0, 4)),
      depTime: depTime || '',
      flightNumber,
      flightDigits: normalizeFlightDigits(flightNumber),
      airlineCode: airlineInfo.code,
      airlineName: airlineInfo.name,
      fromCode,
      fromName: airportCityLabel(dep.name, fromCode),
      fromLat: depLat,
      fromLng: depLng,
      fromCountry,
      toCode,
      toName: airportCityLabel(arr.name, toCode),
      toLat: arrLat,
      toLng: arrLng,
      toCountry,
      distanceKm,
      durationMin,
    });
  }

  return legs;
}

function flightPriority(f: FlightLegRecord): number {
  let score = 0;
  if (f.isAirtrail) score += 100;
  if (f.status === 'confirmed') score += 40;
  if (!f.isImportedTrip) score += 20;
  if (f.flightNumber) score += 10;
  if (f.depTime) score += 5;
  return score;
}

function flightsAreDuplicates(a: FlightLegRecord, b: FlightLegRecord): boolean {
  if (a.fromCode !== b.fromCode || a.toCode !== b.toCode) return false;
  const dayGap = Math.abs(diffDays(a.date, b.date));
  if (dayGap === 0) {
    if (a.flightNumber && b.flightNumber && a.flightNumber === b.flightNumber) return true;
    if (!a.flightNumber || !b.flightNumber) return true;
    if (a.isImportedTrip !== b.isImportedTrip) return true;
    if (a.flightDigits && a.flightDigits === b.flightDigits) return true;
  } else if (dayGap === 1 && a.isImportedTrip !== b.isImportedTrip) {
    if (a.flightDigits && b.flightDigits && a.flightDigits === b.flightDigits) return true;
  }
  return false;
}

/** Extract normalized flight leg records from TREK reservations and deduplicate twin trips. */
export function collectFlights(
  reservations: Array<Reservation & Record<string, any>>,
  tripsInput: Map<number, Trip> | Trip[] | Record<string, Trip>,
  actingUserId?: number | null,
  daysByTrip?: Map<number, Map<number, Day>> | null
): FlightLegRecord[] {
  const tripsMap: Map<number, Trip> =
    tripsInput instanceof Map
      ? tripsInput
      : new Map(
          Array.isArray(tripsInput)
            ? tripsInput.map((t) => [t.id, t])
            : Object.entries(tripsInput || {}).map(([k, v]) => [Number(k), v])
        );

  const rawLegs: FlightLegRecord[] = [];
  for (const res of reservations || []) {
    if (!res || res.type !== 'flight') continue;
    if (String(res.status || '').toLowerCase() === 'cancelled') continue;

    if (Array.isArray(res.travelers) && res.travelers.length > 0 && actingUserId != null) {
      const uid = Number(actingUserId);
      const hasUser = (res.travelers as any[]).some((t) => {
        if (typeof t === 'number' || typeof t === 'string') return Number(t) === uid;
        return Number(t?.user_id ?? t?.id) === uid;
      });
      if (!hasUser) continue;
    }

    const trip = (res.trip_id != null ? tripsMap.get(res.trip_id) : null) || null;
    const daysMap = daysByTrip instanceof Map && res.trip_id != null ? daysByTrip.get(res.trip_id) : null;
    rawLegs.push(...buildFlightLegs(res, trip, daysMap));
  }

  rawLegs.sort((a, b) => {
    const pDiff = flightPriority(b) - flightPriority(a);
    if (pDiff !== 0) return pDiff;
    return a.date.localeCompare(b.date);
  });

  const kept: FlightLegRecord[] = [];
  for (const leg of rawLegs) {
    if (kept.some((existing) => flightsAreDuplicates(existing, leg))) {
      continue;
    }
    kept.push(leg);
  }

  kept.sort((a, b) => {
    const dc = a.date.localeCompare(b.date);
    if (dc !== 0) return dc;
    return (a.depTime || '').localeCompare(b.depTime || '');
  });

  return kept;
}

function medianCoord(places: Array<Place & Record<string, any>>, field: 'lat' | 'lng'): number | null {
  const vals = (places || [])
    .map((p) => Number(p?.[field]))
    .filter((v) => Number.isFinite(v))
    .sort((a, b) => a - b);
  if (vals.length === 0) return null;
  return vals[Math.floor(vals.length / 2)];
}

function normalizePlaceKey(propertyName: string, city: string, countryCode: string): string {
  return `${propertyName || ''}|${city || countryCode || ''}`
    .toLowerCase()
    .replace(/[^a-z0-9|]/g, '');
}

function buildAccMap(accommodations: Array<Record<string, any>>): Array<Record<string, any>> {
  const byId = new Map<number, Record<string, any>>();
  for (const row of accommodations || []) {
    if (!row || row.id == null) continue;
    const existing = byId.get(row.id);
    if (!existing) {
      byId.set(row.id, {
        ...row,
        reservation_titles: row.reservation_title ? [row.reservation_title] : [],
      });
    } else {
      if (row.reservation_title && !existing.reservation_titles.includes(row.reservation_title)) {
        existing.reservation_titles.push(row.reservation_title);
      }
      if (!existing.place_name && row.place_name) existing.place_name = row.place_name;
      if (!existing.place_address && row.place_address) existing.place_address = row.place_address;
      if (existing.place_lat == null && row.place_lat != null) existing.place_lat = row.place_lat;
      if (existing.place_lng == null && row.place_lng != null) existing.place_lng = row.place_lng;
    }
  }
  return Array.from(byId.values());
}

/** Extract normalized hotel/accommodation stay records from TREK trips and deduplicate twin trips. */
export function collectStays(
  trips: Trip[],
  accommodationsByTrip: Map<number, any[]> | Record<number, any[]>,
  daysByTrip: Map<number, Map<number, Day> | Day[]> | Record<number, Day[]>,
  placesByTrip: Map<number, Array<Place & Record<string, any>>> | Record<number, Array<Place & Record<string, any>>>,
  reservations: Array<Reservation & Record<string, any>>
): StayRecord[] {
  const resByAccId = new Map<number, Array<Reservation & Record<string, any>>>();
  const resByTripId = new Map<number, Array<Reservation & Record<string, any>>>();

  for (const r of reservations || []) {
    if (!r) continue;
    if (r.accommodation_id != null && r.accommodation_id !== '') {
      const aid = Math.trunc(Number(r.accommodation_id));
      if (Number.isFinite(aid)) {
        if (!resByAccId.has(aid)) resByAccId.set(aid, []);
        resByAccId.get(aid)!.push(r);
      }
    }
    if (r.trip_id != null) {
      if (!resByTripId.has(r.trip_id)) resByTripId.set(r.trip_id, []);
      resByTripId.get(r.trip_id)!.push(r);
    }
  }

  const rawStays: StayRecord[] = [];

  for (const trip of trips || []) {
    if (!trip) continue;
    const rawAccs =
      accommodationsByTrip instanceof Map
        ? accommodationsByTrip.get(trip.id)
        : accommodationsByTrip?.[trip.id];
    const accs = buildAccMap(rawAccs || []);
    if (accs.length === 0) continue;

    const days =
      (daysByTrip instanceof Map ? daysByTrip.get(trip.id) : daysByTrip?.[trip.id]) || [];
    const dayById: Map<number, Day> =
      days instanceof Map ? days : new Map(days.map((d) => [d.id, d]));

    const places =
      (placesByTrip instanceof Map ? placesByTrip.get(trip.id) : placesByTrip?.[trip.id]) || [];
    const placeById = new Map(places.map((p) => [p.id, p]));
    const tripRes = resByTripId.get(trip.id) || [];

    for (const acc of accs) {
      if (acc.notes && /abandoned/i.test(String(acc.notes))) continue;

      const linkedRes = [...(resByAccId.get(acc.id) || [])];
      if (linkedRes.length === 0) {
        const matchHotel = tripRes.find(
          (r) =>
            r.type === 'hotel' &&
            ((acc.start_day_id && (r.day_id === acc.start_day_id || r.end_day_id === acc.end_day_id)) ||
              (acc.reservation_titles && acc.reservation_titles.includes(r.title)))
        );
        if (matchHotel) linkedRes.push(matchHotel);
      }

      if (
        linkedRes.length > 0 &&
        linkedRes.every((r) => String(r.status || '').toLowerCase() === 'cancelled')
      ) {
        continue;
      }

      const startDay = acc.start_day_id != null ? dayById.get(acc.start_day_id) : null;
      const endDay = acc.end_day_id != null ? dayById.get(acc.end_day_id) : null;
      const startDate = parseIsoDate(startDay?.date) || parseIsoDate(acc.check_in);
      const endDate =
        parseIsoDate(endDay?.date) || parseIsoDate(acc.check_out) || parseIsoDate(acc.check_in_end);

      if (!startDate) continue;
      if (acc.start_day_id != null && acc.end_day_id != null && acc.start_day_id === acc.end_day_id) {
        continue;
      }
      const nights = endDate ? diffDays(startDate, endDate) : 1;
      if (nights <= 0) continue;

      const linkedPlace = (acc.place_id != null ? placeById.get(acc.place_id) : null) as
        | (Place & Record<string, any>)
        | null;
      let placeName = String(acc.place_name || linkedPlace?.name || '');
      let address = String(acc.place_address || linkedPlace?.address || '');
      let lat = acc.place_lat ?? linkedPlace?.lat ?? null;
      let lng = acc.place_lng ?? linkedPlace?.lng ?? null;

      const resLocation = String(linkedRes.find((r) => r.location)?.location || '');
      if (!address && resLocation) address = resLocation;

      const resTitleRaw =
        linkedRes.find((r) => r.title)?.title || acc.reservation_titles?.[0] || '';
      const resTitle = cleanPlaceTitle(resTitleRaw);

      if ((lat == null || lng == null) && (placeName || resTitle || address)) {
        const needle = (placeName || resTitle || '').toLowerCase();
        const matchedPlace = places.find((p) => {
          const pn = String(p.name || '').toLowerCase();
          return pn && needle && (pn === needle || pn.includes(needle) || needle.includes(pn));
        });
        if (matchedPlace) {
          lat = matchedPlace.lat;
          lng = matchedPlace.lng;
          if (!address && matchedPlace.address) address = String(matchedPlace.address);
          if (!placeName && matchedPlace.name) placeName = String(matchedPlace.name);
        }
      }

      if (lat == null || lng == null) {
        lat = medianCoord(places, 'lat');
        lng = medianCoord(places, 'lng');
      }

      const numLat = lat != null ? Number(lat) : null;
      const numLng = lng != null ? Number(lng) : null;

      const countryCode =
        resolveCountryCode({
          lat: numLat,
          lng: numLng,
          address: address || placeName || resTitle || trip.title,
        }) || '';

      const city = extractCity(address || resLocation, placeName || resTitle) || '';

      const cityLower = city.toLowerCase();
      const placeLower = placeName.trim().toLowerCase();
      const propertyName =
        resTitle && (!placeLower || (cityLower && placeLower === cityLower))
          ? resTitle
          : placeName || resTitle || city || trip.title || 'Stay';

      const placeKey = normalizePlaceKey(propertyName, city, countryCode);

      rawStays.push({
        id: String(acc.id),
        tripId: trip.id,
        tripTitle: trip.title || '',
        isArchived: Boolean(trip.is_archived),
        isImportedTrip: isImportedTitle(trip.title),
        confirmation: acc.confirmation ? String(acc.confirmation).trim() : '',
        startDate,
        endDate: endDate || startDate,
        year: Number(startDate.slice(0, 4)),
        nights,
        propertyName,
        placeKey,
        city,
        address,
        countryCode,
        countryName: COUNTRY_NAMES[countryCode] || countryCode,
        lat: numLat != null && Number.isFinite(numLat) ? numLat : null,
        lng: numLng != null && Number.isFinite(numLng) ? numLng : null,
      });
    }
  }

  rawStays.sort((a, b) => {
    if (a.isImportedTrip !== b.isImportedTrip) return a.isImportedTrip ? 1 : -1;
    if (Boolean(a.lat != null) !== Boolean(b.lat != null)) return a.lat != null ? -1 : 1;
    const sc = a.startDate.localeCompare(b.startDate);
    if (sc !== 0) return sc;
    return b.nights - a.nights;
  });

  const kept: StayRecord[] = [];
  for (const s of rawStays) {
    const isDup = kept.some((k) => {
      if (k.confirmation && s.confirmation && k.confirmation === s.confirmation) {
        return true;
      }
      if (Math.abs(diffDays(k.startDate, s.startDate)) <= 1 && k.countryCode === s.countryCode) {
        if (k.placeKey && s.placeKey && k.placeKey === s.placeKey) return true;
        if (k.city && s.city && k.city.toLowerCase() === s.city.toLowerCase()) return true;
        if (k.isImportedTrip !== s.isImportedTrip) return true;
      }
      return false;
    });
    if (!isDup) kept.push(s);
  }

  kept.sort((a, b) => a.startDate.localeCompare(b.startDate));
  return kept;
}

export function formatAirDurationParts(totalMin: number): AirDurationFormatted {
  const safeMin = Number.isFinite(totalMin) && totalMin > 0 ? totalMin : 0;
  const totalHours = Math.round(safeMin / 60);
  const daysAloft = (safeMin / 1440).toFixed(1).replace(/\.0$/, '');

  if (safeMin <= 0) {
    return {
      tokens: [{ num: '0', unit: 'h' }],
      text: '0h',
      totalHours: 0,
      daysAloft: '0',
    };
  }

  if (totalHours >= 24) {
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    const tokens: DurationToken[] =
      hours > 0
        ? [
            { num: String(days), unit: 'd' },
            { num: String(hours), unit: 'h' },
          ]
        : [{ num: String(days), unit: 'd' }];
    return {
      tokens,
      text: tokens.map((t) => `${t.num}${t.unit}`).join(' '),
      totalHours,
      daysAloft,
    };
  }

  const roundedMin = Math.round(safeMin);
  const h = Math.floor(roundedMin / 60);
  const m = roundedMin % 60;
  const tokens: DurationToken[] =
    h > 0 && m > 0
      ? [
          { num: String(h), unit: 'h' },
          { num: String(m), unit: 'm' },
        ]
      : h > 0
        ? [{ num: String(h), unit: 'h' }]
        : [{ num: String(Math.max(1, m)), unit: 'm' }];

  return {
    tokens,
    text: tokens.map((t) => `${t.num}${t.unit}`).join(' '),
    totalHours,
    daysAloft,
  };
}

function formatDurationHours(totalMin: number): string {
  const hours = totalMin / 60;
  if (hours >= 100) return `${Math.round(hours)}h`;
  return `${hours.toFixed(1).replace(/\.0$/, '')}h`;
}

function todayIsoLocal(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export type TripStatusFilter = 'all' | 'completed' | 'upcoming';

/** Anything starting today or earlier counts as completed. */
function matchesStatus(date: string, today: string, status: TripStatusFilter): boolean {
  if (status === 'completed') return date <= today;
  if (status === 'upcoming') return date > today;
  return true;
}

/** Filter flights & stays and compute summary stats for Flights, Hotels, and Both views. */
export function computeStats({
  flights = [],
  stays = [],
  year = 'all',
  status = 'all',
  ignoreArchived = true,
  today = todayIsoLocal(),
  distanceUnit = 'km',
  homeAirport = '',
}: {
  flights?: FlightLegRecord[];
  stays?: StayRecord[];
  year?: string | number;
  status?: TripStatusFilter;
  ignoreArchived?: boolean;
  today?: string;
  distanceUnit?: string;
  homeAirport?: string;
} = {}) {
  const yearNum = year !== 'all' && year !== 'All Time' ? Number(year) : null;

  const filteredFlights = (flights || []).filter((f) => {
    if (ignoreArchived && f.isArchived) return false;
    if (!matchesStatus(f.date, today, status)) return false;
    if (yearNum && f.year !== yearNum) return false;
    return true;
  });

  const filteredStays = (stays || []).filter((s) => {
    if (ignoreArchived && s.isArchived) return false;
    if (!matchesStatus(s.startDate, today, status)) return false;
    if (yearNum && s.year !== yearNum) return false;
    return true;
  });

  const distanceKm = filteredFlights.reduce((acc, f) => acc + (f.distanceKm || 0), 0);
  const useMiles = String(distanceUnit || '').toLowerCase() === 'mi';
  const distanceVal = useMiles ? Math.round(distanceKm * 0.621371) : distanceKm;
  const distanceDisplay = `${distanceVal.toLocaleString('en-US')} ${useMiles ? 'mi' : 'km'}`;

  const durationMin = filteredFlights.reduce((acc, f) => acc + (f.durationMin || 0), 0);
  const airDuration = formatAirDurationParts(durationMin);
  const hoursDisplay = formatDurationHours(durationMin);

  const airportMap = new Map<
    string,
    { code: string; name: string; lat: number; lng: number; country: string | null }
  >();
  const airlineMap = new Map<string, { code: string; name: string; count: number }>();
  const flightCountryCounts = new Map<string, number>();
  const routeMap = new Map<
    string,
    {
      fromCode: string;
      toCode: string;
      fromLat: number;
      fromLng: number;
      toLat: number;
      toLng: number;
      count: number;
    }
  >();

  for (const f of filteredFlights) {
    if (f.fromCode) {
      airportMap.set(f.fromCode, {
        code: f.fromCode,
        name: f.fromName,
        lat: f.fromLat,
        lng: f.fromLng,
        country: f.fromCountry,
      });
    }
    if (f.toCode) {
      airportMap.set(f.toCode, {
        code: f.toCode,
        name: f.toName,
        lat: f.toLat,
        lng: f.toLng,
        country: f.toCountry,
      });
    }
    if (f.airlineCode) {
      const prev = airlineMap.get(f.airlineCode) || {
        code: f.airlineCode,
        name: f.airlineName,
        count: 0,
      };
      prev.count += 1;
      airlineMap.set(f.airlineCode, prev);
    }
    if (f.fromCountry) {
      flightCountryCounts.set(f.fromCountry, (flightCountryCounts.get(f.fromCountry) || 0) + 1);
    }
    if (f.toCountry) {
      flightCountryCounts.set(f.toCountry, (flightCountryCounts.get(f.toCountry) || 0) + 1);
    }
    const rKey = [f.fromCode, f.toCode].sort().join('-');
    const rPrev = routeMap.get(rKey);
    if (!rPrev) {
      routeMap.set(rKey, {
        fromCode: f.fromCode,
        toCode: f.toCode,
        fromLat: f.fromLat,
        fromLng: f.fromLng,
        toLat: f.toLat,
        toLng: f.toLng,
        count: 1,
      });
    } else {
      rPrev.count += 1;
    }
  }

  const flightCountries = Array.from(flightCountryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([code]) => code);

  const rawWorldPct = (flightCountries.length / WORLD_COUNTRIES_TOTAL) * 100;
  const worldPct =
    flightCountries.length === 0
      ? 0
      : rawWorldPct < 1
        ? Number(rawWorldPct.toFixed(1))
        : Math.round(rawWorldPct);

  const nightsCount = filteredStays.reduce((acc, s) => acc + (s.nights || 0), 0);
  const placeSet = new Set<string>();
  const citySet = new Set<string>();
  const stayCountryCounts = new Map<string, number>();
  const markerMap = new Map<
    string,
    { lat: number; lng: number; label: string; country: string; nights: number }
  >();

  for (const s of filteredStays) {
    if (s.placeKey) placeSet.add(s.placeKey);
    if (s.city) citySet.add(`${s.city.toLowerCase()}|${s.countryCode}`);
    if (s.countryCode) {
      stayCountryCounts.set(s.countryCode, (stayCountryCounts.get(s.countryCode) || 0) + (s.nights || 1));
    }
    if (s.lat != null && s.lng != null) {
      const mKey = `${s.lat.toFixed(2)},${s.lng.toFixed(2)}`;
      const existing = markerMap.get(mKey);
      if (!existing) {
        markerMap.set(mKey, {
          lat: s.lat,
          lng: s.lng,
          label: s.city || s.propertyName,
          country: s.countryCode,
          nights: s.nights,
        });
      } else {
        existing.nights += s.nights;
      }
    }
  }

  const stayCountries = Array.from(stayCountryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([code]) => code);

  const weeksAway = (nightsCount / 7).toFixed(1).replace(/\.0$/, '');
  const allCountries = Array.from(new Set([...flightCountries, ...stayCountries]));

  return {
    homeAirport: homeAirport || '',
    flights: filteredFlights,
    stays: filteredStays,
    flightStats: {
      flightsCount: filteredFlights.length,
      distanceKm,
      distanceVal,
      distanceDisplay,
      distanceUnit: useMiles ? 'mi' : 'km',
      airportsCount: airportMap.size,
      airports: Array.from(airportMap.values()),
      durationMin,
      hoursDisplay,
      airDuration,
      airlinesCount: airlineMap.size,
      airlines: Array.from(airlineMap.values()),
      countriesCount: flightCountries.length,
      countries: flightCountries,
      worldPct,
      routes: Array.from(routeMap.values()),
    },
    hotelStats: {
      nightsCount,
      placesCount: placeSet.size,
      staysCount: filteredStays.length,
      citiesCount: citySet.size,
      countriesCount: stayCountries.length,
      countries: stayCountries,
      weeksAway,
      markers: Array.from(markerMap.values()),
    },
    combinedCountries: allCountries,
  };
}

import { definePlugin, type Day, type Place, type PluginContext, type Trip } from 'trek-plugin-sdk';
import { collectFlights, collectStays, type FlightLegRecord } from './passport-data';

const TRIP_CACHE_SQL = `
CREATE TABLE IF NOT EXISTS trip_cache (
  trip_id INTEGER PRIMARY KEY,
  updated_at TEXT,
  payload TEXT NOT NULL
)`;

const TRIP_FETCH_CONCURRENCY = 3;
const INITIAL_BURST_TRIPS = 8;
const PACED_TRIP_DELAY_MS = 160;

interface CachedTripRow {
  trip_id: number;
  updated_at?: string | null;
  payload: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function fetchTripBundles(trips: Trip[], ctx: PluginContext) {
  let cachedRows: CachedTripRow[] = [];
  try {
    cachedRows = await ctx.db.query<CachedTripRow>(
      'SELECT trip_id, updated_at, payload FROM trip_cache'
    );
  } catch {
    cachedRows = [];
  }

  const cacheById = new Map<number, CachedTripRow>();
  for (const row of cachedRows || []) {
    if (row && row.trip_id != null && typeof row.payload === 'string') {
      cacheById.set(Number(row.trip_id), row);
    }
  }

  const accommodationsByTrip = new Map<number, any[]>();
  const daysByTrip = new Map<number, Map<number, Day>>();
  const placesByTrip = new Map<number, Place[]>();
  const misses: Array<{ trip: Trip; versionKey: string }> = [];

  for (const trip of trips || []) {
    if (!trip || trip.id == null) continue;
    const versionKey = String(trip.updated_at ?? trip.end_date ?? '');
    const hit = cacheById.get(Number(trip.id));
    if (hit && versionKey !== '' && hit.updated_at === versionKey) {
      try {
        const parsed = JSON.parse(hit.payload) as {
          accommodations?: any[];
          days?: Day[];
          places?: Place[];
        };
        accommodationsByTrip.set(trip.id, parsed.accommodations || []);
        daysByTrip.set(
          trip.id,
          new Map((parsed.days || []).map((d) => [d.id, d]))
        );
        placesByTrip.set(trip.id, parsed.places || []);
        continue;
      } catch {
        // Re-fetch corrupt cache entry
      }
    }
    misses.push({ trip, versionKey });
  }

  let nextIdx = 0;
  let fetchedCount = 0;

  async function worker(): Promise<void> {
    while (nextIdx < misses.length) {
      const idx = nextIdx++;
      const { trip, versionKey } = misses[idx];
      if (fetchedCount >= INITIAL_BURST_TRIPS) {
        await sleep(PACED_TRIP_DELAY_MS);
      }
      fetchedCount++;

      const [accommodations, days, places] = await Promise.all([
        ctx.trips.getAccommodations(trip.id),
        ctx.trips.getDays(trip.id),
        ctx.trips.getPlaces(trip.id),
      ]);

      const accList = Array.isArray(accommodations) ? accommodations : [];
      const dayList = Array.isArray(days) ? days : [];
      const placeList = Array.isArray(places) ? places : [];

      accommodationsByTrip.set(trip.id, accList);
      daysByTrip.set(trip.id, new Map(dayList.map((d) => [d.id, d])));
      placesByTrip.set(trip.id, placeList);

      if (versionKey !== '') {
        try {
          await ctx.db.exec(
            'INSERT OR REPLACE INTO trip_cache (trip_id, updated_at, payload) VALUES (?, ?, ?)',
            trip.id,
            versionKey,
            JSON.stringify({
              accommodations: accList,
              days: dayList,
              places: placeList,
            })
          );
        } catch {
          // Non-fatal if cache write fails or runs against read-only mock db
        }
      }
    }
  }

  const workerCount = Math.min(TRIP_FETCH_CONCURRENCY, misses.length);
  if (workerCount > 0) {
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
  }

  return { accommodationsByTrip, daysByTrip, placesByTrip };
}

function deriveHomeAirport(flights: FlightLegRecord[], configuredHome: unknown): string {
  const manual = String(configuredHome || '').trim().toUpperCase();
  if (/^[A-Z]{3}$/.test(manual)) return manual;
  if (!flights || flights.length === 0) return '';

  const counts = new Map<string, number>();
  for (const f of flights) {
    if (f.fromCode) counts.set(f.fromCode, (counts.get(f.fromCode) || 0) + 1);
    if (f.toCode) counts.set(f.toCode, (counts.get(f.toCode) || 0) + 1);
  }
  let bestCode = '';
  let bestCount = -1;
  for (const [code, count] of counts.entries()) {
    if (count > bestCount) {
      bestCode = code;
      bestCount = count;
    }
  }
  return bestCode;
}

const plugin = definePlugin({
  async onLoad(ctx) {
    await ctx.db.migrate('001_trip_cache', TRIP_CACHE_SQL);
  },

  routes: [
    {
      method: 'GET',
      path: '/data',
      auth: true,
      async handler(req, ctx) {
        const [trips, reservations, holderNameSetting, homeAirportSetting, distanceUnitSetting] =
          await Promise.all([
            ctx.trips.listMine(),
            ctx.reservations.listMine(),
            ctx.settings.get('holder_name').catch(() => undefined),
            ctx.settings.get('home_airport').catch(() => undefined),
            ctx.settings.get('distance_unit').catch(() => undefined),
          ]);

        const tripList = Array.isArray(trips) ? trips : [];
        const resList = Array.isArray(reservations) ? reservations : [];
        const tripsMap = new Map(tripList.map((t) => [t.id, t]));

        const { accommodationsByTrip, daysByTrip, placesByTrip } = await fetchTripBundles(
          tripList,
          ctx
        );

        const actingUserId = req.user?.id ?? null;
        const flights = collectFlights(resList, tripsMap, actingUserId, daysByTrip);
        const stays = collectStays(
          tripList,
          accommodationsByTrip,
          daysByTrip,
          placesByTrip,
          resList
        );

        const yearSet = new Set<number>();
        for (const f of flights) {
          if (Number.isFinite(f.year)) yearSet.add(f.year);
        }
        for (const s of stays) {
          if (Number.isFinite(s.year)) yearSet.add(s.year);
        }
        const years = Array.from(yearSet).sort((a, b) => b - a);

        const hasCustomHolderName = Boolean(String(holderNameSetting || '').trim());
        const holderName = String(
          holderNameSetting || req.user?.username || 'Traveler'
        ).trim();
        const homeAirport = deriveHomeAirport(flights, homeAirportSetting);
        const distanceUnit =
          distanceUnitSetting === 'mi' || distanceUnitSetting === 'km'
            ? distanceUnitSetting
            : 'auto';

        return {
          status: 200,
          body: {
            user: req.user || null,
            settings: {
              holderName,
              hasCustomHolderName,
              homeAirport,
              distanceUnit,
            },
            flights,
            stays,
            years,
            today: todayIso(),
          },
        };
      },
    },
  ],
});

export = plugin;

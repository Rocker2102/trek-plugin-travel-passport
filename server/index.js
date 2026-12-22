"use strict";
const trek_plugin_sdk_1 = require("trek-plugin-sdk");
const passport_data_1 = require("./passport-data");
const TRIP_CACHE_SQL = `
CREATE TABLE IF NOT EXISTS trip_cache (
  trip_id INTEGER PRIMARY KEY,
  updated_at TEXT,
  payload TEXT NOT NULL
)`;
const TRIP_FETCH_CONCURRENCY = 3;
// TREK refuses ctx.* calls beyond a burst of 60, then 20 a second. Stay under both.
const CALL_BURST = 40;
const CALLS_PER_SECOND = 16;
// TREK's browser side gives up after 8 seconds, so a request stops fetching trips well before.
const FETCH_BUDGET_MS = 4500;
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
let callTokens = CALL_BURST;
let callTokensAt = Date.now();
/** Waits until this many host calls fit within the rate limit. Shared by all requests. */
async function reserveCalls(count) {
    const now = Date.now();
    callTokens = Math.min(CALL_BURST, callTokens + ((now - callTokensAt) / 1000) * CALLS_PER_SECOND);
    callTokensAt = now;
    callTokens -= count;
    if (callTokens < 0)
        await sleep((-callTokens / CALLS_PER_SECOND) * 1000);
}
/** Runs a host call, waiting and trying again if TREK still says it came too fast. */
async function retryIfThrottled(call) {
    for (let attempt = 1;; attempt++) {
        try {
            return await call();
        }
        catch (err) {
            if (attempt >= 4 || !/rate limit/i.test(String(err?.message)))
                throw err;
            await sleep(400 * attempt);
        }
    }
}
function todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}
async function fetchTripBundles(trips, ctx) {
    let cachedRows = [];
    try {
        cachedRows = await ctx.db.query('SELECT trip_id, updated_at, payload FROM trip_cache');
    }
    catch {
        cachedRows = [];
    }
    const cacheById = new Map();
    for (const row of cachedRows || []) {
        if (row && row.trip_id != null && typeof row.payload === 'string') {
            cacheById.set(Number(row.trip_id), row);
        }
    }
    const accommodationsByTrip = new Map();
    const daysByTrip = new Map();
    const placesByTrip = new Map();
    const misses = [];
    for (const trip of trips || []) {
        if (!trip || trip.id == null)
            continue;
        const versionKey = String(trip.updated_at ?? trip.end_date ?? '');
        const hit = cacheById.get(Number(trip.id));
        if (hit && versionKey !== '' && hit.updated_at === versionKey) {
            try {
                const parsed = JSON.parse(hit.payload);
                accommodationsByTrip.set(trip.id, parsed.accommodations || []);
                daysByTrip.set(trip.id, new Map((parsed.days || []).map((d) => [d.id, d])));
                placesByTrip.set(trip.id, parsed.places || []);
                continue;
            }
            catch {
                // Re-fetch corrupt cache entry
            }
        }
        misses.push({ trip, versionKey });
    }
    let nextIdx = 0;
    const deadline = Date.now() + FETCH_BUDGET_MS;
    async function worker() {
        while (nextIdx < misses.length && Date.now() < deadline) {
            const idx = nextIdx++;
            const { trip, versionKey } = misses[idx];
            // Three reads and the cache write.
            await reserveCalls(4);
            const [accommodations, days, places] = await Promise.all([
                retryIfThrottled(() => ctx.trips.getAccommodations(trip.id)),
                retryIfThrottled(() => ctx.trips.getDays(trip.id)),
                retryIfThrottled(() => ctx.trips.getPlaces(trip.id)),
            ]);
            const accList = Array.isArray(accommodations) ? accommodations : [];
            const dayList = Array.isArray(days) ? days : [];
            const placeList = Array.isArray(places) ? places : [];
            accommodationsByTrip.set(trip.id, accList);
            daysByTrip.set(trip.id, new Map(dayList.map((d) => [d.id, d])));
            placesByTrip.set(trip.id, placeList);
            if (versionKey !== '') {
                try {
                    await retryIfThrottled(() => ctx.db.exec('INSERT OR REPLACE INTO trip_cache (trip_id, updated_at, payload) VALUES (?, ?, ?)', trip.id, versionKey, JSON.stringify({
                        accommodations: accList,
                        days: dayList,
                        places: placeList,
                    })));
                }
                catch {
                    // Non-fatal if cache write fails or runs against read-only mock db
                }
            }
        }
    }
    const workerCount = Math.min(TRIP_FETCH_CONCURRENCY, misses.length);
    if (workerCount > 0) {
        await Promise.all(Array.from({ length: workerCount }, () => worker()));
    }
    return {
        accommodationsByTrip,
        daysByTrip,
        placesByTrip,
        pendingTrips: misses.length - nextIdx,
    };
}
function deriveHomeAirport(flights, configuredHome) {
    const manual = String(configuredHome || '').trim().toUpperCase();
    if (/^[A-Z]{3}$/.test(manual))
        return manual;
    if (!flights || flights.length === 0)
        return '';
    const counts = new Map();
    for (const f of flights) {
        if (f.fromCode)
            counts.set(f.fromCode, (counts.get(f.fromCode) || 0) + 1);
        if (f.toCode)
            counts.set(f.toCode, (counts.get(f.toCode) || 0) + 1);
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
const plugin = (0, trek_plugin_sdk_1.definePlugin)({
    async onLoad(ctx) {
        await ctx.db.migrate('001_trip_cache', TRIP_CACHE_SQL);
    },
    routes: [
        {
            method: 'GET',
            path: '/data',
            auth: true,
            async handler(req, ctx) {
                // The cache read, two lists and three settings.
                await reserveCalls(6);
                const [trips, reservations, holderNameSetting, homeAirportSetting, distanceUnitSetting] = await Promise.all([
                    retryIfThrottled(() => ctx.trips.listMine()),
                    retryIfThrottled(() => ctx.reservations.listMine()),
                    ctx.settings.get('holder_name').catch(() => undefined),
                    ctx.settings.get('home_airport').catch(() => undefined),
                    ctx.settings.get('distance_unit').catch(() => undefined),
                ]);
                const tripList = Array.isArray(trips) ? trips : [];
                const resList = Array.isArray(reservations) ? reservations : [];
                const tripsMap = new Map(tripList.map((t) => [t.id, t]));
                const { accommodationsByTrip, daysByTrip, placesByTrip, pendingTrips } = await fetchTripBundles(tripList, ctx);
                const actingUserId = req.user?.id ?? null;
                const flights = (0, passport_data_1.collectFlights)(resList, tripsMap, actingUserId, daysByTrip);
                const stays = (0, passport_data_1.collectStays)(tripList, accommodationsByTrip, daysByTrip, placesByTrip, resList);
                const yearSet = new Set();
                for (const f of flights) {
                    if (Number.isFinite(f.year))
                        yearSet.add(f.year);
                }
                for (const s of stays) {
                    if (Number.isFinite(s.year))
                        yearSet.add(s.year);
                }
                const years = Array.from(yearSet).sort((a, b) => b - a);
                const hasCustomHolderName = Boolean(String(holderNameSetting || '').trim());
                const holderName = String(holderNameSetting || req.user?.username || 'Traveler').trim();
                const homeAirport = deriveHomeAirport(flights, homeAirportSetting);
                // Tells the page whether it may work the airport out again from the trips it is showing.
                const hasCustomHomeAirport = /^[A-Z]{3}$/i.test(String(homeAirportSetting || '').trim());
                const distanceUnit = distanceUnitSetting === 'mi' || distanceUnitSetting === 'km'
                    ? distanceUnitSetting
                    : 'auto';
                return {
                    status: 200,
                    body: {
                        user: req.user || null,
                        settings: {
                            holderName,
                            hasCustomHolderName,
                            hasCustomHomeAirport,
                            homeAirport,
                            distanceUnit,
                        },
                        flights,
                        stays,
                        years,
                        today: todayIso(),
                        pendingTrips,
                    },
                };
            },
        },
    ],
});
module.exports = plugin;

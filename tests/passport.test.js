const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createMockHost } = require('trek-plugin-sdk/testing');

const manifest = require('../trek-plugin.json');
const plugin = require('../server/index.js');
const { resolveCountryCode, extractCity } = require('../server/countries.js');
const { zoneFromLocation } = require('../server/zones.js');
const {
  collectFlights,
  collectStays,
  computeStats,
  formatAirDurationParts,
  normalizeAirlineCode,
  haversineKm,
} = require('../server/passport-data.js');

const fixturesPath = path.join(__dirname, '..', 'dev-fixtures.json');
const fixtures = JSON.parse(fs.readFileSync(fixturesPath, 'utf8'));

test('country & city resolution handles micro-territories and Japan/Ryukyu islands', () => {
  assert.equal(resolveCountryCode({ lat: 1.35019, lng: 103.994003, address: 'Changi, Singapore' }), 'SG');
  assert.equal(resolveCountryCode({ lat: 24.396389, lng: 124.245, address: 'Ishigaki, Okinawa, Japan' }), 'JP');
  assert.equal(resolveCountryCode({ lat: 62.063256, lng: -7.275782, address: 'Vágar (FAE)' }), 'FO');
  assert.equal(resolveCountryCode({ lat: 22.31184, lng: 113.914862, address: 'Hong Kong Intl' }), 'HK');
  assert.equal(extractCity('Osaka, Osaka 557-0016, Japan', 'Hotel'), 'Osaka');
});

test('timezone estimator covers Singapore, Faroe, and fallback longitude', () => {
  assert.equal(zoneFromLocation(1.35, 103.99).zone, 'Asia/Singapore');
  assert.equal(zoneFromLocation(62.06, -7.27).zone, 'Atlantic/Faroe');
  const lonFallback = zoneFromLocation(-45, 75);
  assert.equal(lonFallback.method, 'longitude');
  assert.ok(lonFallback.zone.startsWith('Etc/GMT'));
});

test('airline normalization unifies ICAO and IATA codes', () => {
  assert.equal(normalizeAirlineCode('AI314', 'AIC', 'Air India').code, 'AI');
  assert.equal(normalizeAirlineCode('6E1012', 'IGO', 'IndiGo').code, '6E');
  assert.equal(normalizeAirlineCode('RAC872', '', 'Icar Air').name, 'Ryukyu Air Commuter');
});

test('collectFlights expands multi-leg flights and deduplicates (Imported) twins', () => {
  const res = collectFlights(
    [
      {
        id: 1,
        trip_id: 6,
        type: 'flight',
        status: 'confirmed',
        external_source: 'airtrail',
        title: 'GK519',
        reservation_time: '2026-04-22T17:05',
        reservation_end_time: '2026-04-22T19:20',
        metadata: JSON.stringify({ airline: 'Jetstar Japan', flight_number: 'GK519' }),
        endpoints: [
          { role: 'from', sequence: 0, code: 'NRT', name: 'Narita Intl', lat: 35.7685, lng: 140.3887, timezone: 'Asia/Tokyo', local_date: '2026-04-22', local_time: '17:05' },
          { role: 'to', sequence: 1, code: 'FUK', name: 'Fukuoka', lat: 33.5859, lng: 130.451, timezone: 'Asia/Tokyo', local_date: '2026-04-22', local_time: '19:20' },
        ],
      },
      {
        id: 2,
        trip_id: 26,
        type: 'flight',
        status: 'pending',
        external_source: null,
        title: 'GK 513 · Narita -> Fukuoka',
        reservation_time: '2026-04-22 15:25',
        endpoints: [
          { role: 'from', sequence: 0, code: 'NRT', name: 'Narita Intl', lat: 35.7719, lng: 140.3928, local_date: '2026-04-22', local_time: '15:25' },
          { role: 'to', sequence: 1, code: 'FUK', name: 'Fukuoka', lat: 33.5903, lng: 130.4467, local_date: '2026-04-22', local_time: '17:40' },
        ],
      },
      {
        id: 3,
        trip_id: 14,
        type: 'flight',
        status: 'confirmed',
        title: 'Mumbai - Copenhagen via Doha',
        metadata: {
          legs: [
            { from: 'BOM', to: 'DOH', airline: 'Qatar Airways', flight_number: 'QR557', dep_day_id: 10, arr_day_id: 10, dep_time: '04:10', arr_time: '05:00' },
            { from: 'DOH', to: 'CPH', airline: 'Qatar Airways', flight_number: 'QR159', dep_day_id: 10, arr_day_id: 10, dep_time: '08:40', arr_time: '14:05' },
          ],
        },
        endpoints: [
          { role: 'from', sequence: 0, code: 'BOM', name: 'Mumbai', lat: 19.0887, lng: 72.8679, timezone: 'Asia/Kolkata', local_date: '2027-05-08', local_time: '04:10' },
          { role: 'stop', sequence: 1, code: 'DOH', name: 'Doha', lat: 25.2731, lng: 51.6081, timezone: 'Asia/Qatar', local_date: '2027-05-08', local_time: '08:40' },
          { role: 'to', sequence: 2, code: 'CPH', name: 'Copenhagen', lat: 55.6179, lng: 12.656, timezone: 'Europe/Copenhagen', local_date: '2027-05-08', local_time: '14:05' },
        ],
      },
    ],
    new Map([
      [6, { id: 6, title: 'Trip to Japan' }],
      [26, { id: 26, title: 'Trip to Japan (Imported)' }],
      [14, { id: 14, title: 'Trip to Iceland' }],
    ]),
    2
  );

  assert.equal(res.length, 3);
  assert.equal(res[0].flightNumber, 'GK519');
  assert.equal(res[1].fromCode, 'BOM');
  assert.equal(res[1].toCode, 'DOH');
  assert.equal(res[2].fromCode, 'DOH');
  assert.equal(res[2].toCode, 'CPH');
  assert.ok(haversineKm(19.0887, 72.8679, 25.2731, 51.6081) > 2000);
});

test('collectStays excludes Abandoned* entries, deduplicates row fanout, and counts repeat properties once in PLACES', () => {
  const stays = collectStays(
    [
      { id: 1, title: 'Trip A' },
      { id: 2, title: 'Trip B' },
    ],
    {
      1: [
        { id: 10, place_id: 1, start_day_id: 1, end_day_id: 3, place_name: 'Geneva Hostel', place_address: 'Geneva, Switzerland', place_lat: 46.209, place_lng: 6.147, reservation_title: 'Geneva Hostel' },
        { id: 10, place_id: 1, start_day_id: 1, end_day_id: 3, place_name: 'Geneva Hostel', place_address: 'Geneva, Switzerland', place_lat: 46.209, place_lng: 6.147, reservation_title: 'Check-in' },
        { id: 11, place_id: 2, start_day_id: 3, end_day_id: 3, notes: 'Abandoned*', place_name: 'Skip Me' },
      ],
      2: [
        { id: 20, place_id: null, start_day_id: 10, end_day_id: 12, notes: '' },
      ],
    },
    {
      1: [{ id: 1, date: '2024-08-05' }, { id: 3, date: '2024-08-07' }],
      2: [{ id: 10, date: '2025-05-01' }, { id: 12, date: '2025-05-03' }],
    },
    {
      1: [{ id: 1, name: 'Geneva Hostel', lat: 46.209, lng: 6.147, address: 'Geneva, Switzerland' }],
      2: [{ id: 99, name: 'Geneva', lat: 46.204, lng: 6.143, address: 'Geneva, Switzerland' }],
    },
    [
      { id: 500, trip_id: 2, type: 'hotel', accommodation_id: '20.0', title: 'Geneva Hostel', location: 'Rue Rothschild, Geneva, Switzerland', status: 'confirmed' },
    ]
  );

  assert.equal(stays.length, 2);
  assert.equal(stays[0].nights, 2);
  assert.equal(stays[1].countryCode, 'CH');
  assert.equal(stays[1].city, 'Geneva');

  const stats = computeStats({ flights: [], stays, today: '2026-11-20', status: 'completed' });
  assert.equal(stats.hotelStats.staysCount, 2);
  assert.equal(stats.hotelStats.nightsCount, 4);
  assert.equal(stats.hotelStats.placesCount, 1);
  assert.equal(stats.hotelStats.countriesCount, 1);
});

test('GET /data with dev-fixtures runs cleanly via createMockHost', async () => {
  const host = createMockHost({
    grants: manifest.permissions,
    ...fixtures,
  });
  const runner = host.run(plugin);
  await runner.load();

  const res = await runner.route({ method: 'GET', path: '/data' });
  assert.equal(res.status, 200);
  const body = res.body;

  assert.equal(body.settings.holderName, 'Sample Traveler');
  assert.equal(body.settings.homeAirport, 'LHR');
  assert.ok(Array.isArray(body.flights) && body.flights.length > 0);
  assert.ok(Array.isArray(body.stays) && body.stays.length > 0);
  assert.ok(body.years.includes(2024));
  assert.ok(body.years.includes(2025));
  assert.ok(body.years.includes(2026));

  // Verify 'completed' excludes the future 2027 trip while 'all' includes them
  const pastOnly = computeStats({
    flights: body.flights,
    stays: body.stays,
    year: 'all',
    status: 'completed',
    today: '2026-11-20',
    distanceUnit: 'km',
  });
  const withUpcoming = computeStats({
    flights: body.flights,
    stays: body.stays,
    year: 'all',
    status: 'all',
    today: '2026-11-20',
    distanceUnit: 'km',
  });

  assert.ok(withUpcoming.flightStats.flightsCount > pastOnly.flightStats.flightsCount);
  assert.ok(withUpcoming.hotelStats.nightsCount >= pastOnly.hotelStats.nightsCount);

  // Verify year filtering & distance conversion
  const y2024Km = computeStats({
    flights: body.flights,
    stays: body.stays,
    year: 2024,
    status: 'completed',
    today: '2026-11-20',
    distanceUnit: 'km',
  });
  const y2024Mi = computeStats({
    flights: body.flights,
    stays: body.stays,
    year: 2024,
    status: 'completed',
    today: '2026-11-20',
    distanceUnit: 'mi',
  });
  assert.equal(y2024Km.flightStats.flightsCount, 6);
  assert.ok(y2024Mi.flightStats.distanceVal < y2024Km.flightStats.distanceVal);
  assert.equal(y2024Km.hotelStats.countriesCount, 4);

  // Print actual counts for verification
  console.log('Past-only Flights stats:', {
    flights: pastOnly.flightStats.flightsCount,
    airports: pastOnly.flightStats.airportsCount,
    airlines: pastOnly.flightStats.airlinesCount,
    countries: pastOnly.flightStats.countries,
    distance: pastOnly.flightStats.distanceDisplay,
    hours: pastOnly.flightStats.hoursDisplay,
  });
  console.log('Past-only Hotels stats:', {
    nights: pastOnly.hotelStats.nightsCount,
    places: pastOnly.hotelStats.placesCount,
    stays: pastOnly.hotelStats.staysCount,
    cities: pastOnly.hotelStats.citiesCount,
    countries: pastOnly.hotelStats.countries,
  });
});

test('GET /data stays within the host rate limit and finishes over several requests', async () => {
  let tokens = 60;
  let last = Date.now();
  const limited = (fn) => async (...args) => {
    const now = Date.now();
    tokens = Math.min(60, tokens + ((now - last) / 1000) * 20);
    last = now;
    assert.ok(tokens >= 1, 'host rate limit exceeded');
    tokens -= 1;
    return fn(...args);
  };
  const cache = new Map();
  const trips = Array.from({ length: 40 }, (_, i) => ({ id: 1000 + i, updated_at: 'v1' }));
  const ctx = {
    trips: {
      listMine: limited(() => trips),
      getAccommodations: limited(() => []),
      getDays: limited(() => []),
      getPlaces: limited(() => []),
    },
    reservations: { listMine: limited(() => []) },
    settings: { get: limited(() => undefined) },
    db: {
      query: limited(() => [...cache.values()]),
      exec: limited((sql, trip_id, updated_at, payload) => cache.set(trip_id, { trip_id, updated_at, payload })),
    },
  };
  const data = plugin.routes.find((r) => r.path === '/data');

  let pending = Infinity;
  for (let request = 0; request < 5 && pending > 0; request++) {
    pending = (await data.handler({ user: { id: 1 } }, ctx)).body.pendingTrips;
  }

  assert.equal(pending, 0);
  assert.equal(cache.size, 40);
});

test('formatAirDurationParts converts minutes to compact d/h and h/m tokens', () => {
  assert.deepEqual(formatAirDurationParts(0).tokens, [{ num: '0', unit: 'h' }]);
  assert.equal(formatAirDurationParts(81 * 60).text, '3d 9h');
  assert.deepEqual(formatAirDurationParts(81 * 60).tokens, [
    { num: '3', unit: 'd' },
    { num: '9', unit: 'h' },
  ]);
  assert.equal(formatAirDurationParts(146 * 60).text, '6d 2h');
  assert.equal(formatAirDurationParts(215).text, '3h 35m');
});

test('TypeScript compilation emits modern JS without legacy var declarations', () => {
  const root = path.join(__dirname, '..');
  const compiledFiles = [
    'server/index.js',
    'server/passport-data.js',
    'server/countries.js',
    'server/zones.js',
    'client/fonts.js',
    'client/world-geo.js',
    'client/flags.js',
    'client/app.js',
  ];
  for (const rel of compiledFiles) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.ok(!/\bvar\s+/.test(content), `Found legacy var declaration in ${rel}`);
  }
});

test('plugin contains no third-party app reference strings', () => {
  const root = path.join(__dirname, '..');
  const files = [
    'trek-plugin.json',
    'README.md',
    'src/server/index.ts',
    'src/server/passport-data.ts',
    'src/client/app.ts',
    'src/client/flags.ts',
    'server/index.js',
    'server/passport-data.js',
    'client/index.html',
    'client/app.js',
    'client/flags.js',
  ];
  for (const rel of files) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.ok(!/\bbyair\b/i.test(content), `Found restricted term in ${rel}`);
    assert.ok(!/\bstayed app\b/i.test(content), `Found restricted term in ${rel}`);
    assert.ok(!/\bflighty\b/i.test(content), `Found restricted term in ${rel}`);
  }
});

test('computeStats filters by trip status and archived flag', () => {
  const flight = (date, isArchived) => ({ date, year: Number(date.slice(0, 4)), isArchived, distanceKm: 100, durationMin: 60 });
  const flights = [flight('2026-01-01', false), flight('2026-11-20', false), flight('2027-01-01', false), flight('2025-01-01', true)];
  const count = (options) => computeStats({ flights, today: '2026-11-20', ...options }).flightStats.flightsCount;

  assert.equal(count({}), 3);
  assert.equal(count({ status: 'completed' }), 2);
  assert.equal(count({ status: 'upcoming' }), 1);
  assert.equal(count({ ignoreArchived: false }), 4);
  assert.equal(count({ ignoreArchived: false, status: 'completed' }), 3);
});

test('collectStays carries the trip archived flag', () => {
  const stays = collectStays(
    [{ id: 1, title: 'Old', is_archived: 1 }],
    { 1: [{ id: 10, start_day_id: 1, end_day_id: 2, place_name: 'Inn', place_lat: 46.2, place_lng: 6.1 }] },
    { 1: [{ id: 1, date: '2024-01-01' }, { id: 2, date: '2024-01-02' }] },
    { 1: [] },
    []
  );

  assert.equal(stays[0].isArchived, true);
});

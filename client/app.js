"use strict";
(() => {
    'use strict';
    const STORAGE_KEY = 'trek_travel_passport_prefs_v1';
    const WORLD_TOTAL = 195;
    const BASE_W = 1080;
    const BASE_H = 1920;
    const PASSPORT_FONT = "'Passport Mono', 'Cascadia Mono', 'Consolas', 'Courier New', monospace";
    const SANS_FONT = PASSPORT_FONT;
    const MONO_FONT = PASSPORT_FONT;
    const SERIF_FONT = "Georgia, 'Times New Roman', serif";
    const PRESETS = [
        {
            id: 'classic',
            name: 'Classic Split',
            split: true,
            flights: { bg: '#0B112B', map: '#263473', accent: '#FF6A57' },
            hotels: { bg: '#061D17', map: '#175447', accent: '#3CE8B5' },
        },
        {
            id: 'indigo',
            name: 'Midnight Indigo',
            bg: '#0B112B',
            map: '#263473',
            accent: '#FF6A57',
        },
        {
            id: 'emerald',
            name: 'Emerald Atlas',
            bg: '#061D17',
            map: '#175447',
            accent: '#3CE8B5',
        },
        {
            id: 'obsidian',
            name: 'Obsidian Gold',
            bg: '#0D0D11',
            map: '#2D281E',
            accent: '#E8B84B',
        },
        {
            id: 'crimson',
            name: 'Crimson Passport',
            bg: '#1D0912',
            map: '#52172F',
            accent: '#FF85A1',
        },
        {
            id: 'arctic',
            name: 'Arctic Slate',
            bg: '#0C1628',
            map: '#264166',
            accent: '#38BDF8',
        },
        {
            id: 'violet',
            name: 'Violet Aurora',
            bg: '#140928',
            map: '#331A63',
            accent: '#C084FC',
        },
    ];
    const ROB_X = [1.0, 0.9986, 0.9954, 0.99, 0.9822, 0.973, 0.96, 0.9427, 0.9216, 0.8962, 0.8679, 0.835, 0.7986, 0.7597, 0.7186, 0.6732, 0.6213, 0.5722, 0.5322];
    const ROB_Y = [0.0, 0.062, 0.124, 0.186, 0.248, 0.31, 0.372, 0.434, 0.4958, 0.5571, 0.6176, 0.6769, 0.7346, 0.7903, 0.8435, 0.8936, 0.9394, 0.9761, 1.0];
    let dotCountryCache = null;
    function loadPrefs() {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : null;
        }
        catch {
            return null;
        }
    }
    const saved = loadPrefs() || {};
    const state = {
        mode: (saved.mode === 'hotels' || saved.mode === 'both' ? saved.mode : 'flights'),
        year: saved.year || 'all',
        status: (saved.status === 'completed' || saved.status === 'upcoming'
            ? saved.status
            : 'all'),
        ignoreArchived: saved.ignoreArchived !== false,
        exportQuality: (saved.exportQuality === 'hd' ? 'hd' : 'fhd'),
        presetId: saved.presetId || 'classic',
        flightsTheme: saved.flightsTheme || { bg: '#0B112B', map: '#263473', accent: '#FF6A57' },
        hotelsTheme: saved.hotelsTheme || { bg: '#061D17', map: '#175447', accent: '#3CE8B5' },
        colorTarget: 'active',
        holderOverride: saved.holderOverride || '',
        homeOverride: saved.homeOverride || '',
        unitOverride: saved.unitOverride || '',
        flagShape: (saved.flagShape === 'rect' ? 'rect' : 'circle'),
        flagStack: Boolean(saved.flagStack),
        hostContext: null,
        data: null,
        modalImageUrl: null,
        copyBtnTimer: 0,
        modalCopyBtnTimer: 0,
        lastRenderedStats: null,
        loadingMore: false,
        rafId: 0,
    };
    function savePrefs() {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
                mode: state.mode,
                year: state.year,
                status: state.status,
                ignoreArchived: state.ignoreArchived,
                exportQuality: state.exportQuality,
                presetId: state.presetId,
                flightsTheme: state.flightsTheme,
                hotelsTheme: state.hotelsTheme,
                holderOverride: state.holderOverride,
                homeOverride: state.homeOverride,
                unitOverride: state.unitOverride,
                flagShape: state.flagShape,
                flagStack: state.flagStack,
            }));
        }
        catch {
            // Ignore storage failures inside restricted sandboxes
        }
    }
    function clamp(val, min, max) {
        return Math.min(max, Math.max(min, val));
    }
    function easeOutCubic(t) {
        const c = clamp(t, 0, 1);
        return 1 - Math.pow(1 - c, 3);
    }
    function lerpNum(a, b, t) {
        return a + (b - a) * t;
    }
    function hexToRgb(hex) {
        let clean = String(hex || '#000000').replace('#', '').trim();
        if (clean.length === 3) {
            clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
        }
        const n = parseInt(clean, 16);
        if (!Number.isFinite(n))
            return [16, 24, 48];
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function rgba(hex, alpha) {
        const c = hexToRgb(hex);
        return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
    }
    function mixHex(hexA, hexB, t) {
        const a = hexToRgb(hexA);
        const b = hexToRgb(hexB);
        const r = Math.round(a[0] + (b[0] - a[0]) * t);
        const g = Math.round(a[1] + (b[1] - a[1]) * t);
        const bl = Math.round(a[2] + (b[2] - a[2]) * t);
        return ('#' +
            [r, g, bl]
                .map((v) => clamp(v, 0, 255).toString(16).padStart(2, '0'))
                .join(''));
    }
    function getDotCountries() {
        if (dotCountryCache)
            return dotCountryCache;
        const geo = window.WORLD_GEO;
        if (!geo || !geo.DOT_MATRIX || !geo.findCountryAt)
            return [];
        const dm = geo.DOT_MATRIX;
        const cols = dm.cols;
        const rows = dm.rows;
        const yMax = 0.969;
        const yMin = -0.735;
        const out = new Array(rows * cols);
        for (let r = 0; r < rows; r++) {
            const hex = dm.hexRows[r] || '';
            const ny = (r + 0.5) / rows;
            const sy = yMax - ny * (yMax - yMin);
            const sign = sy >= 0 ? 1 : -1;
            const absSy = Math.min(1, Math.abs(sy));
            let latIdx = 0;
            for (let i = 0; i < 18; i++) {
                if (absSy <= ROB_Y[i + 1]) {
                    latIdx = i;
                    break;
                }
            }
            const ySpan = ROB_Y[latIdx + 1] - ROB_Y[latIdx] || 1;
            const frac = (absSy - ROB_Y[latIdx]) / ySpan;
            const absLat = latIdx * 5 + frac * 5;
            const lat = Math.max(-58, Math.min(84, sign * absLat));
            const rx = ROB_X[latIdx] + (ROB_X[latIdx + 1] - ROB_X[latIdx]) * frac;
            for (let c = 0; c < cols; c++) {
                const nibble = parseInt(hex[c >> 2] || '0', 16);
                const bit = (nibble >> (3 - (c & 3))) & 1;
                if (!bit) {
                    out[r * cols + c] = null;
                    continue;
                }
                const nx = (c + 0.5) / cols;
                const lng = ((nx - 0.5) / rx) * 360;
                if (lng < -180 || lng > 180) {
                    out[r * cols + c] = null;
                    continue;
                }
                out[r * cols + c] = geo.findCountryAt(lat, lng) || '';
            }
        }
        dotCountryCache = out;
        return out;
    }
    function effectiveHolderName() {
        if (state.holderOverride.trim())
            return state.holderOverride.trim();
        if (state.data?.settings?.hasCustomHolderName && state.data?.settings?.holderName) {
            return state.data.settings.holderName;
        }
        if (state.hostContext?.user?.name)
            return state.hostContext.user.name;
        if (state.data?.settings?.holderName)
            return state.data.settings.holderName;
        if (state.data?.user?.username)
            return state.data.user.username;
        return 'Traveler';
    }
    /** The trips that count: everything, or everything that is not archived. */
    function withoutIgnored(items) {
        return (items || []).filter((item) => !(state.ignoreArchived && item.isArchived));
    }
    function mostVisitedAirport(flights) {
        const counts = new Map();
        for (const f of flights) {
            for (const code of [f.fromCode, f.toCode]) {
                if (code)
                    counts.set(code, (counts.get(code) || 0) + 1);
            }
        }
        // On a tie the airport seen first wins, as on the server.
        let best = '';
        for (const [code, count] of counts) {
            if (!best || count > counts.get(best))
                best = code;
        }
        return best;
    }
    function effectiveHomeAirport() {
        const manual = state.homeOverride.trim().toUpperCase();
        if (/^[A-Z]{3}$/.test(manual))
            return manual;
        const settings = state.data?.settings;
        if (settings?.hasCustomHomeAirport && settings.homeAirport)
            return settings.homeAirport;
        return mostVisitedAirport(withoutIgnored(state.data?.flights)) || settings?.homeAirport || 'BOM';
    }
    function effectiveDistanceUnit() {
        if (state.unitOverride === 'mi' || state.unitOverride === 'km')
            return state.unitOverride;
        const serverUnit = state.data?.settings?.distanceUnit;
        if (serverUnit === 'mi' || serverUnit === 'km')
            return serverUnit;
        const hostUnit = state.hostContext?.formats?.distanceUnit;
        if (hostUnit === 'mi' || hostUnit === 'km')
            return hostUnit;
        return 'km';
    }
    function formatAirDurationParts(totalMin) {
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
            const tokens = hours > 0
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
        const tokens = h > 0 && m > 0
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
    function computeViewStats() {
        const data = state.data;
        if (!data)
            return null;
        const today = data.today || new Date().toISOString().slice(0, 10);
        const yearNum = state.year !== 'all' ? Number(state.year) : null;
        const { status, ignoreArchived } = state;
        const matchesStatus = (date) => status === 'all' || (status === 'upcoming' ? date > today : date <= today);
        const unit = effectiveDistanceUnit();
        const useMiles = unit === 'mi';
        const flights = (data.flights || []).filter((f) => {
            if (ignoreArchived && f.isArchived)
                return false;
            if (!matchesStatus(f.date))
                return false;
            if (yearNum && f.year !== yearNum)
                return false;
            return true;
        });
        const stays = (data.stays || []).filter((s) => {
            if (ignoreArchived && s.isArchived)
                return false;
            if (!matchesStatus(s.startDate))
                return false;
            if (yearNum && s.year !== yearNum)
                return false;
            return true;
        });
        let distanceKm = 0;
        let durationMin = 0;
        const airportMap = {};
        const airlineMap = {};
        const flightCountryCounts = {};
        const routeMap = {};
        for (const f of flights) {
            distanceKm += f.distanceKm || 0;
            durationMin += f.durationMin || 0;
            if (f.fromCode) {
                if (!airportMap[f.fromCode]) {
                    airportMap[f.fromCode] = { code: f.fromCode, lat: f.fromLat, lng: f.fromLng, count: 0 };
                }
                airportMap[f.fromCode].count++;
            }
            if (f.toCode) {
                if (!airportMap[f.toCode]) {
                    airportMap[f.toCode] = { code: f.toCode, lat: f.toLat, lng: f.toLng, count: 0 };
                }
                airportMap[f.toCode].count++;
            }
            if (f.airlineCode) {
                if (!airlineMap[f.airlineCode]) {
                    airlineMap[f.airlineCode] = {
                        code: f.airlineCode,
                        name: f.airlineName || f.airlineCode,
                        count: 0,
                    };
                }
                airlineMap[f.airlineCode].count++;
            }
            if (f.fromCountry) {
                flightCountryCounts[f.fromCountry] = (flightCountryCounts[f.fromCountry] || 0) + 1;
            }
            if (f.toCountry) {
                flightCountryCounts[f.toCountry] = (flightCountryCounts[f.toCountry] || 0) + 1;
            }
            if (f.fromCode && f.toCode && Number.isFinite(f.fromLat) && Number.isFinite(f.toLat)) {
                const rKey = f.fromCode < f.toCode ? `${f.fromCode}-${f.toCode}` : `${f.toCode}-${f.fromCode}`;
                if (!routeMap[rKey]) {
                    routeMap[rKey] = {
                        fromLat: f.fromLat,
                        fromLng: f.fromLng,
                        toLat: f.toLat,
                        toLng: f.toLng,
                        count: 1,
                    };
                }
                else {
                    routeMap[rKey].count++;
                }
            }
        }
        const flightCountries = Object.keys(flightCountryCounts).sort((a, b) => flightCountryCounts[b] - flightCountryCounts[a]);
        const airports = Object.values(airportMap).sort((a, b) => b.count - a.count);
        const airlines = Object.values(airlineMap).sort((a, b) => b.count - a.count);
        const distanceVal = useMiles ? Math.round(distanceKm * 0.621371) : distanceKm;
        const hoursRaw = durationMin / 60;
        const hoursDisplay = hoursRaw >= 100 ? `${Math.round(hoursRaw)}h` : `${hoursRaw.toFixed(1).replace(/\.0$/, '')}h`;
        const airDuration = formatAirDurationParts(durationMin);
        const rawWorldPct = (flightCountries.length / WORLD_TOTAL) * 100;
        const worldPct = flightCountries.length === 0
            ? 0
            : rawWorldPct < 1
                ? Number(rawWorldPct.toFixed(1))
                : Math.round(rawWorldPct);
        let nightsCount = 0;
        const placeSet = {};
        const citySet = {};
        const stayCountryCounts = {};
        const markerMap = {};
        for (const s of stays) {
            nightsCount += s.nights || 0;
            if (s.placeKey)
                placeSet[s.placeKey] = true;
            if (s.city)
                citySet[`${s.city.toLowerCase()}|${s.countryCode || ''}`] = true;
            if (s.countryCode) {
                stayCountryCounts[s.countryCode] =
                    (stayCountryCounts[s.countryCode] || 0) + (s.nights || 1);
            }
            if (s.lat != null && s.lng != null && Number.isFinite(s.lat) && Number.isFinite(s.lng)) {
                const mKey = `${s.lat.toFixed(2)},${s.lng.toFixed(2)}`;
                if (!markerMap[mKey]) {
                    markerMap[mKey] = { lat: s.lat, lng: s.lng, nights: s.nights || 1 };
                }
                else {
                    markerMap[mKey].nights += s.nights || 1;
                }
            }
        }
        const stayCountries = Object.keys(stayCountryCounts).sort((a, b) => stayCountryCounts[b] - stayCountryCounts[a]);
        return {
            periodLabel: state.year === 'all' ? 'ALL TIME' : String(state.year),
            holderName: effectiveHolderName(),
            homeAirport: effectiveHomeAirport(),
            unit,
            today,
            flightStats: {
                flightsCount: flights.length,
                distanceKm,
                distanceVal,
                distanceDisplay: `${distanceVal.toLocaleString('en-US')} ${unit}`,
                earthLaps: (distanceKm / 40075).toFixed(2).replace(/\.00$/, ''),
                airportsCount: airports.length,
                airports,
                durationMin,
                hoursDisplay,
                airDuration,
                daysAloft: airDuration.daysAloft,
                airlinesCount: airlines.length,
                airlines,
                countriesCount: flightCountries.length,
                countries: flightCountries,
                worldPct,
                routes: Object.values(routeMap),
            },
            hotelStats: {
                nightsCount,
                placesCount: Object.keys(placeSet).length,
                staysCount: stays.length,
                citiesCount: Object.keys(citySet).length,
                countriesCount: stayCountries.length,
                countries: stayCountries,
                weeksAway: (nightsCount / 7).toFixed(1).replace(/\.0$/, ''),
                markers: Object.values(markerMap),
            },
        };
    }
    function interpolateStats(fromStats, toStats, easedT) {
        if (easedT >= 1)
            return toStats;
        const z = {
            worldPct: fromStats ? fromStats.flightStats.worldPct : 0,
            fCountries: fromStats ? fromStats.flightStats.countriesCount : 0,
            flights: fromStats ? fromStats.flightStats.flightsCount : 0,
            distKm: fromStats ? fromStats.flightStats.distanceKm : 0,
            distVal: fromStats ? fromStats.flightStats.distanceVal : 0,
            airports: fromStats ? fromStats.flightStats.airportsCount : 0,
            durMin: fromStats ? fromStats.flightStats.durationMin : 0,
            airlines: fromStats ? fromStats.flightStats.airlinesCount : 0,
            nights: fromStats ? fromStats.hotelStats.nightsCount : 0,
            places: fromStats ? fromStats.hotelStats.placesCount : 0,
            stays: fromStats ? fromStats.hotelStats.staysCount : 0,
            cities: fromStats ? fromStats.hotelStats.citiesCount : 0,
            hCountries: fromStats ? fromStats.hotelStats.countriesCount : 0,
        };
        const rawWorldPct = lerpNum(z.worldPct, toStats.flightStats.worldPct, easedT);
        const worldPct = toStats.flightStats.worldPct < 1 && toStats.flightStats.worldPct > 0
            ? Number(rawWorldPct.toFixed(1))
            : Math.round(rawWorldPct);
        const distKm = Math.round(lerpNum(z.distKm, toStats.flightStats.distanceKm, easedT));
        const distVal = Math.round(lerpNum(z.distVal, toStats.flightStats.distanceVal, easedT));
        const durMin = Math.round(lerpNum(z.durMin, toStats.flightStats.durationMin, easedT));
        const airDuration = formatAirDurationParts(durMin);
        const nightsCount = Math.round(lerpNum(z.nights, toStats.hotelStats.nightsCount, easedT));
        return {
            ...toStats,
            flightStats: {
                ...toStats.flightStats,
                worldPct,
                countriesCount: Math.round(lerpNum(z.fCountries, toStats.flightStats.countriesCount, easedT)),
                flightsCount: Math.round(lerpNum(z.flights, toStats.flightStats.flightsCount, easedT)),
                distanceKm: distKm,
                distanceVal: distVal,
                distanceDisplay: `${distVal.toLocaleString('en-US')} ${toStats.unit}`,
                earthLaps: (distKm / 40075).toFixed(2).replace(/\.00$/, ''),
                airportsCount: Math.round(lerpNum(z.airports, toStats.flightStats.airportsCount, easedT)),
                durationMin: durMin,
                hoursDisplay: `${Math.round(durMin / 60)}h`,
                airDuration,
                daysAloft: airDuration.daysAloft,
                airlinesCount: Math.round(lerpNum(z.airlines, toStats.flightStats.airlinesCount, easedT)),
            },
            hotelStats: {
                ...toStats.hotelStats,
                nightsCount,
                placesCount: Math.round(lerpNum(z.places, toStats.hotelStats.placesCount, easedT)),
                staysCount: Math.round(lerpNum(z.stays, toStats.hotelStats.staysCount, easedT)),
                citiesCount: Math.round(lerpNum(z.cities, toStats.hotelStats.citiesCount, easedT)),
                countriesCount: Math.round(lerpNum(z.hCountries, toStats.hotelStats.countriesCount, easedT)),
                weeksAway: (nightsCount / 7).toFixed(1).replace(/\.0$/, ''),
            },
        };
    }
    function roundRect(ctx, x, y, w, h, r) {
        const rad = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.lineTo(x + w - rad, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
        ctx.lineTo(x + w, y + h - rad);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
        ctx.lineTo(x + rad, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
        ctx.lineTo(x, y + rad);
        ctx.quadraticCurveTo(x, y, x + rad, y);
        ctx.closePath();
    }
    function drawTrackedText(ctx, text, x, y, spacing, align) {
        const str = String(text || '');
        if (!spacing || str.length <= 1) {
            ctx.textAlign = align || 'left';
            ctx.fillText(str, x, y);
            return;
        }
        const widths = [];
        let total = 0;
        for (let i = 0; i < str.length; i++) {
            const w = ctx.measureText(str[i]).width;
            widths.push(w);
            total += w + (i < str.length - 1 ? spacing : 0);
        }
        let cx = x;
        if (align === 'center')
            cx = x - total / 2;
        else if (align === 'right')
            cx = x - total;
        ctx.textAlign = 'left';
        for (let j = 0; j < str.length; j++) {
            ctx.fillText(str[j], cx, y);
            cx += widths[j] + spacing;
        }
    }
    function measureTrackedWidth(ctx, text, spacing) {
        const str = String(text || '');
        if (!str)
            return 0;
        let total = 0;
        for (let i = 0; i < str.length; i++) {
            total += ctx.measureText(str[i]).width + (i < str.length - 1 ? spacing : 0);
        }
        return total;
    }
    function drawFullWidthMrz(ctx, line, x, y, width) {
        const chars = String(line || '').split('');
        if (chars.length === 0)
            return;
        if (chars.length === 1) {
            ctx.textAlign = 'left';
            ctx.fillText(chars[0], x, y);
            return;
        }
        const widths = chars.map((ch) => ctx.measureText(ch).width);
        const totalCharW = widths.reduce((sum, w) => sum + w, 0);
        const gap = (width - totalCharW) / (chars.length - 1);
        ctx.textAlign = 'left';
        let cx = x;
        for (let i = 0; i < chars.length; i++) {
            ctx.fillText(chars[i], cx, y);
            cx += widths[i] + gap;
        }
    }
    function fitText(ctx, text, maxWidth, startSize, minSize, weight, family, spacing = 0) {
        let size = startSize;
        while (size > minSize) {
            ctx.font = `${weight} ${size}px ${family}`;
            const w = spacing > 0 ? measureTrackedWidth(ctx, text, spacing) : ctx.measureText(text).width;
            if (w <= maxWidth)
                break;
            size -= 2;
        }
        return size;
    }
    function drawMetricTokens(ctx, tokens, x, y, maxWidth, sansFont, opts) {
        const startSize = opts?.startSize ?? 54;
        const minSize = opts?.minSize ?? 32;
        const numWeight = opts?.numWeight ?? '800';
        const unitWeight = opts?.unitWeight ?? '300';
        const unitScale = opts?.unitScale ?? 0.84;
        const unitKerning = opts?.unitKerning ?? 2;
        const tokenGap = opts?.tokenGap ?? 12;
        const unitColor = opts?.unitColor ?? 'rgba(255,255,255,0.84)';
        let size = startSize;
        const measureTotal = (sz) => {
            const unitSz = Math.round(sz * unitScale);
            let w = 0;
            for (let i = 0; i < tokens.length; i++) {
                ctx.font = `${numWeight} ${sz}px ${sansFont}`;
                w += ctx.measureText(tokens[i].num).width;
                if (tokens[i].unit) {
                    ctx.font = `${unitWeight} ${unitSz}px ${sansFont}`;
                    w += unitKerning + ctx.measureText(tokens[i].unit).width;
                }
                if (i < tokens.length - 1)
                    w += tokenGap;
            }
            return w;
        };
        while (size > minSize && measureTotal(size) > maxWidth) {
            size -= 2;
        }
        const unitSize = Math.round(size * unitScale);
        ctx.textAlign = 'left';
        let cx = x;
        for (let i = 0; i < tokens.length; i++) {
            const tok = tokens[i];
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `${numWeight} ${size}px ${sansFont}`;
            ctx.fillText(tok.num, cx, y);
            cx += ctx.measureText(tok.num).width;
            if (tok.unit) {
                cx += unitKerning;
                ctx.fillStyle = unitColor;
                ctx.font = `${unitWeight} ${unitSize}px ${sansFont}`;
                ctx.fillText(tok.unit, cx, y);
                cx += ctx.measureText(tok.unit).width;
            }
            if (i < tokens.length - 1)
                cx += tokenGap;
        }
    }
    function formatStampDate(iso) {
        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!m)
            return '20 NOV 26';
        return `${m[3]} ${months[clamp(Number(m[2]) - 1, 0, 11)]} ${m[1].slice(2)}`;
    }
    function makePassportId(holder, period) {
        const seed = `${holder.toUpperCase()}:${period}`;
        let h = 2166136261;
        for (let i = 0; i < seed.length; i++) {
            h ^= seed.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        const hex = (((h >>> 0) % 900000) + 100000).toString(36).toUpperCase().padStart(4, 'X');
        return `TRK${hex}${period === 'ALL TIME' ? 'AT' : period.slice(-2)}`;
    }
    function drawBiometricChip(ctx, x, y, w, h, strokeColor, lineWidth = 2.6) {
        ctx.save();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth;
        roundRect(ctx, x, y, w, h, Math.min(9, h * 0.25));
        ctx.stroke();
        const cx = x + w / 2;
        const cy = y + h / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, h * 0.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, cy);
        ctx.lineTo(cx - h * 0.25, cy);
        ctx.moveTo(cx + h * 0.25, cy);
        ctx.lineTo(x + w, cy);
        ctx.stroke();
        ctx.restore();
    }
    function drawMiniPassportBooklet(ctx, x, y, w, h, fgColor, cutoutColor) {
        ctx.save();
        ctx.fillStyle = fgColor;
        roundRect(ctx, x, y, w, h, 3);
        ctx.fill();
        const cx = x + w / 2;
        const cy = y + h / 2;
        const r = h * 0.28;
        ctx.strokeStyle = cutoutColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x, cy);
        ctx.lineTo(cx - r, cy);
        ctx.moveTo(cx + r, cy);
        ctx.lineTo(x + w, cy);
        ctx.stroke();
        ctx.fillStyle = cutoutColor;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = fgColor;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1.5, r * 0.48), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    function drawAirplaneWatermarkGrid(ctx, W, H, accentColor) {
        ctx.save();
        ctx.strokeStyle = rgba(accentColor, 0.045);
        ctx.lineWidth = 1.6;
        for (let gy = 140; gy < H - 180; gy += 150) {
            for (let gx = 70; gx < W - 40; gx += 160) {
                const ox = gx + (((gy / 150) | 0) % 2) * 80;
                ctx.save();
                ctx.translate(ox, gy);
                ctx.rotate(-0.45);
                ctx.beginPath();
                ctx.moveTo(-12, 0);
                ctx.lineTo(12, 0);
                ctx.moveTo(-2, -11);
                ctx.lineTo(3, 0);
                ctx.lineTo(-2, 11);
                ctx.moveTo(-10, -4);
                ctx.lineTo(-7, 0);
                ctx.lineTo(-10, 4);
                ctx.stroke();
                ctx.restore();
            }
        }
        ctx.restore();
    }
    function drawRosetteSeal(ctx, cx, cy, r, color, alpha) {
        ctx.save();
        ctx.strokeStyle = rgba('#FFFFFF', alpha);
        ctx.lineWidth = 1.4;
        for (let ring = 0; ring < 3; ring++) {
            ctx.beginPath();
            ctx.setLineDash(ring === 1 ? [6, 6] : []);
            ctx.arc(cx, cy, r - ring * 22, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.strokeStyle = rgba(color, alpha * 0.9);
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
            const a = (i * Math.PI * 2) / 72;
            const rad = r * 0.72 + Math.sin(a * 12) * 14;
            const px = cx + Math.cos(a) * rad;
            const py = cy + Math.sin(a) * rad;
            if (i === 0)
                ctx.moveTo(px, py);
            else
                ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
    }
    function drawFlagsStrip(ctx, countries, x, centerY, maxWidth, shape, stacked, align, bgColor, sansFont, animProgress) {
        const flagTools = window.PASSPORT_FLAGS;
        if (!flagTools || !countries || countries.length === 0)
            return;
        const isCircle = shape === 'circle';
        const r = 32;
        const itemW = isCircle ? 64 : 72;
        const itemH = isCircle ? 64 : 48;
        const cornerR = 10;
        const step = isCircle ? (stacked ? 55 : 78) : stacked ? 62 : 86;
        const maxSlots = Math.max(1, Math.floor((maxWidth - itemW) / step) + 1);
        const hasMore = countries.length > maxSlots;
        const visibleFlags = hasMore ? maxSlots - 1 : countries.length;
        const renderedSlots = visibleFlags + (hasMore ? 1 : 0);
        const totalSpan = itemW + (renderedSlots - 1) * step;
        const startX = align === 'center' ? x + (maxWidth - totalSpan) / 2 : x;
        for (let i = 0; i < visibleFlags; i++) {
            const slotLeft = startX + i * step;
            const slotCx = slotLeft + itemW / 2;
            const localT = animProgress >= 1 ? 1 : easeOutCubic(clamp((animProgress * 1.35 - i * 0.035) / 0.65, 0, 1));
            const scale = animProgress >= 1 ? 1 : 0.84 + 0.16 * localT;
            ctx.save();
            ctx.globalAlpha = localT;
            if (scale !== 1) {
                ctx.translate(slotCx, centerY);
                ctx.scale(scale, scale);
                ctx.translate(-slotCx, -centerY);
            }
            if (stacked && i > 0) {
                ctx.fillStyle = bgColor;
                if (isCircle) {
                    ctx.beginPath();
                    ctx.arc(slotCx, centerY, r + 3.5, 0, Math.PI * 2);
                    ctx.fill();
                }
                else {
                    roundRect(ctx, slotLeft - 3.5, centerY - itemH / 2 - 3.5, itemW + 7, itemH + 7, cornerR + 2);
                    ctx.fill();
                }
            }
            if (isCircle) {
                flagTools.drawFlagCircle(ctx, countries[i], slotCx, centerY, r);
            }
            else {
                flagTools.drawFlagRect(ctx, countries[i], slotLeft, centerY - itemH / 2, itemW, itemH, cornerR);
            }
            ctx.restore();
        }
        if (hasMore) {
            const idx = visibleFlags;
            const slotLeft = startX + idx * step;
            const slotCx = slotLeft + itemW / 2;
            const remaining = countries.length - visibleFlags;
            const localT = animProgress >= 1 ? 1 : easeOutCubic(clamp((animProgress * 1.35 - idx * 0.035) / 0.65, 0, 1));
            ctx.save();
            ctx.globalAlpha = localT;
            if (stacked && idx > 0) {
                ctx.fillStyle = bgColor;
                if (isCircle) {
                    ctx.beginPath();
                    ctx.arc(slotCx, centerY, r + 3.5, 0, Math.PI * 2);
                    ctx.fill();
                }
                else {
                    roundRect(ctx, slotLeft - 3.5, centerY - itemH / 2 - 3.5, itemW + 7, itemH + 7, cornerR + 2);
                    ctx.fill();
                }
            }
            ctx.fillStyle = rgba('#FFFFFF', 0.13);
            ctx.strokeStyle = 'rgba(255,255,255,0.28)';
            ctx.lineWidth = 2;
            if (isCircle) {
                ctx.beginPath();
                ctx.arc(slotCx, centerY, r, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            else {
                roundRect(ctx, slotLeft, centerY - itemH / 2, itemW, itemH, cornerR);
                ctx.fill();
                ctx.stroke();
            }
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `700 23px ${sansFont}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`+${remaining}`, slotCx, centerY + 1);
            ctx.restore();
        }
    }
    function formatMrz(stats, kind) {
        const raw = String(stats.holderName || 'TRAVELER')
            .toUpperCase()
            .replace(/[^A-Z ]/g, ' ')
            .trim()
            .split(/\s+/);
        const surname = raw.length > 1 ? raw[raw.length - 1] : raw[0] || 'TRAVELER';
        const given = raw.length > 1 ? raw.slice(0, -1).join('<') : '';
        const line1 = `P<TRK${surname}<<${given}`.padEnd(44, '<').slice(0, 44);
        const idCode = makePassportId(stats.holderName, stats.periodLabel).padEnd(9, '<').slice(0, 9);
        const yymmdd = String(stats.today || '20261120').replace(/-/g, '').slice(2, 8);
        const metricChar = kind === 'flights' ? 'F' : 'N';
        const countVal = kind === 'flights' ? stats.flightStats.flightsCount : stats.hotelStats.nightsCount;
        const countPad = String(countVal).padStart(4, '0');
        const line2 = `${idCode}4TRK${yymmdd}2${metricChar}${countPad}<<<<<<<<<<<<<<<9`
            .padEnd(44, '<')
            .slice(0, 44);
        return [line1, line2];
    }
    function renderFlightsCard(canvas, stats, theme, opts) {
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        const W = BASE_W;
        const H = BASE_H;
        const leftX = 64;
        const contentW = 952;
        const animT = easeOutCubic(opts.animProgress);
        // 1. Background gradient & ambient map glow
        const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
        bgGrad.addColorStop(0, mixHex(theme.bg, '#1a2555', 0.16));
        bgGrad.addColorStop(0.55, theme.bg);
        bgGrad.addColorStop(1, mixHex(theme.bg, '#03050d', 0.45));
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
        const glow = ctx.createRadialGradient(W * 0.52, 330, 40, W * 0.52, 330, 560);
        glow.addColorStop(0, rgba(theme.map, 0.42));
        glow.addColorStop(1, rgba(theme.bg, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, 920);
        drawAirplaneWatermarkGrid(ctx, W, H, '#ffffff');
        drawRosetteSeal(ctx, W * 0.54, 1140, 190, theme.accent, 0.08);
        // 2. Vector Robinson World Map (no top header row!)
        const mapX = 46;
        const mapY = 64;
        const mapW = 988;
        const mapH = 486;
        const geo = window.WORLD_GEO;
        const fs = stats.flightStats;
        const visitedSet = {};
        for (const c of fs.countries)
            visitedSet[c] = true;
        if (geo && geo.COUNTRIES) {
            const landGrad = ctx.createLinearGradient(0, mapY, 0, mapY + mapH);
            landGrad.addColorStop(0, mixHex(theme.map, '#ffffff', 0.14));
            landGrad.addColorStop(1, mixHex(theme.map, '#000000', 0.12));
            const hiFill = mixHex(theme.map, theme.accent, 0.48);
            for (const country of geo.COUNTRIES) {
                if (country.c === 'AQ')
                    continue;
                const isHi = Boolean(visitedSet[country.c]);
                ctx.fillStyle = isHi ? hiFill : landGrad;
                ctx.strokeStyle = isHi
                    ? rgba(mixHex(theme.accent, '#ffffff', 0.5), 0.42)
                    : rgba('#ffffff', 0.08);
                ctx.lineWidth = isHi ? 1.4 : 0.7;
                for (const part of country.p) {
                    ctx.beginPath();
                    for (const flat of part) {
                        for (let k = 0; k < flat.length; k += 2) {
                            const pt = geo.projectRobinson(flat[k + 1], flat[k], mapX, mapY, mapW, mapH);
                            if (k === 0)
                                ctx.moveTo(pt[0], pt[1]);
                            else
                                ctx.lineTo(pt[0], pt[1]);
                        }
                        ctx.closePath();
                    }
                    ctx.fill();
                    ctx.stroke();
                }
            }
            // Flight routes (animated De Casteljau quadratic Bezier arcs)
            for (const rt of fs.routes) {
                const p1 = geo.projectRobinson(rt.fromLat, rt.fromLng, mapX, mapY, mapW, mapH);
                const p2 = geo.projectRobinson(rt.toLat, rt.toLng, mapX, mapY, mapW, mapH);
                const dx = p2[0] - p1[0];
                const dy = p2[1] - p1[1];
                const dist = Math.hypot(dx, dy);
                if (dist < 2)
                    continue;
                const mx = (p1[0] + p2[0]) / 2;
                const my = (p1[1] + p2[1]) / 2 - Math.min(88, Math.max(14, dist * 0.24));
                const t = clamp(animT, 0.02, 1);
                const q0x = p1[0] + (mx - p1[0]) * t;
                const q0y = p1[1] + (my - p1[1]) * t;
                const q1x = mx + (p2[0] - mx) * t;
                const q1y = my + (p2[1] - my) * t;
                const endX = q0x + (q1x - q0x) * t;
                const endY = q0y + (q1y - q0y) * t;
                ctx.save();
                ctx.strokeStyle = rgba(theme.accent, 0.24);
                ctx.lineWidth = 7;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(p1[0], p1[1]);
                ctx.quadraticCurveTo(q0x, q0y, endX, endY);
                ctx.stroke();
                ctx.strokeStyle = rgba(mixHex(theme.accent, '#ffffff', 0.36), 0.92);
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(p1[0], p1[1]);
                ctx.quadraticCurveTo(q0x, q0y, endX, endY);
                ctx.stroke();
                ctx.restore();
            }
            // Airport pins
            const pinScale = 0.55 + 0.45 * animT;
            for (const ap of fs.airports) {
                if (!Number.isFinite(ap.lat) || !Number.isFinite(ap.lng))
                    continue;
                const apt = geo.projectRobinson(ap.lat, ap.lng, mapX, mapY, mapW, mapH);
                ctx.fillStyle = rgba(theme.accent, 0.32 * animT);
                ctx.beginPath();
                ctx.arc(apt[0], apt[1], 8.5 * pinScale, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = rgba('#FFFFFF', 0.4 + 0.6 * animT);
                ctx.beginPath();
                ctx.arc(apt[0], apt[1], 3.4 * pinScale, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        // 3. World % + Countries + Flags Strip
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 94px ${SANS_FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(`${fs.worldPct}%`, leftX, 664);
        ctx.fillText(String(fs.countriesCount), 500, 664);
        ctx.fillStyle = 'rgba(255,255,255,0.62)';
        ctx.font = `700 22px ${SANS_FONT}`;
        drawTrackedText(ctx, 'OF THE WORLD', leftX, 702, 3.6, 'left');
        drawTrackedText(ctx, fs.countriesCount === 1 ? 'COUNTRY' : 'COUNTRIES', 500, 702, 3.6, 'left');
        drawFlagsStrip(ctx, fs.countries, leftX, 784, contentW, opts.flagShape, opts.flagStack, 'left', theme.bg, SANS_FONT, opts.animProgress);
        // 4. Full-Row Flight Passport Banner below country list
        const bannerY = 856;
        const bannerH = 126;
        ctx.save();
        ctx.fillStyle = rgba('#000000', 0.25);
        ctx.fillRect(0, bannerY, W, bannerH);
        ctx.strokeStyle = rgba('#FFFFFF', 0.09);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, bannerY);
        ctx.lineTo(W, bannerY);
        ctx.moveTo(0, bannerY + bannerH);
        ctx.lineTo(W, bannerY + bannerH);
        ctx.stroke();
        const bannerTitle = `${stats.periodLabel} FLIGHT PASSPORT`;
        const bannerTitleSize = fitText(ctx, bannerTitle, 830, 42, 30, '400', SANS_FONT, 2.4);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `400 ${bannerTitleSize}px ${SANS_FONT}`;
        ctx.textBaseline = 'middle';
        drawTrackedText(ctx, bannerTitle, leftX, bannerY + 49, 2.4, 'left');
        drawMiniPassportBooklet(ctx, leftX, bannerY + 83, 28, 18, 'rgba(255,255,255,0.62)', mixHex(theme.bg, '#000000', 0.25));
        ctx.fillStyle = 'rgba(255,255,255,0.58)';
        ctx.font = `600 19px ${SANS_FONT}`;
        drawTrackedText(ctx, 'PASSPORT \u2022 PASS \u2022 PASAPORTE', leftX + 40, bannerY + 93, 2.4, 'left');
        // Right rounded-square badge with passport biometric chip symbol
        const badgeSize = 76;
        const badgeX = leftX + contentW - badgeSize; // 940
        const badgeY = bannerY + Math.round((bannerH - badgeSize) / 2); // 881
        const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeSize, badgeY + badgeSize);
        badgeGrad.addColorStop(0, mixHex(theme.accent, '#ffffff', 0.68));
        badgeGrad.addColorStop(0.5, '#f0f4ff');
        badgeGrad.addColorStop(1, mixHex(theme.map, '#ffffff', 0.62));
        ctx.fillStyle = badgeGrad;
        roundRect(ctx, badgeX, badgeY, badgeSize, badgeSize, 18);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.48)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        drawBiometricChip(ctx, badgeX + 15, badgeY + 23, 46, 30, mixHex(theme.bg, '#080c1c', 0.65), 2.6);
        ctx.restore();
        // 5. Hero Flights Count + Dashed Passport Stamp Box
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 152px ${SANS_FONT}`;
        ctx.fillText(String(fs.flightsCount), leftX - 4, 1180);
        ctx.fillStyle = 'rgba(255,255,255,0.62)';
        ctx.font = `700 25px ${SANS_FONT}`;
        drawTrackedText(ctx, fs.flightsCount === 1 ? 'FLIGHT' : 'FLIGHTS', leftX + 2, 1226, 4.4, 'left');
        const stX = 532;
        const stY = 1020;
        const stW = 484;
        const stH = 224;
        ctx.save();
        ctx.fillStyle = rgba('#FFFFFF', 0.04);
        roundRect(ctx, stX, stY, stW, stH, 24);
        ctx.fill();
        ctx.setLineDash([7, 7]);
        ctx.strokeStyle = rgba(mixHex(theme.accent, '#ffffff', 0.45), 0.52);
        ctx.lineWidth = 2.4;
        roundRect(ctx, stX, stY, stW, stH, 24);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = rgba('#FFFFFF', 0.16);
        ctx.lineWidth = 1.2;
        roundRect(ctx, stX + 10, stY + 10, stW - 20, stH - 20, 17);
        ctx.stroke();
        ctx.restore();
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.font = `700 17px ${MONO_FONT}`;
        ctx.fillText('ISSUED', stX + 30, stY + 46);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 21px ${MONO_FONT}`;
        ctx.fillText(formatStampDate(stats.today), stX + stW - 30, stY + 46);
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.font = `700 17px ${MONO_FONT}`;
        ctx.fillText('HOLDER', stX + 30, stY + 102);
        const upperHolder = stats.holderName.toUpperCase();
        const hSize = fitText(ctx, upperHolder, stW - 60, 32, 20, '700', MONO_FONT);
        ctx.fillStyle = mixHex(theme.accent, '#ffffff', 0.55);
        ctx.font = `700 ${hSize}px ${MONO_FONT}`;
        ctx.fillText(upperHolder, stX + 30, stY + 140);
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.font = `700 17px ${MONO_FONT}`;
        ctx.fillText('ID', stX + 30, stY + 190);
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.font = `700 20px ${MONO_FONT}`;
        ctx.fillText(makePassportId(stats.holderName, stats.periodLabel), stX + 66, stY + 190);
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.font = `700 17px ${MONO_FONT}`;
        ctx.fillText(`BASE ${stats.homeAirport || '---'}`, stX + stW - 30, stY + 190);
        // 6. 2x2 Stats Grid (aligned cleanly to x = 64..1016)
        const topAirports = fs.airports
            .slice(0, 3)
            .map((a) => a.code)
            .join(' \u2022 ') || '\u2014';
        const topAirlines = fs.airlines
            .slice(0, 2)
            .map((a) => a.name)
            .join(', ') || '\u2014';
        const tiles = [
            {
                label: 'DISTANCE',
                tokens: [{ num: fs.distanceVal.toLocaleString('en-US'), unit: stats.unit }],
                tokenOpts: { unitKerning: 7, unitScale: 0.78 },
                sub: fs.flightsCount > 0 ? `${fs.earthLaps}\u00d7 Earth circumference` : 'No flights in range',
            },
            {
                label: 'AIRPORTS',
                value: String(fs.airportsCount),
                sub: topAirports,
            },
            {
                label: 'TIME IN THE AIR',
                tokens: fs.airDuration.tokens,
                tokenOpts: { unitKerning: 2, unitScale: 0.84, tokenGap: 12 },
                sub: fs.durationMin > 0
                    ? `${fs.airDuration.totalHours.toLocaleString('en-US')} hours in flight`
                    : 'No flight time',
            },
            {
                label: 'AIRLINES',
                value: String(fs.airlinesCount),
                sub: topAirlines,
            },
        ];
        const gx0 = leftX;
        const gy0 = 1288;
        const gw = 464;
        const gh = 186;
        const ggap = 24;
        for (let ti = 0; ti < tiles.length; ti++) {
            const col = ti % 2;
            const row = Math.floor(ti / 2);
            const tx = gx0 + col * (gw + ggap);
            const ty = gy0 + row * (gh + ggap);
            const tile = tiles[ti];
            ctx.save();
            ctx.fillStyle = rgba('#FFFFFF', 0.055);
            roundRect(ctx, tx, ty, gw, gh, 28);
            ctx.fill();
            ctx.strokeStyle = rgba('#FFFFFF', 0.11);
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
            ctx.textAlign = 'left';
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.font = `700 20px ${SANS_FONT}`;
            drawTrackedText(ctx, tile.label, tx + 32, ty + 48, 3, 'left');
            if (tile.tokens) {
                drawMetricTokens(ctx, tile.tokens, tx + 32, ty + 114, gw - 64, SANS_FONT, {
                    startSize: 54,
                    minSize: 32,
                    numWeight: '800',
                    unitWeight: '300',
                    ...tile.tokenOpts,
                });
            }
            else {
                const valSize = fitText(ctx, tile.value || '', gw - 64, 54, 34, '800', SANS_FONT);
                ctx.fillStyle = '#FFFFFF';
                ctx.font = `800 ${valSize}px ${SANS_FONT}`;
                ctx.fillText(tile.value || '', tx + 32, ty + 114);
            }
            let sub = tile.sub;
            if (sub.length > 28)
                sub = `${sub.slice(0, 26)}\u2026`;
            ctx.fillStyle = rgba(mixHex(theme.accent, '#ffffff', 0.52), 0.85);
            ctx.font = `600 21px ${SANS_FONT}`;
            ctx.fillText(sub, tx + 32, ty + 154);
        }
        // 7. Full-width 2x44 MRZ Coded String (flush with leftX..leftX+contentW card borders)
        const mrz = formatMrz(stats, 'flights');
        ctx.fillStyle = rgba(mixHex(theme.accent, '#ffffff', 0.68), 0.56);
        ctx.font = `600 22px ${MONO_FONT}`;
        drawFullWidthMrz(ctx, mrz[0], leftX, 1776, contentW);
        drawFullWidthMrz(ctx, mrz[1], leftX, 1824, contentW);
    }
    function drawHotelMetricIcon(ctx, type, cx, cy, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (type === 'bed') {
            ctx.beginPath();
            ctx.moveTo(cx - 16, cy + 8);
            ctx.lineTo(cx - 16, cy - 8);
            ctx.moveTo(cx - 16, cy + 2);
            ctx.lineTo(cx + 16, cy + 2);
            ctx.lineTo(cx + 16, cy + 8);
            ctx.moveTo(cx - 13, cy + 2);
            ctx.lineTo(cx - 13, cy - 4);
            ctx.lineTo(cx - 3, cy - 4);
            ctx.lineTo(cx - 3, cy + 2);
            ctx.moveTo(cx, cy - 4);
            ctx.lineTo(cx + 13, cy - 4);
            ctx.lineTo(cx + 16, cy + 2);
            ctx.stroke();
        }
        else if (type === 'pin') {
            ctx.beginPath();
            ctx.arc(cx, cy - 3, 9, Math.PI, 0, false);
            ctx.lineTo(cx, cy + 12);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy - 3, 3, 0, Math.PI * 2);
            ctx.stroke();
        }
        else {
            ctx.beginPath();
            ctx.arc(cx, cy, 12, 0, Math.PI * 2);
            ctx.ellipse(cx, cy, 5.5, 12, 0, 0, Math.PI * 2);
            ctx.moveTo(cx - 12, cy);
            ctx.lineTo(cx + 12, cy);
            ctx.stroke();
        }
        ctx.restore();
    }
    function renderHotelsCard(canvas, stats, theme, opts) {
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        const W = BASE_W;
        const H = BASE_H;
        const leftX = 64;
        const contentW = 952;
        const animT = easeOutCubic(opts.animProgress);
        // 1. Deep Emerald / Custom Gradient Background
        const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
        bgGrad.addColorStop(0, mixHex(theme.bg, '#103b30', 0.22));
        bgGrad.addColorStop(0.55, theme.bg);
        bgGrad.addColorStop(1, mixHex(theme.bg, '#020907', 0.55));
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
        const aurora = ctx.createRadialGradient(W * 0.5, 190, 30, W * 0.5, 190, 640);
        aurora.addColorStop(0, rgba(theme.accent, 0.16));
        aurora.addColorStop(1, rgba(theme.bg, 0));
        ctx.fillStyle = aurora;
        ctx.fillRect(0, 0, W, 920);
        ctx.save();
        ctx.strokeStyle = rgba('#FFFFFF', 0.04);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(W / 2, 460, 420, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(W / 2, 460, 520, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        // 2. Top Header
        ctx.textBaseline = 'middle';
        ctx.fillStyle = rgba(mixHex(theme.accent, '#ffffff', 0.45), 0.9);
        ctx.font = `700 24px ${SANS_FONT}`;
        drawTrackedText(ctx, `${stats.periodLabel}  \u00b7  HOTEL PASSPORT`, W / 2, 86, 4.4, 'center');
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.font = `italic 34px ${SERIF_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('Nights  \u00b7  N\u00e4chte  \u00b7  Noches', W / 2, 138);
        // 3. Dot-Matrix Robinson World Map
        const mapX = 56;
        const mapY = 205;
        const mapW = 968;
        const mapH = 486;
        const geo = window.WORLD_GEO;
        const hs = stats.hotelStats;
        const visitedSet = {};
        for (const c of hs.countries)
            visitedSet[c] = true;
        if (geo && geo.DOT_MATRIX) {
            const dm = geo.DOT_MATRIX;
            const dotCodes = getDotCountries();
            const cols = dm.cols;
            const rows = dm.rows;
            const mutedDot = rgba(mixHex(theme.map, '#ffffff', 0.25), 0.36);
            const activeDot = mixHex(theme.accent, '#ffffff', 0.28);
            for (let r = 0; r < rows; r++) {
                const hex = dm.hexRows[r] || '';
                const dy = mapY + ((r + 0.5) / rows) * mapH;
                for (let c = 0; c < cols; c++) {
                    const nib = parseInt(hex[c >> 2] || '0', 16);
                    if (!((nib >> (3 - (c & 3))) & 1))
                        continue;
                    const dx = mapX + ((c + 0.5) / cols) * mapW;
                    const code = dotCodes[r * cols + c];
                    const isVisitedDot = Boolean(code && visitedSet[code]);
                    ctx.fillStyle = isVisitedDot ? activeDot : mutedDot;
                    ctx.beginPath();
                    ctx.arc(dx, dy, isVisitedDot ? 2.85 : 2.35, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            // Glowing stay markers (bloom smoothly on filter transition)
            const glowRadius = 20 * (0.4 + 0.6 * animT);
            const coreRadius = 4.2 * (0.55 + 0.45 * animT);
            for (const mk of hs.markers) {
                const mpt = geo.projectRobinson(mk.lat, mk.lng, mapX, mapY, mapW, mapH);
                const radGrad = ctx.createRadialGradient(mpt[0], mpt[1], 1, mpt[0], mpt[1], glowRadius);
                radGrad.addColorStop(0, rgba(theme.accent, 0.85 * animT));
                radGrad.addColorStop(0.45, rgba(theme.accent, 0.28 * animT));
                radGrad.addColorStop(1, rgba(theme.accent, 0));
                ctx.fillStyle = radGrad;
                ctx.beginPath();
                ctx.arc(mpt[0], mpt[1], glowRadius, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = rgba('#FFFFFF', 0.35 + 0.65 * animT);
                ctx.beginPath();
                ctx.arc(mpt[0], mpt[1], coreRadius, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        // 4. Flags Strip (uses shared Circle/Rect & Stacking options)
        drawFlagsStrip(ctx, hs.countries, leftX, 782, contentW, opts.flagShape, opts.flagStack, 'center', theme.bg, SANS_FONT, opts.animProgress);
        // 5. Frosted Glass Inner Card (width = 952, flush with x = 64..1016)
        const cx = leftX;
        const cy = 878;
        const cw = contentW;
        const ch = 758;
        ctx.save();
        const cardGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
        cardGrad.addColorStop(0, rgba('#FFFFFF', 0.085));
        cardGrad.addColorStop(1, rgba('#FFFFFF', 0.035));
        ctx.fillStyle = cardGrad;
        roundRect(ctx, cx, cy, cw, ch, 40);
        ctx.fill();
        ctx.strokeStyle = rgba('#FFFFFF', 0.16);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.font = `700 20px ${SANS_FONT}`;
        drawTrackedText(ctx, 'HOLDER', cx + 56, cy + 78, 3.6, 'left');
        const upperHolder = stats.holderName.toUpperCase();
        const nameSize = fitText(ctx, upperHolder, cw - 240, 38, 24, '700', SANS_FONT);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${nameSize}px ${SANS_FONT}`;
        ctx.fillText(upperHolder, cx + 56, cy + 128);
        drawRosetteSeal(ctx, cx + cw - 92, cy + 96, 44, theme.accent, 0.35);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 132px ${SANS_FONT}`;
        ctx.fillText(String(hs.nightsCount), cx + 56, cy + 322);
        ctx.fillText(String(hs.placesCount), cx + 520, cy + 322);
        ctx.fillStyle = 'rgba(255,255,255,0.62)';
        ctx.font = `700 24px ${SANS_FONT}`;
        drawTrackedText(ctx, hs.nightsCount === 1 ? 'NIGHT' : 'NIGHTS', cx + 56, cy + 368, 4.2, 'left');
        drawTrackedText(ctx, hs.placesCount === 1 ? 'PLACE' : 'PLACES', cx + 520, cy + 368, 4.2, 'left');
        const awayLabel = hs.nightsCount === 0
            ? 'No stays recorded'
            : hs.nightsCount < 7
                ? `${hs.nightsCount}${hs.nightsCount === 1 ? ' night away' : ' nights away'}`
                : `${hs.weeksAway}${hs.weeksAway === '1' ? ' week away' : ' weeks away'}`;
        ctx.font = `600 24px ${SANS_FONT}`;
        const pillW = ctx.measureText(awayLabel).width + 64;
        ctx.save();
        ctx.fillStyle = rgba(theme.accent, 0.14);
        roundRect(ctx, cx + 56, cy + 402, pillW, 48, 24);
        ctx.fill();
        ctx.strokeStyle = rgba(theme.accent, 0.35);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(cx + 84, cy + 426, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.textBaseline = 'middle';
        ctx.fillStyle = mixHex(theme.accent, '#ffffff', 0.55);
        ctx.font = `600 23px ${SANS_FONT}`;
        ctx.fillText(awayLabel, cx + 104, cy + 427);
        const divGrad = ctx.createLinearGradient(cx + 48, 0, cx + cw - 48, 0);
        divGrad.addColorStop(0, 'rgba(255,255,255,0.03)');
        divGrad.addColorStop(0.5, 'rgba(255,255,255,0.18)');
        divGrad.addColorStop(1, 'rgba(255,255,255,0.03)');
        ctx.strokeStyle = divGrad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx + 48, cy + 494);
        ctx.lineTo(cx + cw - 48, cy + 494);
        ctx.stroke();
        const cols3 = [
            { icon: 'bed', value: String(hs.staysCount), label: hs.staysCount === 1 ? 'STAY' : 'STAYS' },
            { icon: 'pin', value: String(hs.citiesCount), label: hs.citiesCount === 1 ? 'CITY' : 'CITIES' },
            { icon: 'globe', value: String(hs.countriesCount), label: hs.countriesCount === 1 ? 'COUNTRY' : 'COUNTRIES' },
        ];
        const colW = cw / 3;
        ctx.textBaseline = 'alphabetic';
        for (let k = 0; k < cols3.length; k++) {
            const colCx = cx + colW * (k + 0.5);
            drawHotelMetricIcon(ctx, cols3[k].icon, colCx, cy + 554, mixHex(theme.accent, '#ffffff', 0.4));
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `800 58px ${SANS_FONT}`;
            ctx.fillText(cols3[k].value, colCx, cy + 640);
            ctx.fillStyle = 'rgba(255,255,255,0.58)';
            ctx.font = `700 20px ${SANS_FONT}`;
            drawTrackedText(ctx, cols3[k].label, colCx, cy + 682, 3.2, 'center');
        }
        // 6. Full-Width 2x44 MRZ Footer (matching Flights MRZ baseline & left/right borders)
        const mrz = formatMrz(stats, 'hotels');
        ctx.fillStyle = rgba(mixHex(theme.accent, '#ffffff', 0.68), 0.56);
        ctx.font = `600 22px ${MONO_FONT}`;
        drawFullWidthMrz(ctx, mrz[0], leftX, 1776, contentW);
        drawFullWidthMrz(ctx, mrz[1], leftX, 1824, contentW);
    }
    function isReducedMotion() {
        return (Boolean(state.hostContext?.appearance?.reducedMotion) ||
            (typeof window.matchMedia === 'function' &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches));
    }
    function paintFrame(stats, animProgress) {
        const flightsWrap = document.getElementById('pp-wrap-flights');
        const hotelsWrap = document.getElementById('pp-wrap-hotels');
        const flightsCanvas = document.getElementById('pp-canvas-flights');
        const hotelsCanvas = document.getElementById('pp-canvas-hotels');
        if (!flightsWrap || !hotelsWrap || !flightsCanvas || !hotelsCanvas)
            return;
        const showFlights = state.mode === 'flights' || state.mode === 'both';
        const showHotels = state.mode === 'hotels' || state.mode === 'both';
        flightsWrap.hidden = !showFlights;
        hotelsWrap.hidden = !showHotels;
        const renderOpts = {
            flagShape: state.flagShape,
            flagStack: state.flagStack,
            animProgress,
        };
        if (showFlights)
            renderFlightsCard(flightsCanvas, stats, state.flightsTheme, renderOpts);
        if (showHotels)
            renderHotelsCard(hotelsCanvas, stats, state.hotelsTheme, renderOpts);
    }
    function pulseVisibleCards() {
        if (isReducedMotion())
            return;
        const ids = ['pp-wrap-flights', 'pp-wrap-hotels'];
        for (const id of ids) {
            const el = document.getElementById(id);
            if (!el || el.hidden)
                continue;
            el.classList.remove('pp-entering');
            void el.offsetWidth;
            el.classList.add('pp-entering');
        }
    }
    function syncCardImageOverlays() {
        const flightsWrap = document.getElementById('pp-wrap-flights');
        const hotelsWrap = document.getElementById('pp-wrap-hotels');
        const flightsCanvas = document.getElementById('pp-canvas-flights');
        const hotelsCanvas = document.getElementById('pp-canvas-hotels');
        const flightsImg = document.getElementById('pp-img-flights');
        const hotelsImg = document.getElementById('pp-img-hotels');
        if (flightsWrap && flightsCanvas && flightsImg && !flightsWrap.hidden) {
            void setImageFromCanvas(flightsImg, atExportQuality(flightsCanvas));
        }
        if (hotelsWrap && hotelsCanvas && hotelsImg && !hotelsWrap.hidden) {
            void setImageFromCanvas(hotelsImg, atExportQuality(hotelsCanvas));
        }
    }
    /** The canvas itself for Full HD, or a two-thirds size copy of it for HD. */
    function atExportQuality(canvas) {
        if (state.exportQuality !== 'hd')
            return canvas;
        const small = document.createElement('canvas');
        small.width = Math.round((canvas.width * 2) / 3);
        small.height = Math.round((canvas.height * 2) / 3);
        const ctx = small.getContext('2d');
        if (!ctx)
            return canvas;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(canvas, 0, 0, small.width, small.height);
        return small;
    }
    const imageUrls = new WeakMap();
    const imageRequests = new WeakMap();
    /**
     * Shows the canvas in an image through a short blob: link. A base64 data URL would be copied
     * along with the picture, which can hang the browser. Resolves to null if it was superseded
     * or could not be encoded.
     */
    async function setImageFromCanvas(img, canvas) {
        const request = (imageRequests.get(img) || 0) + 1;
        imageRequests.set(img, request);
        try {
            const blob = await canvasToBlob(canvas);
            if (imageRequests.get(img) !== request)
                return null;
            const url = URL.createObjectURL(blob);
            const previous = imageUrls.get(img);
            imageUrls.set(img, url);
            img.src = url;
            if (previous)
                URL.revokeObjectURL(previous);
            return url;
        }
        catch {
            return null;
        }
    }
    /** Swaps the cards for a message when there is nothing on them, and sets Copy and Export. */
    function updateAvailability(stats) {
        const flightsShown = state.mode !== 'hotels';
        const hotelsShown = state.mode !== 'flights';
        const nothing = !(flightsShown && stats.flightStats.flightsCount > 0) &&
            !(hotelsShown && stats.hotelStats.staysCount > 0);
        // While trips are still arriving, an empty card may yet fill up.
        const isEmpty = nothing && !state.loadingMore;
        const empty = document.getElementById('pp-empty');
        const cards = document.getElementById('pp-cards');
        empty.hidden = !isEmpty;
        cards.hidden = isEmpty;
        if (isEmpty) {
            const all = [
                ...(flightsShown ? state.data?.flights || [] : []),
                ...(hotelsShown ? state.data?.stays || [] : []),
            ];
            const noun = state.mode === 'flights' ? 'flights' : state.mode === 'hotels' ? 'hotel stays' : 'flights or stays';
            const text = document.getElementById('pp-empty-text');
            const reset = document.getElementById('pp-empty-reset');
            reset.hidden = all.length === 0;
            if (all.length === 0) {
                text.textContent = `No ${noun} in your trips yet.`;
            }
            else if (all.every((item) => item.isArchived)) {
                text.textContent = `Your ${noun} are all in archived trips.`;
                reset.textContent = 'Show archived trips';
            }
            else {
                text.textContent = `No ${noun} match these filters.`;
                reset.textContent = 'Reset filters';
            }
        }
        for (const id of ['pp-copy-btn', 'pp-export-btn']) {
            document.getElementById(id).disabled = isEmpty || state.loadingMore;
        }
    }
    function resetFilters() {
        const onlyArchived = [
            ...(state.mode !== 'hotels' ? state.data?.flights || [] : []),
            ...(state.mode !== 'flights' ? state.data?.stays || [] : []),
        ].every((item) => item.isArchived);
        state.status = 'all';
        state.year = 'all';
        state.ignoreArchived = !onlyArchived;
        refreshYears();
        applyToolbarState();
        savePrefs();
        triggerAnimatedRender(true);
    }
    function renderStatic() {
        if (state.rafId) {
            cancelAnimationFrame(state.rafId);
            state.rafId = 0;
        }
        const stats = computeViewStats();
        if (!stats)
            return;
        updateAvailability(stats);
        state.lastRenderedStats = stats;
        paintFrame(stats, 1);
        syncCardImageOverlays();
    }
    function triggerAnimatedRender(pulseCards = false) {
        if (state.rafId) {
            cancelAnimationFrame(state.rafId);
            state.rafId = 0;
        }
        const targetStats = computeViewStats();
        if (!targetStats)
            return;
        updateAvailability(targetStats);
        if (pulseCards) {
            // Ensure visibility toggles before pulsing CSS entrance
            const flightsWrap = document.getElementById('pp-wrap-flights');
            const hotelsWrap = document.getElementById('pp-wrap-hotels');
            if (flightsWrap)
                flightsWrap.hidden = !(state.mode === 'flights' || state.mode === 'both');
            if (hotelsWrap)
                hotelsWrap.hidden = !(state.mode === 'hotels' || state.mode === 'both');
            pulseVisibleCards();
        }
        if (isReducedMotion()) {
            state.lastRenderedStats = targetStats;
            paintFrame(targetStats, 1);
            syncCardImageOverlays();
            return;
        }
        const fromStats = state.lastRenderedStats;
        const startTime = performance.now();
        const duration = 420;
        const step = (now) => {
            const rawT = clamp((now - startTime) / duration, 0, 1);
            const easedT = easeOutCubic(rawT);
            const frameStats = interpolateStats(fromStats, targetStats, easedT);
            paintFrame(frameStats, rawT);
            if (rawT < 1) {
                state.rafId = requestAnimationFrame(step);
            }
            else {
                state.rafId = 0;
                state.lastRenderedStats = targetStats;
                syncCardImageOverlays();
            }
        };
        state.rafId = requestAnimationFrame(step);
    }
    function buildExportCanvas() {
        renderStatic();
        const flightsCanvas = document.getElementById('pp-canvas-flights');
        const hotelsCanvas = document.getElementById('pp-canvas-hotels');
        if (!flightsCanvas || !hotelsCanvas)
            return null;
        if (state.mode === 'flights')
            return atExportQuality(flightsCanvas);
        if (state.mode === 'hotels')
            return atExportQuality(hotelsCanvas);
        const comp = document.createElement('canvas');
        comp.width = 2220;
        comp.height = 1920;
        const ctx = comp.getContext('2d');
        if (!ctx)
            return comp;
        ctx.fillStyle = '#070A14';
        ctx.fillRect(0, 0, comp.width, comp.height);
        ctx.drawImage(flightsCanvas, 0, 0);
        ctx.drawImage(hotelsCanvas, 1140, 0);
        return atExportQuality(comp);
    }
    function canvasToBlob(canvas) {
        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob)
                    resolve(blob);
                else
                    reject(new Error('Failed to encode PNG'));
            }, 'image/png');
        });
    }
    function exportFilename() {
        const y = state.year === 'all' ? 'all-time' : state.year;
        return `travel-passport-${state.mode}-${y}.png`;
    }
    function triggerDownload(url, filename) {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
    function isClipboardWriteAllowedByPolicy() {
        const docAny = document;
        const fp = docAny.featurePolicy || docAny.permissionsPolicy;
        if (fp && typeof fp.allowsFeature === 'function') {
            try {
                return fp.allowsFeature('clipboard-write');
            }
            catch {
                return true;
            }
        }
        return true;
    }
    /** Resolves to false when the frame may not write to the clipboard. */
    function copyCanvasToClipboard(canvas) {
        // Initiate ClipboardItem synchronously before awaiting so iOS Safari / WebKit retains user gesture activation.
        if (isClipboardWriteAllowedByPolicy() && navigator.clipboard && typeof window.ClipboardItem !== 'undefined') {
            try {
                const item = new window.ClipboardItem({ 'image/png': canvasToBlob(canvas) });
                return navigator.clipboard.write([item]).then(() => true, () => false);
            }
            catch {
                // Treated as blocked
            }
        }
        return Promise.resolve(false);
    }
    function flashButtonText(btnId, tempText, defaultText, timerKey, ms = 2200) {
        const btn = document.getElementById(btnId);
        if (!btn)
            return;
        if (state[timerKey]) {
            window.clearTimeout(state[timerKey]);
            state[timerKey] = 0;
        }
        btn.textContent = tempText;
        state[timerKey] = window.setTimeout(() => {
            btn.textContent = defaultText;
            state[timerKey] = 0;
        }, ms);
    }
    function notifyHost(level, msg) {
        if (window.trek && typeof window.trek.notify === 'function') {
            window.trek.notify(level, msg);
        }
    }
    function isTouchOrPhone() {
        return (state.hostContext?.viewport?.formFactor === 'phone' ||
            (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches));
    }
    async function openExportModal(attemptAutoDownload) {
        try {
            const canvas = buildExportCanvas();
            if (!canvas)
                throw new Error('Canvas unavailable');
            const modal = document.getElementById('pp-modal');
            const img = document.getElementById('pp-modal-img');
            const hintEl = document.getElementById('pp-modal-hint');
            const downloadBtn = document.getElementById('pp-modal-download');
            const copyBtn = document.getElementById('pp-modal-copy');
            const url = await setImageFromCanvas(img, canvas);
            if (!url)
                throw new Error('Failed to encode PNG');
            state.modalImageUrl = url;
            if (state.modalCopyBtnTimer) {
                window.clearTimeout(state.modalCopyBtnTimer);
                state.modalCopyBtnTimer = 0;
            }
            if (copyBtn)
                copyBtn.textContent = 'Copy to Clipboard';
            // Inside TREK's sandboxed iframe (allow-scripts allow-forms, opaque origin 'null'), <a download> is blocked.
            const isSandboxedFrame = window !== window.top && window.origin === 'null';
            if (downloadBtn)
                downloadBtn.hidden = isSandboxedFrame;
            if (hintEl) {
                if (isTouchOrPhone()) {
                    hintEl.textContent =
                        'Press and hold the passport image below to Save to Photos or Share, or tap Copy to Clipboard.';
                }
                else if (isSandboxedFrame) {
                    hintEl.textContent =
                        'Right-click the passport image below and choose "Copy image" or "Save image as\u2026" to save the PNG.';
                }
                else {
                    hintEl.textContent =
                        'Download the PNG, copy it to your clipboard, or right-click the image below to save.';
                }
            }
            if (attemptAutoDownload && !isSandboxedFrame) {
                triggerDownload(url, exportFilename());
            }
            modal.hidden = false;
        }
        catch (err) {
            notifyHost('error', err.message || 'Export failed');
        }
    }
    function syncColorInputs() {
        const target = state.colorTarget;
        const activeTheme = target === 'hotels' || (target === 'active' && state.mode === 'hotels')
            ? state.hotelsTheme
            : state.flightsTheme;
        document.getElementById('pp-color-bg').value = activeTheme.bg;
        document.getElementById('pp-color-map').value = activeTheme.map;
        document.getElementById('pp-color-accent').value = activeTheme.accent;
        const swatches = document.querySelectorAll('.pp-swatch');
        for (let i = 0; i < swatches.length; i++) {
            swatches[i].classList.toggle('active', swatches[i].getAttribute('data-preset') === state.presetId);
        }
    }
    function buildPresetsUi() {
        const container = document.getElementById('pp-presets');
        if (!container)
            return;
        container.innerHTML = '';
        for (const preset of PRESETS) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pp-swatch';
            btn.setAttribute('data-preset', preset.id);
            const dot = document.createElement('span');
            dot.className = 'pp-dot';
            dot.style.background = (preset.split ? preset.hotels?.accent : preset.accent) || '#3CE8B5';
            btn.appendChild(dot);
            const label = document.createElement('span');
            label.textContent = preset.name;
            btn.appendChild(label);
            btn.addEventListener('click', () => {
                state.presetId = preset.id;
                if (preset.split && preset.flights && preset.hotels) {
                    state.flightsTheme = { ...preset.flights };
                    state.hotelsTheme = { ...preset.hotels };
                }
                else {
                    const t = {
                        bg: preset.bg || '#0B112B',
                        map: preset.map || '#263473',
                        accent: preset.accent || '#FF6A57',
                    };
                    state.flightsTheme = { ...t };
                    state.hotelsTheme = { ...t };
                }
                syncColorInputs();
                savePrefs();
                triggerAnimatedRender(false);
            });
            container.appendChild(btn);
        }
    }
    function refreshYears() {
        const counted = [
            ...withoutIgnored(state.data?.flights),
            ...withoutIgnored(state.data?.stays),
        ];
        const years = Array.from(new Set(counted.map((item) => item.year).filter(Number.isFinite)));
        populateYears(years.sort((a, b) => b - a));
    }
    function populateYears(years) {
        const sel = document.getElementById('pp-year');
        if (!sel)
            return;
        const existing = state.year;
        sel.innerHTML = '';
        const allOpt = document.createElement('option');
        allOpt.value = 'all';
        allOpt.textContent = 'All Time';
        sel.appendChild(allOpt);
        for (const y of years || []) {
            const opt = document.createElement('option');
            opt.value = String(y);
            opt.textContent = String(y);
            sel.appendChild(opt);
        }
        const hasExisting = Array.from(sel.options).some((o) => o.value === String(existing));
        sel.value = hasExisting ? String(existing) : 'all';
        state.year = sel.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function applyToolbarState() {
        const modeBtns = document.querySelectorAll('[data-mode]');
        for (let i = 0; i < modeBtns.length; i++) {
            modeBtns[i].setAttribute('aria-pressed', modeBtns[i].getAttribute('data-mode') === state.mode ? 'true' : 'false');
        }
        document.querySelectorAll('[data-status]').forEach((btn) => {
            btn.setAttribute('aria-pressed', btn.getAttribute('data-status') === state.status ? 'true' : 'false');
        });
        const archivedBtn = document.getElementById('pp-ignore-archived');
        if (archivedBtn)
            archivedBtn.setAttribute('aria-checked', state.ignoreArchived ? 'true' : 'false');
        const qualityEl = document.getElementById('pp-quality');
        if (qualityEl)
            qualityEl.value = state.exportQuality;
        const activeUnit = effectiveDistanceUnit();
        const unitBtns = document.querySelectorAll('[data-unit]');
        for (let j = 0; j < unitBtns.length; j++) {
            unitBtns[j].setAttribute('aria-pressed', unitBtns[j].getAttribute('data-unit') === activeUnit ? 'true' : 'false');
        }
        const flagShapeBtns = document.querySelectorAll('[data-flag-shape]');
        for (let k = 0; k < flagShapeBtns.length; k++) {
            flagShapeBtns[k].setAttribute('aria-pressed', flagShapeBtns[k].getAttribute('data-flag-shape') === state.flagShape ? 'true' : 'false');
        }
        const flagStackBtn = document.getElementById('pp-flag-stack');
        if (flagStackBtn)
            flagStackBtn.setAttribute('aria-checked', state.flagStack ? 'true' : 'false');
        const holderEl = document.getElementById('pp-holder');
        if (holderEl) {
            holderEl.placeholder = effectiveHolderName();
            if (state.holderOverride)
                holderEl.value = state.holderOverride;
        }
        const homeEl = document.getElementById('pp-home');
        if (homeEl) {
            homeEl.placeholder = effectiveHomeAirport();
            if (state.homeOverride)
                homeEl.value = state.homeOverride;
        }
        syncColorInputs();
    }
    function wireControls() {
        buildPresetsUi();
        document.querySelectorAll('[data-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const nextMode = (btn.getAttribute('data-mode') || 'flights');
                const changed = nextMode !== state.mode;
                state.mode = nextMode;
                if (changed)
                    state.lastRenderedStats = null;
                applyToolbarState();
                savePrefs();
                triggerAnimatedRender(changed);
            });
        });
        document.getElementById('pp-year')?.addEventListener('change', (ev) => {
            const target = ev.currentTarget;
            if (state.year !== target.value) {
                state.year = target.value;
                savePrefs();
                triggerAnimatedRender(false);
            }
        });
        document.querySelectorAll('[data-status]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.status = btn.getAttribute('data-status');
                applyToolbarState();
                savePrefs();
                triggerAnimatedRender(false);
            });
        });
        document.getElementById('pp-ignore-archived')?.addEventListener('click', () => {
            state.ignoreArchived = !state.ignoreArchived;
            refreshYears();
            applyToolbarState();
            savePrefs();
            triggerAnimatedRender(false);
        });
        document.getElementById('pp-customize-btn')?.addEventListener('click', (ev) => {
            const btn = ev.currentTarget;
            const drawer = document.getElementById('pp-drawer');
            const open = drawer.hidden;
            drawer.hidden = !open;
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        document.getElementById('pp-holder')?.addEventListener('input', (ev) => {
            state.holderOverride = ev.currentTarget.value;
            savePrefs();
            renderStatic();
        });
        document.getElementById('pp-home')?.addEventListener('input', (ev) => {
            state.homeOverride = ev.currentTarget.value.toUpperCase();
            savePrefs();
            renderStatic();
        });
        document.querySelectorAll('[data-unit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.unitOverride = btn.getAttribute('data-unit') || 'km';
                applyToolbarState();
                savePrefs();
                triggerAnimatedRender(false);
            });
        });
        document.querySelectorAll('[data-flag-shape]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const nextShape = btn.getAttribute('data-flag-shape') === 'rect' ? 'rect' : 'circle';
                if (nextShape === state.flagShape)
                    return;
                state.flagShape = nextShape;
                applyToolbarState();
                savePrefs();
                triggerAnimatedRender(false);
            });
        });
        document.getElementById('pp-flag-stack')?.addEventListener('click', () => {
            state.flagStack = !state.flagStack;
            applyToolbarState();
            savePrefs();
            triggerAnimatedRender(false);
        });
        document.getElementById('pp-quality')?.addEventListener('change', (ev) => {
            state.exportQuality = ev.currentTarget.value === 'hd' ? 'hd' : 'fhd';
            savePrefs();
            syncCardImageOverlays();
        });
        document.getElementById('pp-color-target')?.addEventListener('change', (ev) => {
            state.colorTarget = ev.currentTarget.value;
            syncColorInputs();
        });
        function onColorChange(key, val) {
            state.presetId = 'custom';
            const t = state.colorTarget;
            const applyFlights = t === 'both' || t === 'flights' || (t === 'active' && state.mode !== 'hotels');
            const applyHotels = t === 'both' || t === 'hotels' || (t === 'active' && state.mode === 'hotels');
            if (applyFlights)
                state.flightsTheme[key] = val;
            if (applyHotels)
                state.hotelsTheme[key] = val;
            syncColorInputs();
            savePrefs();
            renderStatic();
        }
        document.getElementById('pp-color-bg')?.addEventListener('input', (ev) => {
            onColorChange('bg', ev.currentTarget.value);
        });
        document.getElementById('pp-color-map')?.addEventListener('input', (ev) => {
            onColorChange('map', ev.currentTarget.value);
        });
        document.getElementById('pp-color-accent')?.addEventListener('input', (ev) => {
            onColorChange('accent', ev.currentTarget.value);
        });
        document.getElementById('pp-reset-theme')?.addEventListener('click', () => {
            state.presetId = 'classic';
            if (PRESETS[0].flights && PRESETS[0].hotels) {
                state.flightsTheme = { ...PRESETS[0].flights };
                state.hotelsTheme = { ...PRESETS[0].hotels };
            }
            syncColorInputs();
            savePrefs();
            triggerAnimatedRender(false);
        });
        document.getElementById('pp-empty-reset')?.addEventListener('click', resetFilters);
        document.getElementById('pp-export-btn')?.addEventListener('click', () => {
            void openExportModal(true);
        });
        document.getElementById('pp-copy-btn')?.addEventListener('click', () => {
            try {
                const canvas = buildExportCanvas();
                if (!canvas)
                    throw new Error('Canvas unavailable');
                void copyCanvasToClipboard(canvas).then((result) => {
                    if (result) {
                        flashButtonText('pp-copy-btn', '\u2713 Copied!', 'Copy Photo', 'copyBtnTimer');
                        notifyHost('success', 'Passport photo copied to clipboard');
                    }
                    else {
                        void openExportModal(false);
                    }
                });
            }
            catch (err) {
                notifyHost('error', err.message || 'Copy failed');
            }
        });
        document.getElementById('pp-modal-close')?.addEventListener('click', () => {
            const modal = document.getElementById('pp-modal');
            if (modal)
                modal.hidden = true;
        });
        document.getElementById('pp-modal')?.addEventListener('click', (ev) => {
            if (ev.target === ev.currentTarget) {
                ev.currentTarget.hidden = true;
            }
        });
        document.getElementById('pp-modal-download')?.addEventListener('click', () => {
            if (state.modalImageUrl)
                triggerDownload(state.modalImageUrl, exportFilename());
        });
        document.getElementById('pp-modal-copy')?.addEventListener('click', () => {
            try {
                const canvas = buildExportCanvas();
                if (!canvas)
                    throw new Error('Canvas unavailable');
                void copyCanvasToClipboard(canvas).then((result) => {
                    if (result) {
                        flashButtonText('pp-modal-copy', '\u2713 Copied to Clipboard', 'Copy to Clipboard', 'modalCopyBtnTimer');
                        notifyHost('success', 'Passport photo copied to clipboard');
                    }
                    else {
                        const modalImg = document.getElementById('pp-modal-img');
                        if (modalImg && typeof window.getSelection === 'function') {
                            try {
                                const range = document.createRange();
                                range.selectNode(modalImg);
                                const sel = window.getSelection();
                                sel?.removeAllRanges();
                                sel?.addRange(range);
                            }
                            catch {
                                // Ignore selection failure
                            }
                        }
                        const fallbackLabel = isTouchOrPhone() ? 'Hold image \u2192 Copy / Save' : 'Right-click image \u2192 Copy image';
                        flashButtonText('pp-modal-copy', fallbackLabel, 'Copy to Clipboard', 'modalCopyBtnTimer', 3200);
                        notifyHost('info', isTouchOrPhone()
                            ? 'Press and hold the image to copy or save'
                            : 'Right-click the image and choose "Copy image"');
                    }
                });
            }
            catch (err) {
                notifyHost('error', err.message || 'Copy failed');
            }
        });
    }
    function applyInsets(ctx) {
        const insets = ctx?.viewport?.insets || {};
        const docStyle = document.documentElement.style;
        docStyle.setProperty('--trek-inset-top', `${insets.top || 0}px`);
        docStyle.setProperty('--trek-inset-right', `${insets.right || 0}px`);
        docStyle.setProperty('--trek-inset-bottom', `${insets.bottom || 0}px`);
        docStyle.setProperty('--trek-inset-left', `${insets.left || 0}px`);
    }
    async function fetchPassportData() {
        const res = await window.trek.invoke('/data', { method: 'GET' });
        return res && Array.isArray(res.flights) ? res : res?.body || res;
    }
    /** A large history arrives over several requests; keeps asking until every trip is in. */
    async function loadPendingTrips() {
        let pending = state.data?.pendingTrips || 0;
        if (pending <= 0)
            return;
        state.loadingMore = true;
        renderStatic();
        while (pending > 0) {
            showLoadingNote(`Loading ${pending} more trips\u2026`);
            try {
                const next = await fetchPassportData();
                const remaining = next.pendingTrips || 0;
                state.data = next;
                refreshYears();
                applyToolbarState();
                renderStatic();
                // No progress means asking again will not help.
                if (remaining >= pending)
                    break;
                pending = remaining;
            }
            catch {
                break;
            }
        }
        state.loadingMore = false;
        renderStatic();
        showLoadingNote((state.data?.pendingTrips || 0) > 0 ? 'Some trips could not be loaded. Refresh to try again.' : '');
    }
    function showLoadingNote(text) {
        const note = document.getElementById('pp-status');
        note.textContent = text;
        note.className = 'pp-status pp-note';
        note.hidden = !text;
    }
    const LOADING_MESSAGES = [
        'Collecting your trips\u2026',
        'Charting your flights\u2026',
        'Counting your hotel nights\u2026',
        'Stamping your passport\u2026',
        'Almost done\u2026',
    ];
    /** Cycles through the loading messages every second. Returns a function that stops it. */
    function startLoadingMessages() {
        const text = document.getElementById('pp-loading-text');
        let index = 0;
        const timer = window.setInterval(() => {
            if (!text)
                return;
            index = (index + 1) % LOADING_MESSAGES.length;
            text.textContent = LOADING_MESSAGES[index];
            // Restart the entrance animation for the new message.
            text.style.animation = 'none';
            void text.offsetWidth;
            text.style.animation = '';
        }, 1000);
        return () => window.clearInterval(timer);
    }
    async function init() {
        wireControls();
        applyToolbarState();
        const statusEl = document.getElementById('pp-status');
        const cardsEl = document.getElementById('pp-cards');
        if (window.trek && typeof window.trek.onContext === 'function') {
            window.trek.onContext((ctx) => {
                state.hostContext = ctx;
                applyInsets(ctx);
                applyToolbarState();
                if (state.data)
                    renderStatic();
            });
        }
        const stopLoadingMessages = startLoadingMessages();
        try {
            let payload = null;
            if (window.__PASSPORT_BOOT_DATA__) {
                payload = window.__PASSPORT_BOOT_DATA__;
            }
            else if (window.trek && typeof window.trek.invoke === 'function') {
                payload = await fetchPassportData();
            }
            else {
                throw new Error('TREK plugin bridge is unavailable.');
            }
            state.data = payload;
            refreshYears();
            applyToolbarState();
            statusEl.hidden = true;
            cardsEl.hidden = false;
            document.querySelector('.pp-shell')?.classList.remove('pp-is-loading');
            triggerAnimatedRender(true);
            void loadPendingTrips();
            if (document.fonts && document.fonts.ready) {
                void document.fonts.ready.then(() => {
                    if (state.rafId === 0)
                        renderStatic();
                });
            }
        }
        catch (err) {
            statusEl.textContent = `Could not load travel passport: ${err.message || err}`;
            statusEl.className = 'pp-status pp-error';
        }
        finally {
            stopLoadingMessages();
        }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            void init();
        });
    }
    else {
        void init();
    }
})();

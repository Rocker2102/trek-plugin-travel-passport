"use strict";
((root) => {
    'use strict';
    function drawStar(ctx, cx, cy, outerR, innerR, points, rotRad) {
        const step = Math.PI / points;
        let angle = rotRad != null ? rotRad : -Math.PI / 2;
        ctx.beginPath();
        for (let i = 0; i < points * 2; i++) {
            const r = i % 2 === 0 ? outerR : innerR;
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            if (i === 0)
                ctx.moveTo(x, y);
            else
                ctx.lineTo(x, y);
            angle += step;
        }
        ctx.closePath();
        ctx.fill();
    }
    function fillHBands(ctx, x, y, w, h, bands) {
        let totalWeight = 0;
        for (let i = 0; i < bands.length; i++)
            totalWeight += bands[i][1] || 1;
        let cy = y;
        for (let i = 0; i < bands.length; i++) {
            const bh = i === bands.length - 1 ? y + h - cy : (h * (bands[i][1] || 1)) / totalWeight;
            ctx.fillStyle = bands[i][0];
            ctx.fillRect(x, cy, w, bh + 0.5);
            cy += bh;
        }
    }
    function fillVBands(ctx, x, y, w, h, bands) {
        let totalWeight = 0;
        for (let i = 0; i < bands.length; i++)
            totalWeight += bands[i][1] || 1;
        let cx = x;
        for (let i = 0; i < bands.length; i++) {
            const bw = i === bands.length - 1 ? x + w - cx : (w * (bands[i][1] || 1)) / totalWeight;
            ctx.fillStyle = bands[i][0];
            ctx.fillRect(cx, y, bw + 0.5, h);
            cx += bw;
        }
    }
    const H_BANDS = {
        TH: [['#A51931', 1], ['#F4F5F8', 1], ['#2D2A4A', 2], ['#F4F5F8', 1], ['#A51931', 1]],
        NL: [['#AE1C28', 1], ['#FFFFFF', 1], ['#21468B', 1]],
        LU: [['#EA1E2B', 1], ['#FFFFFF', 1], ['#00A1DE', 1]],
        DE: [['#111111', 1], ['#DD0000', 1], ['#FFCE00', 1]],
        AT: [['#ED2939', 1], ['#FFFFFF', 1], ['#ED2939', 1]],
        RU: [['#FFFFFF', 1], ['#0039A6', 1], ['#D52B1E', 1]],
        HU: [['#CD2A3E', 1], ['#FFFFFF', 1], ['#436F4D', 1]],
        BG: [['#FFFFFF', 1], ['#00966E', 1], ['#D62612', 1]],
        PL: [['#FFFFFF', 1], ['#DC143C', 1]],
        ID: [['#CE1126', 1], ['#FFFFFF', 1]],
        MC: [['#CE1126', 1], ['#FFFFFF', 1]],
        UA: [['#0057B7', 1], ['#FFD700', 1]],
        EE: [['#0072CE', 1], ['#111111', 1], ['#FFFFFF', 1]],
        LT: [['#FDB913', 1], ['#006A44', 1], ['#C1272D', 1]],
        LV: [['#9E3039', 2], ['#FFFFFF', 1], ['#9E3039', 2]],
        AM: [['#D90012', 1], ['#0033A0', 1], ['#F2A800', 1]],
        CO: [['#FCD116', 2], ['#003893', 1], ['#CE1126', 1]],
        BO: [['#D52B1E', 1], ['#F9E300', 1], ['#007934', 1]],
        MU: [['#EA2839', 1], ['#1A206D', 1], ['#FFD500', 1], ['#00A551', 1]],
    };
    const V_BANDS = {
        FR: [['#0055A4', 1], ['#FFFFFF', 1], ['#EF4135', 1]],
        IT: [['#009246', 1], ['#FFFFFF', 1], ['#CE2B37', 1]],
        BE: [['#111111', 1], ['#FAE042', 1], ['#ED2939', 1]],
        IE: [['#169B62', 1], ['#FFFFFF', 1], ['#FF883E', 1]],
        RO: [['#002B7F', 1], ['#FCD116', 1], ['#CE1126', 1]],
        PE: [['#D91023', 1], ['#FFFFFF', 1], ['#D91023', 1]],
        VA: [['#FFE000', 1], ['#FFFFFF', 1]],
    };
    const NORDIC = {
        IS: { bg: '#02529C', outer: '#FFFFFF', inner: '#DC1E35' },
        FO: { bg: '#FFFFFF', outer: '#005EB8', inner: '#EF3340' },
        NO: { bg: '#BA0C2F', outer: '#FFFFFF', inner: '#00205B' },
        DK: { bg: '#C8102E', outer: '#FFFFFF', inner: null },
        SE: { bg: '#006AA7', outer: '#FECC02', inner: null },
        FI: { bg: '#FFFFFF', outer: '#002F6C', inner: null },
    };
    function drawNordic(ctx, x, y, w, h, spec) {
        ctx.fillStyle = spec.bg;
        ctx.fillRect(x, y, w, h);
        const crossX = x + w * 0.36;
        const crossY = y + h * 0.5;
        const outerThick = Math.min(w, h) * 0.24;
        ctx.fillStyle = spec.outer;
        ctx.fillRect(crossX - outerThick / 2, y, outerThick, h);
        ctx.fillRect(x, crossY - outerThick / 2, w, outerThick);
        if (spec.inner) {
            const innerThick = outerThick * 0.54;
            ctx.fillStyle = spec.inner;
            ctx.fillRect(crossX - innerThick / 2, y, innerThick, h);
            ctx.fillRect(x, crossY - innerThick / 2, w, innerThick);
        }
    }
    function drawUnionJack(ctx, x, y, w, h) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.fillStyle = '#012169';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.min(w, h) * 0.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y + h);
        ctx.moveTo(x + w, y);
        ctx.lineTo(x, y + h);
        ctx.stroke();
        ctx.strokeStyle = '#C8102E';
        ctx.lineWidth = Math.min(w, h) * 0.08;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y + h);
        ctx.moveTo(x + w, y);
        ctx.lineTo(x, y + h);
        ctx.stroke();
        const cw = Math.min(w, h) * 0.32;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + w / 2 - cw / 2, y, cw, h);
        ctx.fillRect(x, y + h / 2 - cw / 2, w, cw);
        const rw = cw * 0.58;
        ctx.fillStyle = '#C8102E';
        ctx.fillRect(x + w / 2 - rw / 2, y, rw, h);
        ctx.fillRect(x, y + h / 2 - rw / 2, w, rw);
        ctx.restore();
    }
    function drawCrescent(ctx, cx, cy, r, offsetX, fgColor, bgColor) {
        ctx.fillStyle = fgColor;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bgColor;
        ctx.beginPath();
        ctx.arc(cx + offsetX, cy, r * 0.84, 0, Math.PI * 2);
        ctx.fill();
    }
    function drawFlagArt(ctx, rawCode, x, y, w, h) {
        const code = String(rawCode || '').trim().toUpperCase();
        const minD = Math.min(w, h);
        if (H_BANDS[code]) {
            fillHBands(ctx, x, y, w, h, H_BANDS[code]);
            return;
        }
        if (V_BANDS[code]) {
            fillVBands(ctx, x, y, w, h, V_BANDS[code]);
            if (code === 'VA') {
                ctx.fillStyle = '#D4AF37';
                ctx.beginPath();
                ctx.arc(x + w * 0.74, y + h * 0.52, minD * 0.14, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#C8102E';
                ctx.beginPath();
                ctx.arc(x + w * 0.74, y + h * 0.44, minD * 0.06, 0, Math.PI * 2);
                ctx.fill();
            }
            return;
        }
        if (NORDIC[code]) {
            drawNordic(ctx, x, y, w, h, NORDIC[code]);
            return;
        }
        switch (code) {
            case 'IN': {
                fillHBands(ctx, x, y, w, h, [['#FF9933', 1], ['#FFFFFF', 1], ['#138808', 1]]);
                const cx = x + w / 2;
                const cy = y + h / 2;
                const cr = minD * 0.135;
                ctx.strokeStyle = '#000080';
                ctx.lineWidth = Math.max(1, minD * 0.03);
                ctx.beginPath();
                ctx.arc(cx, cy, cr, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = '#000080';
                ctx.beginPath();
                ctx.arc(cx, cy, cr * 0.24, 0, Math.PI * 2);
                ctx.fill();
                for (let i = 0; i < 12; i++) {
                    const a = (i * Math.PI) / 6;
                    ctx.beginPath();
                    ctx.moveTo(cx - Math.cos(a) * cr, cy - Math.sin(a) * cr);
                    ctx.lineTo(cx + Math.cos(a) * cr, cy + Math.sin(a) * cr);
                    ctx.stroke();
                }
                return;
            }
            case 'JP': {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#BC002D';
                ctx.beginPath();
                ctx.arc(x + w / 2, y + h / 2, minD * 0.3, 0, Math.PI * 2);
                ctx.fill();
                return;
            }
            case 'CH': {
                ctx.fillStyle = '#DA291C';
                ctx.fillRect(x, y, w, h);
                const arm = minD * 0.56;
                const thick = minD * 0.19;
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x + w / 2 - thick / 2, y + h / 2 - arm / 2, thick, arm);
                ctx.fillRect(x + w / 2 - arm / 2, y + h / 2 - thick / 2, arm, thick);
                return;
            }
            case 'SG': {
                fillHBands(ctx, x, y, w, h, [['#EF3340', 1], ['#FFFFFF', 1]]);
                drawCrescent(ctx, x + w * 0.25, y + h * 0.25, minD * 0.16, minD * 0.055, '#FFFFFF', '#EF3340');
                ctx.fillStyle = '#FFFFFF';
                const sx = x + w * 0.34;
                const sy = y + h * 0.25;
                const sr = minD * 0.09;
                for (let i = 0; i < 5; i++) {
                    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
                    drawStar(ctx, sx + Math.cos(a) * sr, sy + Math.sin(a) * sr, minD * 0.036, minD * 0.015, 5);
                }
                return;
            }
            case 'VN': {
                ctx.fillStyle = '#DA251D';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#FFFF00';
                drawStar(ctx, x + w / 2, y + h / 2, minD * 0.28, minD * 0.11, 5);
                return;
            }
            case 'HK': {
                ctx.fillStyle = '#DE2910';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#FFFFFF';
                const cx = x + w / 2;
                const cy = y + h / 2;
                for (let i = 0; i < 5; i++) {
                    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.rotate(a);
                    ctx.beginPath();
                    ctx.ellipse(0, -minD * 0.17, minD * 0.065, minD * 0.14, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
                return;
            }
            case 'MY': {
                const stripes = [];
                for (let i = 0; i < 14; i++)
                    stripes.push([i % 2 === 0 ? '#CC0001' : '#FFFFFF', 1]);
                fillHBands(ctx, x, y, w, h, stripes);
                const cw = w * 0.5;
                const ch = (h * 8) / 14;
                ctx.fillStyle = '#010066';
                ctx.fillRect(x, y, cw, ch);
                drawCrescent(ctx, x + cw * 0.4, y + ch * 0.5, ch * 0.34, ch * 0.11, '#FFCC00', '#010066');
                ctx.fillStyle = '#FFCC00';
                drawStar(ctx, x + cw * 0.64, y + ch * 0.5, ch * 0.23, ch * 0.1, 14);
                return;
            }
            case 'KW': {
                fillHBands(ctx, x, y, w, h, [['#007A3D', 1], ['#FFFFFF', 1], ['#CE1126', 1]]);
                ctx.fillStyle = '#111111';
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + w * 0.28, y + h / 3);
                ctx.lineTo(x + w * 0.28, y + (h * 2) / 3);
                ctx.lineTo(x, y + h);
                ctx.closePath();
                ctx.fill();
                return;
            }
            case 'AE': {
                fillHBands(ctx, x, y, w, h, [['#00732F', 1], ['#FFFFFF', 1], ['#111111', 1]]);
                ctx.fillStyle = '#FF0000';
                ctx.fillRect(x, y, w * 0.26, h);
                return;
            }
            case 'OM': {
                fillHBands(ctx, x, y, w, h, [['#FFFFFF', 1], ['#DB161B', 1], ['#008000', 1]]);
                ctx.fillStyle = '#DB161B';
                ctx.fillRect(x, y, w * 0.28, h);
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = Math.max(1.2, minD * 0.04);
                ctx.beginPath();
                ctx.moveTo(x + w * 0.08, y + h * 0.16);
                ctx.lineTo(x + w * 0.2, y + h * 0.34);
                ctx.moveTo(x + w * 0.2, y + h * 0.16);
                ctx.lineTo(x + w * 0.08, y + h * 0.34);
                ctx.stroke();
                return;
            }
            case 'QA': {
                ctx.fillStyle = '#8A1538';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.moveTo(x, y);
                const edge = x + w * 0.3;
                const tip = x + w * 0.4;
                const teeth = 9;
                for (let i = 0; i < teeth; i++) {
                    ctx.lineTo(edge, y + (h * i) / teeth);
                    ctx.lineTo(tip, y + (h * (i + 0.5)) / teeth);
                }
                ctx.lineTo(edge, y + h);
                ctx.lineTo(x, y + h);
                ctx.closePath();
                ctx.fill();
                return;
            }
            case 'SA': {
                ctx.fillStyle = '#006C35';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x + w * 0.25, y + h * 0.26, w * 0.5, h * 0.09);
                ctx.fillRect(x + w * 0.22, y + h * 0.39, w * 0.56, h * 0.08);
                ctx.fillRect(x + w * 0.3, y + h * 0.22, w * 0.06, h * 0.22);
                ctx.fillRect(x + w * 0.52, y + h * 0.22, w * 0.06, h * 0.22);
                ctx.fillRect(x + w * 0.68, y + h * 0.24, w * 0.06, h * 0.22);
                ctx.fillRect(x + w * 0.24, y + h * 0.61, w * 0.48, h * 0.055);
                ctx.fillRect(x + w * 0.72, y + h * 0.55, w * 0.04, h * 0.16);
                ctx.fillRect(x + w * 0.74, y + h * 0.6, w * 0.08, h * 0.06);
                return;
            }
            case 'GB': {
                drawUnionJack(ctx, x, y, w, h);
                return;
            }
            case 'US': {
                const stripes = [];
                for (let i = 0; i < 13; i++)
                    stripes.push([i % 2 === 0 ? '#B22234' : '#FFFFFF', 1]);
                fillHBands(ctx, x, y, w, h, stripes);
                const cw = w * 0.44;
                const ch = (h * 7) / 13;
                ctx.fillStyle = '#3C3B6E';
                ctx.fillRect(x, y, cw, ch);
                ctx.fillStyle = '#FFFFFF';
                for (let r = 0; r < 4; r++) {
                    for (let c = 0; c < 5; c++) {
                        ctx.beginPath();
                        ctx.arc(x + ((c + 0.7) * cw) / 5.4, y + ((r + 0.7) * ch) / 4.4, minD * 0.025, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
                return;
            }
            case 'CA': {
                fillVBands(ctx, x, y, w, h, [['#D80621', 1], ['#FFFFFF', 2], ['#D80621', 1]]);
                ctx.fillStyle = '#D80621';
                drawStar(ctx, x + w / 2, y + h / 2, minD * 0.23, minD * 0.11, 7);
                ctx.fillRect(x + w / 2 - minD * 0.02, y + h * 0.62, minD * 0.04, h * 0.18);
                return;
            }
            case 'AU':
            case 'NZ': {
                ctx.fillStyle = '#012169';
                ctx.fillRect(x, y, w, h);
                drawUnionJack(ctx, x, y, w * 0.5, h * 0.5);
                ctx.fillStyle = code === 'NZ' ? '#CC142B' : '#FFFFFF';
                drawStar(ctx, x + w * 0.74, y + h * 0.3, minD * 0.075, minD * 0.03, 5);
                drawStar(ctx, x + w * 0.85, y + h * 0.48, minD * 0.07, minD * 0.03, 5);
                drawStar(ctx, x + w * 0.64, y + h * 0.52, minD * 0.07, minD * 0.03, 5);
                drawStar(ctx, x + w * 0.75, y + h * 0.76, minD * 0.08, minD * 0.032, 5);
                return;
            }
            case 'CN': {
                ctx.fillStyle = '#DE2910';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#FFDE00';
                drawStar(ctx, x + w * 0.22, y + h * 0.32, minD * 0.14, minD * 0.055, 5);
                drawStar(ctx, x + w * 0.38, y + h * 0.18, minD * 0.05, minD * 0.02, 5);
                drawStar(ctx, x + w * 0.44, y + h * 0.29, minD * 0.05, minD * 0.02, 5);
                drawStar(ctx, x + w * 0.43, y + h * 0.43, minD * 0.05, minD * 0.02, 5);
                drawStar(ctx, x + w * 0.36, y + h * 0.53, minD * 0.05, minD * 0.02, 5);
                return;
            }
            case 'KR': {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x, y, w, h);
                const cx = x + w / 2;
                const cy = y + h / 2;
                const tr = minD * 0.24;
                ctx.fillStyle = '#CD2E3A';
                ctx.beginPath();
                ctx.arc(cx, cy, tr, Math.PI, 0);
                ctx.fill();
                ctx.fillStyle = '#0047A0';
                ctx.beginPath();
                ctx.arc(cx, cy, tr, 0, Math.PI);
                ctx.fill();
                ctx.fillStyle = '#CD2E3A';
                ctx.beginPath();
                ctx.arc(cx - tr / 2, cy, tr / 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#0047A0';
                ctx.beginPath();
                ctx.arc(cx + tr / 2, cy, tr / 2, 0, Math.PI * 2);
                ctx.fill();
                return;
            }
            case 'TW': {
                ctx.fillStyle = '#FE0000';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#000095';
                ctx.fillRect(x, y, w * 0.5, h * 0.5);
                ctx.fillStyle = '#FFFFFF';
                drawStar(ctx, x + w * 0.25, y + h * 0.25, minD * 0.16, minD * 0.09, 12);
                return;
            }
            case 'TR': {
                ctx.fillStyle = '#E30A17';
                ctx.fillRect(x, y, w, h);
                drawCrescent(ctx, x + w * 0.4, y + h * 0.5, minD * 0.24, minD * 0.075, '#FFFFFF', '#E30A17');
                ctx.fillStyle = '#FFFFFF';
                drawStar(ctx, x + w * 0.62, y + h * 0.5, minD * 0.12, minD * 0.048, 5, -Math.PI / 10);
                return;
            }
            case 'GR': {
                const gStripes = [];
                for (let i = 0; i < 9; i++)
                    gStripes.push([i % 2 === 0 ? '#0D5EAF' : '#FFFFFF', 1]);
                fillHBands(ctx, x, y, w, h, gStripes);
                const cs = (h * 5) / 9;
                ctx.fillStyle = '#0D5EAF';
                ctx.fillRect(x, y, cs * 1.15, cs);
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x + cs * 0.45, y, cs * 0.24, cs);
                ctx.fillRect(x, y + cs * 0.38, cs * 1.15, cs * 0.24);
                return;
            }
            case 'ES': {
                fillHBands(ctx, x, y, w, h, [['#AA151B', 1], ['#F1BF00', 2], ['#AA151B', 1]]);
                ctx.fillStyle = '#AA151B';
                ctx.fillRect(x + w * 0.24, y + h * 0.36, w * 0.14, h * 0.28);
                return;
            }
            case 'PT': {
                fillVBands(ctx, x, y, w, h, [['#046A38', 2], ['#DA291C', 3]]);
                ctx.fillStyle = '#FFE900';
                ctx.beginPath();
                ctx.arc(x + w * 0.4, y + h * 0.5, minD * 0.18, 0, Math.PI * 2);
                ctx.fill();
                return;
            }
            case 'BR': {
                ctx.fillStyle = '#009C3B';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#FFDF00';
                ctx.beginPath();
                ctx.moveTo(x + w * 0.5, y + h * 0.14);
                ctx.lineTo(x + w * 0.86, y + h * 0.5);
                ctx.lineTo(x + w * 0.5, y + h * 0.86);
                ctx.lineTo(x + w * 0.14, y + h * 0.5);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#002776';
                ctx.beginPath();
                ctx.arc(x + w * 0.5, y + h * 0.5, minD * 0.19, 0, Math.PI * 2);
                ctx.fill();
                return;
            }
            case 'AR': {
                fillHBands(ctx, x, y, w, h, [['#74ACDF', 1], ['#FFFFFF', 1], ['#74ACDF', 1]]);
                ctx.fillStyle = '#F6B40E';
                ctx.beginPath();
                ctx.arc(x + w / 2, y + h / 2, minD * 0.12, 0, Math.PI * 2);
                ctx.fill();
                return;
            }
            case 'MX': {
                fillVBands(ctx, x, y, w, h, [['#006847', 1], ['#FFFFFF', 1], ['#CE1126', 1]]);
                ctx.fillStyle = '#7A4B2A';
                ctx.beginPath();
                ctx.arc(x + w / 2, y + h / 2, minD * 0.11, 0, Math.PI * 2);
                ctx.fill();
                return;
            }
            case 'CZ': {
                fillHBands(ctx, x, y, w, h, [['#FFFFFF', 1], ['#D7141A', 1]]);
                ctx.fillStyle = '#11457E';
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + w * 0.5, y + h * 0.5);
                ctx.lineTo(x, y + h);
                ctx.closePath();
                ctx.fill();
                return;
            }
            case 'PH': {
                fillHBands(ctx, x, y, w, h, [['#0038A8', 1], ['#CE1126', 1]]);
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + w * 0.45, y + h * 0.5);
                ctx.lineTo(x, y + h);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#FCD116';
                ctx.beginPath();
                ctx.arc(x + w * 0.18, y + h * 0.5, minD * 0.11, 0, Math.PI * 2);
                ctx.fill();
                return;
            }
            case 'ZA': {
                fillHBands(ctx, x, y, w, h, [['#E03C31', 1], ['#FFFFFF', 0.25], ['#001489', 1]]);
                ctx.fillStyle = '#007749';
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + w * 0.46, y + h * 0.4);
                ctx.lineTo(x + w, y + h * 0.4);
                ctx.lineTo(x + w, y + h * 0.6);
                ctx.lineTo(x + w * 0.46, y + h * 0.6);
                ctx.lineTo(x, y + h);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#111111';
                ctx.beginPath();
                ctx.moveTo(x, y + h * 0.18);
                ctx.lineTo(x + w * 0.28, y + h * 0.5);
                ctx.lineTo(x, y + h * 0.82);
                ctx.closePath();
                ctx.fill();
                return;
            }
            case 'EG': {
                fillHBands(ctx, x, y, w, h, [['#CE1126', 1], ['#FFFFFF', 1], ['#111111', 1]]);
                ctx.fillStyle = '#C09300';
                ctx.fillRect(x + w / 2 - minD * 0.06, y + h * 0.38, minD * 0.12, h * 0.24);
                return;
            }
            case 'MA': {
                ctx.fillStyle = '#C1272D';
                ctx.fillRect(x, y, w, h);
                ctx.strokeStyle = '#006233';
                ctx.lineWidth = Math.max(1.5, minD * 0.05);
                ctx.beginPath();
                for (let i = 0; i <= 5; i++) {
                    const idx = (i * 2) % 5;
                    const a = -Math.PI / 2 + (idx * Math.PI * 2) / 5;
                    const px = x + w / 2 + Math.cos(a) * minD * 0.22;
                    const py = y + h / 2 + Math.sin(a) * minD * 0.22;
                    if (i === 0)
                        ctx.moveTo(px, py);
                    else
                        ctx.lineTo(px, py);
                }
                ctx.stroke();
                return;
            }
            case 'IL': {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#0038B8';
                ctx.fillRect(x, y + h * 0.14, w, h * 0.16);
                ctx.fillRect(x, y + h * 0.7, w, h * 0.16);
                ctx.strokeStyle = '#0038B8';
                ctx.lineWidth = Math.max(1.2, minD * 0.04);
                ctx.beginPath();
                ctx.arc(x + w / 2, y + h / 2, minD * 0.14, 0, Math.PI * 2);
                ctx.stroke();
                return;
            }
            case 'JO': {
                fillHBands(ctx, x, y, w, h, [['#111111', 1], ['#FFFFFF', 1], ['#007A3D', 1]]);
                ctx.fillStyle = '#CE1126';
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + w * 0.48, y + h / 2);
                ctx.lineTo(x, y + h);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                drawStar(ctx, x + w * 0.16, y + h / 2, minD * 0.07, minD * 0.03, 7);
                return;
            }
            case 'LK': {
                ctx.fillStyle = '#FFB700';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#00534E';
                ctx.fillRect(x + w * 0.08, y + h * 0.12, w * 0.14, h * 0.76);
                ctx.fillStyle = '#EB7400';
                ctx.fillRect(x + w * 0.22, y + h * 0.12, w * 0.14, h * 0.76);
                ctx.fillStyle = '#8D153A';
                ctx.fillRect(x + w * 0.42, y + h * 0.12, w * 0.5, h * 0.76);
                return;
            }
            case 'NP': {
                ctx.fillStyle = '#003893';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#DC143C';
                ctx.beginPath();
                ctx.moveTo(x + w * 0.16, y + h * 0.08);
                ctx.lineTo(x + w * 0.78, y + h * 0.44);
                ctx.lineTo(x + w * 0.44, y + h * 0.44);
                ctx.lineTo(x + w * 0.84, y + h * 0.9);
                ctx.lineTo(x + w * 0.16, y + h * 0.9);
                ctx.closePath();
                ctx.fill();
                return;
            }
            case 'MV': {
                ctx.fillStyle = '#D21034';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#007E3A';
                ctx.fillRect(x + w * 0.18, y + h * 0.2, w * 0.64, h * 0.6);
                drawCrescent(ctx, x + w * 0.54, y + h * 0.5, minD * 0.17, minD * 0.06, '#FFFFFF', '#007E3A');
                return;
            }
            case 'BT': {
                ctx.fillStyle = '#FFCC33';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#FF4E12';
                ctx.beginPath();
                ctx.moveTo(x + w, y);
                ctx.lineTo(x + w, y + h);
                ctx.lineTo(x, y + h);
                ctx.closePath();
                ctx.fill();
                return;
            }
            case 'KZ': {
                ctx.fillStyle = '#00AFCA';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#FEC50C';
                ctx.beginPath();
                ctx.arc(x + w / 2, y + h * 0.46, minD * 0.2, 0, Math.PI * 2);
                ctx.fill();
                return;
            }
            case 'GE': {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#FF0000';
                const t = minD * 0.18;
                ctx.fillRect(x + w / 2 - t / 2, y, t, h);
                ctx.fillRect(x, y + h / 2 - t / 2, w, t);
                return;
            }
            case 'UZ': {
                fillHBands(ctx, x, y, w, h, [
                    ['#0099B5', 10],
                    ['#CE1126', 1],
                    ['#FFFFFF', 10],
                    ['#CE1126', 1],
                    ['#1EB53A', 10],
                ]);
                drawCrescent(ctx, x + w * 0.2, y + h * 0.17, minD * 0.1, minD * 0.035, '#FFFFFF', '#0099B5');
                return;
            }
            case 'AZ': {
                fillHBands(ctx, x, y, w, h, [['#00B5E2', 1], ['#EF3340', 1], ['#509E2F', 1]]);
                drawCrescent(ctx, x + w * 0.47, y + h * 0.5, minD * 0.13, minD * 0.04, '#FFFFFF', '#EF3340');
                return;
            }
            case 'PW': {
                ctx.fillStyle = '#09A4E6';
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = '#FFDE00';
                ctx.beginPath();
                ctx.arc(x + w * 0.44, y + h * 0.5, minD * 0.28, 0, Math.PI * 2);
                ctx.fill();
                return;
            }
            case 'GL': {
                fillHBands(ctx, x, y, w, h, [['#FFFFFF', 1], ['#D00C33', 1]]);
                ctx.fillStyle = '#D00C33';
                ctx.beginPath();
                ctx.arc(x + w * 0.39, y + h * 0.5, minD * 0.28, Math.PI, 0);
                ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(x + w * 0.39, y + h * 0.5, minD * 0.28, 0, Math.PI);
                ctx.fill();
                return;
            }
            default: {
                const a = code.charCodeAt(0) || 65;
                const b = code.charCodeAt(1) || 66;
                const hue = (a * 37 + b * 17) % 360;
                ctx.fillStyle = `hsl(${hue}, 58%, 38%)`;
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = `hsl(${(hue + 28) % 360}, 66%, 52%)`;
                ctx.fillRect(x, y + h * 0.65, w, h * 0.35);
                ctx.fillStyle = '#FFFFFF';
                ctx.font = `700 ${Math.round(minD * 0.44)}px 'Passport Mono', monospace, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(code || '?', x + w / 2, y + h * 0.48);
            }
        }
    }
    function roundedRectPath(ctx, x, y, w, h, r) {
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
    function drawFlagCircle(ctx, code, cx, cy, r) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();
        drawFlagArt(ctx, code, cx - r * 1.15, cy - r, r * 2.3, r * 2);
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = Math.max(1.5, r * 0.08);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
    function drawFlagRect(ctx, code, x, y, w, h, radius) {
        const r = radius != null ? radius : Math.min(w, h) * 0.16;
        ctx.save();
        roundedRectPath(ctx, x, y, w, h, r);
        ctx.clip();
        drawFlagArt(ctx, code, x, y, w, h);
        const grad = ctx.createLinearGradient(x, y, x + w, y + h * 0.4);
        grad.addColorStop(0, 'rgba(255,255,255,0.16)');
        grad.addColorStop(0.32, 'rgba(0,0,0,0.08)');
        grad.addColorStop(0.65, 'rgba(255,255,255,0.14)');
        grad.addColorStop(1, 'rgba(0,0,0,0.12)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
        ctx.save();
        roundedRectPath(ctx, x, y, w, h, r);
        ctx.strokeStyle = 'rgba(255,255,255,0.20)';
        ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.045);
        ctx.stroke();
        ctx.restore();
    }
    const api = {
        drawFlagCircle,
        drawFlagRect,
        drawFlagArt,
    };
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
    if (root) {
        root.PASSPORT_FLAGS = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);

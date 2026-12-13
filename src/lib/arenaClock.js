/**
 * Authoritative 24-hour Live Arena countdown, server-offset sync,
 * Coimbatore IST solar-phase interpolation (OKLab), and approved timetable logic.
 */

export const ARENA_DURATION_MS = 24 * 60 * 60 * 1000;
export const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
export const COIMBATORE_SUNRISE_MIN = 6 * 60 + 25; // 06:25 IST
export const COIMBATORE_SUNSET_MIN = 18 * 60; // 18:00 IST

const PHASE_PALETTES = {
  NIGHT: {
    skyTop: '#060A17',
    skyMid: '#0D152B',
    skyLow: '#182442',
    horizon: '#141D35',
    ridgeBack: '#0F162A',
    deepSilhouette: '#080C18',
    sunColor: '#FFB36B',
    moonColor: '#DCE8F5',
    gridInk: '#93A3C7',
    hoursColor: '#00BCD1',
    minutesColor: '#A4D65E',
    secondsColor: '#DD659C'
  },
  DAWN: {
    skyTop: '#3C4F82',
    skyMid: '#C67B91',
    skyLow: '#FFB97A',
    horizon: '#8A5C70',
    ridgeBack: '#5D4461',
    deepSilhouette: '#362B47',
    sunColor: '#FFE566',
    moonColor: '#DCE8F5',
    gridInk: '#111116',
    hoursColor: '#00E5FF',
    minutesColor: '#B6FF00',
    secondsColor: '#FF2E93'
  },
  DAY: {
    skyTop: '#2B8CE5',
    skyMid: '#6DC3F5',
    skyLow: '#DDF3FF',
    horizon: '#5587AD',
    ridgeBack: '#3D698D',
    deepSilhouette: '#264564',
    sunColor: '#FFE500',
    moonColor: '#DCE8F5',
    gridInk: '#111116',
    hoursColor: '#00E5FF',
    minutesColor: '#B6FF00',
    secondsColor: '#FF2E93'
  },
  DUSK: {
    skyTop: '#231D4B',
    skyMid: '#C74973',
    skyLow: '#FF9248',
    horizon: '#6E3556',
    ridgeBack: '#482644',
    deepSilhouette: '#28172E',
    sunColor: '#FF9E2C',
    moonColor: '#DCE8F5',
    gridInk: '#111116',
    hoursColor: '#00E5FF',
    minutesColor: '#B6FF00',
    secondsColor: '#FF2E93'
  }
};

function hexToRgb(hex) {
  const clean = String(hex || '#000000').replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function srgbToLinear(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgb(v) {
  const c = Math.max(0, Math.min(1, v));
  return (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055) * 255;
}

function rgbToOklab(r, g, b) {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
}

function oklabToRgb(L, a, b) {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  const lr = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [linearToSrgb(lr), linearToSrgb(lg), linearToSrgb(lb)];
}

export function lerpColorOklab(hexA, hexB, t) {
  const u = Math.max(0, Math.min(1, t));
  if (u <= 0) return hexA;
  if (u >= 1) return hexB;
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const lab1 = rgbToOklab(r1, g1, b1);
  const lab2 = rgbToOklab(r2, g2, b2);
  const [r, g, b] = oklabToRgb(
    lab1[0] + (lab2[0] - lab1[0]) * u,
    lab1[1] + (lab2[1] - lab1[1]) * u,
    lab1[2] + (lab2[2] - lab1[2]) * u
  );
  return rgbToHex(r, g, b);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Returns IST minutes from midnight [0, 1440) for an epoch timestamp.
 */
export function getIstMinutesOfDay(utcMs = Date.now()) {
  const istMs = ((utcMs + IST_OFFSET_MS) % 86400000 + 86400000) % 86400000;
  return istMs / 60000;
}

export function formatIstTimeLabel(istMinutes) {
  const wrapped = ((Math.floor(istMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const mm = String(wrapped % 60).padStart(2, '0');
  return `${hh}:${mm} IST`;
}

/**
 * Computes continuous Silicon Horizon colors & celestial positions from IST time
 * (or explicit preview phase preset).
 */
export function getSiliconHorizonTheme(utcMs = Date.now(), { phasePreset = null, nightDimmed = false } = {}) {
  let istMinutes = getIstMinutesOfDay(utcMs);
  if (phasePreset === 'DAWN') istMinutes = COIMBATORE_SUNRISE_MIN; // 06:25 IST
  else if (phasePreset === 'DAY') istMinutes = 12 * 60 + 30; // 12:30 IST
  else if (phasePreset === 'DUSK') istMinutes = COIMBATORE_SUNSET_MIN; // 18:00 IST
  else if (phasePreset === 'NIGHT') istMinutes = 23 * 60; // 23:00 IST

  // Keyframe schedule in minutes around Sunrise (385) and Sunset (1080)
  const dawnStart = COIMBATORE_SUNRISE_MIN - 65; // 05:20
  const dawnPeak = COIMBATORE_SUNRISE_MIN; // 06:25
  const dayStart = COIMBATORE_SUNRISE_MIN + 70; // 07:35
  const duskStart = COIMBATORE_SUNSET_MIN - 65; // 16:55
  const duskPeak = COIMBATORE_SUNSET_MIN; // 18:00
  const nightStart = COIMBATORE_SUNSET_MIN + 65; // 19:05

  let fromKey = 'NIGHT';
  let toKey = 'NIGHT';
  let blend = 0;
  let phaseName = 'NIGHT';
  let nightBlend = 1;

  if (istMinutes < dawnStart || istMinutes >= nightStart) {
    fromKey = 'NIGHT';
    toKey = 'NIGHT';
    blend = 0;
    phaseName = 'NIGHT';
    nightBlend = 1;
  } else if (istMinutes < dawnPeak) {
    fromKey = 'NIGHT';
    toKey = 'DAWN';
    blend = smoothstep(dawnStart, dawnPeak, istMinutes);
    phaseName = blend > 0.45 ? 'DAWN' : 'NIGHT';
    nightBlend = 1 - blend * 0.85;
  } else if (istMinutes < dayStart) {
    fromKey = 'DAWN';
    toKey = 'DAY';
    blend = smoothstep(dawnPeak, dayStart, istMinutes);
    phaseName = blend > 0.55 ? 'DAY' : 'DAWN';
    nightBlend = (1 - blend) * 0.15;
  } else if (istMinutes < duskStart) {
    fromKey = 'DAY';
    toKey = 'DAY';
    blend = 0;
    phaseName = 'DAY';
    nightBlend = 0;
  } else if (istMinutes < duskPeak) {
    fromKey = 'DAY';
    toKey = 'DUSK';
    blend = smoothstep(duskStart, duskPeak, istMinutes);
    phaseName = blend > 0.45 ? 'DUSK' : 'DAY';
    nightBlend = blend * 0.35;
  } else {
    fromKey = 'DUSK';
    toKey = 'NIGHT';
    blend = smoothstep(duskPeak, nightStart, istMinutes);
    phaseName = blend > 0.55 ? 'NIGHT' : 'DUSK';
    nightBlend = 0.35 + blend * 0.65;
  }

  const palA = PHASE_PALETTES[fromKey];
  const palB = PHASE_PALETTES[toKey];
  const mix = (field) => lerpColorOklab(palA[field], palB[field], blend);

  // Continuous solar arc across [dawnStart..nightStart]
  const solarSpan = nightStart - dawnStart;
  const sunProgress = Math.max(0, Math.min(1, (istMinutes - dawnStart) / solarSpan));
  const sunVisible = istMinutes >= dawnStart && istMinutes <= nightStart;
  const sunX = 180 + sunProgress * 1080;
  const sunY = sunVisible ? 430 - Math.sin(sunProgress * Math.PI) * 290 : 540;
  const sunOpacity = sunVisible ? Math.sin(sunProgress * Math.PI) * 0.92 : 0;

  // Continuous lunar arc across night [duskPeak..1440] and [0..dawnPeak]
  const nightSpan = (1440 - duskPeak) + dawnPeak;
  const moonElapsed = istMinutes >= duskPeak ? istMinutes - duskPeak : (1440 - duskPeak) + istMinutes;
  const moonVisible = istMinutes >= duskPeak || istMinutes <= dawnPeak;
  const moonProgress = Math.max(0, Math.min(1, moonElapsed / nightSpan));
  const moonX = 240 + moonProgress * 960;
  const moonY = moonVisible ? 420 - Math.sin(moonProgress * Math.PI) * 270 : 540;
  const moonOpacity = moonVisible ? Math.min(0.9, Math.sin(moonProgress * Math.PI) * 1.15) * nightBlend : 0;

  const isRestrainedNight = nightDimmed || nightBlend > 0.55;
  const digitPalette = isRestrainedNight
    ? PHASE_PALETTES.NIGHT
    : {
        hoursColor: mix('hoursColor'),
        minutesColor: mix('minutesColor'),
        secondsColor: mix('secondsColor')
      };

  return {
    istMinutes,
    istLabel: formatIstTimeLabel(istMinutes),
    phaseName,
    nightBlend,
    isDark: nightBlend > 0.45 || nightDimmed,
    skyTop: mix('skyTop'),
    skyMid: mix('skyMid'),
    skyLow: mix('skyLow'),
    horizon: mix('horizon'),
    ridgeBack: mix('ridgeBack'),
    deepSilhouette: mix('deepSilhouette'),
    sunColor: mix('sunColor'),
    moonColor: mix('moonColor'),
    gridInk: mix('gridInk'),
    hoursColor: digitPalette.hoursColor,
    minutesColor: digitPalette.minutesColor,
    secondsColor: digitPalette.secondsColor,
    sun: { x: sunX, y: sunY, opacity: Number(sunOpacity.toFixed(3)) },
    moon: { x: moonX, y: moonY, opacity: Number(moonOpacity.toFixed(3)) },
    starOpacity: Number(smoothstep(0.35, 0.9, nightBlend).toFixed(3)),
    cloudOpacity: Number((0.45 - nightBlend * 0.25).toFixed(3)),
    ambientContrastFactor: nightDimmed ? 0.78 : Number((1 - nightBlend * 0.14).toFixed(3))
  };
}

/**
 * Computes authoritative remaining milliseconds from database event_state + serverOffsetMs.
 * Never mutates backend; handles STOPPED, RUNNING, PAUSED, FINISHED, and preview overrides.
 */
export function computeAuthoritativeRemainingMs(
  eventState,
  serverOffsetMs = 0,
  clientNowMs = Date.now(),
  previewOverride = null
) {
  if (previewOverride?.active) {
    const pState = String(previewOverride.clockState || 'RUNNING').toUpperCase();
    const pRemaining = Math.max(0, Math.min(ARENA_DURATION_MS, Number(previewOverride.remainingMs ?? ARENA_DURATION_MS)));
    if (pState === 'STOPPED') return { status: 'STOPPED', remainingMs: ARENA_DURATION_MS, progressPct: 0 };
    if (pState === 'FINISHED' || pRemaining <= 0) return { status: 'FINISHED', remainingMs: 0, progressPct: 100 };
    return {
      status: pState === 'PAUSED' ? 'PAUSED' : 'RUNNING',
      remainingMs: pRemaining,
      progressPct: Number((((ARENA_DURATION_MS - pRemaining) / ARENA_DURATION_MS) * 100).toFixed(2))
    };
  }

  const rawState = String(eventState?.clock_state || 'STOPPED').toUpperCase();
  if (rawState === 'STOPPED') {
    return { status: 'STOPPED', remainingMs: ARENA_DURATION_MS, progressPct: 0 };
  }
  if (rawState === 'FINISHED') {
    return { status: 'FINISHED', remainingMs: 0, progressPct: 100 };
  }

  const startMs = eventState?.clock_start_timestamp ? Date.parse(eventState.clock_start_timestamp) : NaN;
  const endMs = eventState?.clock_end_timestamp ? Date.parse(eventState.clock_end_timestamp) : NaN;
  const updatedMs = eventState?.updated_at ? Date.parse(eventState.updated_at) : NaN;
  const spanCapMs = Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs
    ? Math.max(ARENA_DURATION_MS, endMs - startMs)
    : ARENA_DURATION_MS;

  if (rawState === 'PAUSED') {
    let pausedRemaining = ARENA_DURATION_MS;
    const explicitPaused = Number(eventState?.paused_remaining_ms);
    if (Number.isFinite(explicitPaused) && explicitPaused >= 0) {
      pausedRemaining = explicitPaused;
    } else if (Number.isFinite(endMs) && Number.isFinite(startMs) && endMs > startMs && (endMs - startMs) < ARENA_DURATION_MS) {
      // Encoded pause window (immune to intervening announcement updated_at writes)
      pausedRemaining = endMs - startMs;
    } else if (Number.isFinite(endMs) && Number.isFinite(updatedMs)) {
      pausedRemaining = endMs - updatedMs;
    } else if (Number.isFinite(endMs)) {
      pausedRemaining = endMs - (clientNowMs + serverOffsetMs);
    }
    const clamped = Math.max(0, Math.min(spanCapMs, pausedRemaining));
    return {
      status: clamped <= 0 ? 'FINISHED' : 'PAUSED',
      remainingMs: clamped,
      progressPct: Number((((spanCapMs - clamped) / spanCapMs) * 100).toFixed(2))
    };
  }

  // RUNNING
  const serverNow = clientNowMs + (Number.isFinite(serverOffsetMs) ? serverOffsetMs : 0);
  const resolvedEnd = Number.isFinite(endMs)
    ? endMs
    : (Number.isFinite(startMs) ? startMs + ARENA_DURATION_MS : NaN);

  if (!Number.isFinite(resolvedEnd)) {
    return { status: 'STOPPED', remainingMs: ARENA_DURATION_MS, progressPct: 0 };
  }

  const remainingMs = Math.max(0, Math.min(spanCapMs, resolvedEnd - serverNow));
  if (remainingMs <= 0) {
    return { status: 'FINISHED', remainingMs: 0, progressPct: 100 };
  }

  return {
    status: 'RUNNING',
    remainingMs,
    progressPct: Number((((spanCapMs - remainingMs) / spanCapMs) * 100).toFixed(2))
  };
}

/**
 * Formats milliseconds into exact HH : MM : SS values and 6 independent digit characters.
 * Handles 24:00:00 -> 23:59:59 rollover cleanly on integer second boundaries (and custom >24h presets).
 */
export function formatClockDigits(remainingMs) {
  const safeMs = Math.max(0, Math.min(48 * 3600 * 1000, Number(remainingMs) || 0));
  const totalSeconds = Math.max(0, Math.min(48 * 3600, Math.ceil(safeMs / 1000)));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;

  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return {
    totalSeconds,
    hh,
    mm,
    ss,
    formatted: `${hh}:${mm}:${ss}`,
    digits: [hh[0], hh[1], mm[0], mm[1], ss[0], ss[1]]
  };
}

/**
 * Builds an authoritative event_state patch for Pause, Resume, Start, and Reset
 * using only existing supported admin_update_event_state columns.
 */
export function buildClockTransitionPatch({
  nextClockState,
  currentEventState,
  isClockPublic,
  announcementText,
  serverOffsetMs = 0,
  nowMs = Date.now()
}) {
  const authoritativeNowMs = nowMs + (Number.isFinite(serverOffsetMs) ? serverOffsetMs : 0);
  const base = {
    is_clock_public: Boolean(isClockPublic),
    clock_state: nextClockState,
    live_announcement_text: announcementText
  };

  if (nextClockState === 'STOPPED') {
    return {
      ...base,
      clock_start_timestamp: null,
      clock_end_timestamp: null,
      clear_clock_timestamps: true
    };
  }

  if (nextClockState === 'PAUSED') {
    const { remainingMs } = computeAuthoritativeRemainingMs(currentEventState, serverOffsetMs, nowMs);
    const frozenRemaining = Math.max(0, Math.min(ARENA_DURATION_MS - 1, remainingMs));
    return {
      ...base,
      clock_start_timestamp: new Date(authoritativeNowMs).toISOString(),
      clock_end_timestamp: new Date(authoritativeNowMs + frozenRemaining).toISOString(),
      clear_clock_timestamps: false
    };
  }

  if (nextClockState === 'RUNNING') {
    const currentStatus = String(currentEventState?.clock_state || 'STOPPED').toUpperCase();
    if (currentStatus === 'PAUSED') {
      const { remainingMs } = computeAuthoritativeRemainingMs(currentEventState, serverOffsetMs, nowMs);
      const effectiveRemaining = Math.max(0, Math.min(ARENA_DURATION_MS, remainingMs));
      return {
        ...base,
        clock_start_timestamp: new Date(authoritativeNowMs - (ARENA_DURATION_MS - effectiveRemaining)).toISOString(),
        clock_end_timestamp: new Date(authoritativeNowMs + effectiveRemaining).toISOString(),
        clear_clock_timestamps: false
      };
    }

    if (
      currentStatus === 'RUNNING' &&
      currentEventState?.clock_start_timestamp &&
      currentEventState?.clock_end_timestamp
    ) {
      return {
        ...base,
        clock_start_timestamp: currentEventState.clock_start_timestamp,
        clock_end_timestamp: currentEventState.clock_end_timestamp,
        clear_clock_timestamps: false
      };
    }

    return {
      ...base,
      clock_start_timestamp: new Date(authoritativeNowMs).toISOString(),
      clock_end_timestamp: new Date(authoritativeNowMs + ARENA_DURATION_MS).toISOString(),
      clear_clock_timestamps: false
    };
  }

  return base;
}

/**
 * Adjusts remaining clock duration by deltaMs (e.g., +/- 60s or +/- 5m) while RUNNING or PAUSED
 * using existing clock_start_timestamp & clock_end_timestamp columns.
 */
export function buildTimeAdjustmentPatch({
  deltaMs,
  currentEventState,
  isClockPublic,
  announcementText,
  serverOffsetMs = 0,
  nowMs = Date.now()
}) {
  const status = String(currentEventState?.clock_state || 'STOPPED').toUpperCase();
  if (status !== 'RUNNING' && status !== 'PAUSED') {
    throw new Error('Time adjustments are only available while the clock is RUNNING or PAUSED.');
  }

  const authoritativeNowMs = nowMs + (Number.isFinite(serverOffsetMs) ? serverOffsetMs : 0);
  const { remainingMs } = computeAuthoritativeRemainingMs(currentEventState, serverOffsetMs, nowMs);
  const adjustedRemaining = Math.max(1000, Math.min(ARENA_DURATION_MS, remainingMs + Number(deltaMs || 0)));

  if (status === 'PAUSED') {
    return {
      is_clock_public: Boolean(isClockPublic),
      clock_state: 'PAUSED',
      live_announcement_text: announcementText,
      clock_start_timestamp: new Date(authoritativeNowMs).toISOString(),
      clock_end_timestamp: new Date(authoritativeNowMs + Math.min(ARENA_DURATION_MS - 1, adjustedRemaining)).toISOString(),
      clear_clock_timestamps: false
    };
  }

  return {
    is_clock_public: Boolean(isClockPublic),
    clock_state: 'RUNNING',
    live_announcement_text: announcementText,
    clock_start_timestamp: new Date(authoritativeNowMs - (ARENA_DURATION_MS - adjustedRemaining)).toISOString(),
    clock_end_timestamp: new Date(authoritativeNowMs + adjustedRemaining).toISOString(),
    clear_clock_timestamps: false
  };
}

/**
 * Derives completed/current/upcoming phase states strictly from approved eventConfig.finaleSchedule
 * without inventing clock times or extra entries.
 */
export function resolveApprovedTimetable(finaleSchedule = [], clockStatus = 'STOPPED', progressPct = 0) {
  if (!Array.isArray(finaleSchedule) || finaleSchedule.length === 0) {
    return [];
  }

  let currentIdx = 0;
  if (clockStatus === 'STOPPED') {
    currentIdx = 0;
  } else if (clockStatus === 'FINISHED' || progressPct >= 100) {
    currentIdx = finaleSchedule.length - 1;
  } else if (progressPct < 5) {
    currentIdx = Math.min(1, finaleSchedule.length - 1);
  } else if (progressPct < 88) {
    currentIdx = Math.min(3, finaleSchedule.length - 1);
  } else {
    currentIdx = Math.min(4, finaleSchedule.length - 1);
  }

  return finaleSchedule.map((item, idx) => {
    let phaseState = 'upcoming';
    if (clockStatus === 'FINISHED') {
      phaseState = idx < finaleSchedule.length - 1 ? 'completed' : 'current';
    } else if (idx < currentIdx) {
      phaseState = 'completed';
    } else if (idx === currentIdx) {
      phaseState = 'current';
    }
    return {
      ...item,
      index: idx,
      phaseState
    };
  });
}

/**
 * Computes VELTRAXX Celestial 360 point-light ray-tracing geometry and circadian atmosphere
 * based on IST hour + remaining clock state (Solar Day, Golden Hour, Lunar Night, Final Sprint <1h).
 */
export function computeCelestialStageState(
  utcMs = Date.now(),
  { remainingMs = ARENA_DURATION_MS, isRunning = false, forceNight = false } = {}
) {
  const istMinutes = getIstMinutesOfDay(utcMs);
  const currentHourDecimal = forceNight ? 23.0 : istMinutes / 60;
  const isSprint = Boolean(isRunning && remainingMs > 0 && remainingMs <= 3600 * 1000);

  const Rx = 46;
  const Ry = 24;
  const CenterY = 28;

  const sunTheta = ((currentHourDecimal - 6 + 24) % 24) / 12 * Math.PI;
  const sunX = 50 - Rx * Math.cos(sunTheta);
  const sunY = CenterY - Ry * Math.sin(sunTheta);

  const nightHours = (currentHourDecimal - 18 + 24) % 24;
  const moonTheta = (nightHours / 12) * Math.PI;
  const moonX = 50 - Rx * Math.cos(moonTheta);
  const moonY = CenterY - Ry * Math.sin(moonTheta);

  const sunAltitude = CenterY - sunY;
  const moonAltitude = CenterY - moonY;

  const sunOpacity = Math.max(0, Math.min(1, (sunAltitude + 6) / 16));
  const moonOpacity = Math.max(0, Math.min(1, (moonAltitude + 6) / 16));
  const starlightOpacity = Math.max(0, Math.min(1, (moonAltitude + 4) / 18));
  const cloudOpacity = Math.max(0, Math.min(0.85, (sunAltitude + 4) / 18));

  const isGoldenHour =
    (currentHourDecimal >= 5.5 && currentHourDecimal <= 7.5) ||
    (currentHourDecimal >= 16.8 && currentHourDecimal <= 18.8);
  const isSolarDominant = sunAltitude >= moonAltitude;
  const dominantX = isSolarDominant ? sunX : moonX;
  const dominantY = isSolarDominant ? sunY : moonY;
  const dominantOpacity = isSolarDominant ? sunOpacity : moonOpacity;

  let phaseKey = 'lunar';
  let skyAmbientGradient = `radial-gradient(circle at ${dominantX.toFixed(1)}% ${dominantY.toFixed(1)}%, rgba(0, 229, 255, 0.06) 0%, rgba(13, 13, 17, 0.90) 56%, rgba(5, 6, 10, 0.99) 100%)`;

  if (isSprint) {
    phaseKey = 'sprint';
    skyAmbientGradient = `radial-gradient(circle at ${dominantX.toFixed(1)}% ${dominantY.toFixed(1)}%, rgba(255, 46, 147, 0.14) 0%, rgba(43, 6, 18, 0.55) 42%, rgba(13, 13, 17, 0.94) 68%, rgba(5, 6, 10, 1) 100%)`;
  } else if (currentHourDecimal >= 10 && currentHourDecimal < 17) {
    phaseKey = 'solar';
    skyAmbientGradient = `radial-gradient(circle at ${dominantX.toFixed(1)}% ${dominantY.toFixed(1)}%, rgba(0, 229, 255, 0.08) 0%, rgba(255, 229, 0, 0.04) 26%, rgba(10, 16, 30, 0.88) 58%, rgba(5, 6, 10, 0.99) 100%)`;
  } else if (isGoldenHour || (currentHourDecimal >= 17 && currentHourDecimal < 19.5)) {
    phaseKey = 'golden';
    skyAmbientGradient = `radial-gradient(circle at ${dominantX.toFixed(1)}% ${dominantY.toFixed(1)}%, rgba(255, 229, 0, 0.10) 0%, rgba(255, 145, 0, 0.07) 28%, rgba(26, 18, 28, 0.78) 58%, rgba(5, 6, 10, 0.99) 100%)`;
  } else {
    phaseKey = 'lunar';
    skyAmbientGradient = `radial-gradient(circle at ${dominantX.toFixed(1)}% ${dominantY.toFixed(1)}%, rgba(0, 229, 255, 0.06) 0%, rgba(11, 16, 32, 0.92) 56%, rgba(5, 6, 10, 0.99) 100%)`;
  }

  const UNIT_POSITIONS = {
    hours: { x: 25, y: 48 },
    sep1: { x: 38, y: 48 },
    minutes: { x: 50, y: 48 },
    sep2: { x: 62, y: 48 },
    seconds: { x: 75, y: 48 }
  };

  // Signature VELTRAXX color accents mapped with directional ray-traced highlights
  const UNIT_PALETTES = {
    solar: {
      hours: ['#FFFFFF', '#E0F7FA', '#00E5FF', '#005F73'],
      sep1: ['#FFFFFF', '#FFE500', '#00E5FF', '#0A192F'],
      minutes: ['#FFFFFF', '#ECFFB0', '#B6FF00', '#335200'],
      sep2: ['#FFFFFF', '#FFE500', '#FF2E93', '#2B081B'],
      seconds: ['#FFFFFF', '#FFD1E8', '#FF2E93', '#4D0526']
    },
    golden: {
      hours: ['#FFFFFF', '#FFF3B0', '#FFE500', '#5E3800'],
      sep1: ['#FFFFFF', '#FFE500', '#FF9100', '#4A2000'],
      minutes: ['#FFFFFF', '#E9FFB0', '#B6FF00', '#335200'],
      sep2: ['#FFFFFF', '#FFD1E8', '#FF9100', '#4A1800'],
      seconds: ['#FFFFFF', '#FFD1E8', '#FF2E93', '#52062B']
    },
    lunar: {
      hours: ['#FFFFFF', '#D6FBFF', '#00E5FF', '#002F3D'],
      sep1: ['#FFFFFF', '#B2F5FF', '#00B8D4', '#00222D'],
      minutes: ['#FFFFFF', '#E9FFB0', '#B6FF00', '#243D00'],
      sep2: ['#FFFFFF', '#D6FBFF', '#FFE500', '#362E00'],
      seconds: ['#FFFFFF', '#FFD1E8', '#FF2E93', '#3E0420']
    },
    sprint: {
      hours: ['#FFFFFF', '#FFD6E6', '#FF2E93', '#3E0018'],
      sep1: ['#FFFFFF', '#FFE500', '#FF2E93', '#3B0015'],
      minutes: ['#FFFFFF', '#FFE0E5', '#FF4D6D', '#420010'],
      sep2: ['#FFFFFF', '#FFE500', '#FF2E93', '#3B0015'],
      seconds: ['#FFFFFF', '#FFE500', '#FF1744', '#4A000E']
    }
  };

  const computeRayTracedUnit = (unitKey) => {
    const pos = UNIT_POSITIONS[unitKey];
    const dx = pos.x - dominantX;
    const dy = pos.y - dominantY;
    const rayAngle = Math.round((Math.atan2(dy, dx * 1.77) * (180 / Math.PI) + 90 + 360) % 360);
    const dist = Math.sqrt(dx * dx + dy * dy);
    const shadowX = Math.round(dx * 0.36);
    const shadowY = Math.round(Math.max(10, dy * 0.36 + 12));
    const shadowBlur = Math.round(Math.min(28, Math.max(14, dist * 0.4)));
    const [spec, hi, mid, sh] = UNIT_PALETTES[phaseKey][unitKey];

    return {
      backgroundImage: `linear-gradient(${rayAngle}deg, ${spec} 0%, ${hi} 22%, ${mid} 56%, ${sh} 100%)`,
      filter: `drop-shadow(${shadowX}px ${shadowY}px ${shadowBlur}px rgba(0, 0, 0, 0.92))`,
      rayAngle
    };
  };

  const units = {
    hours: computeRayTracedUnit('hours'),
    sep1: computeRayTracedUnit('sep1'),
    minutes: computeRayTracedUnit('minutes'),
    sep2: computeRayTracedUnit('sep2'),
    seconds: computeRayTracedUnit('seconds')
  };

  const cDx = 50 - dominantX;
  const cDy = CenterY - dominantY;
  const chassisShadowX = Math.round(cDx * 0.42);
  const chassisShadowY = Math.round(Math.max(14, cDy * 0.42 + 16));
  const boxGlow = isSprint
    ? 'rgba(255, 46, 147, 0.34)'
    : isSolarDominant
      ? (isGoldenHour ? 'rgba(255, 193, 7, 0.25)' : 'rgba(255, 229, 0, 0.20)')
      : 'rgba(0, 229, 255, 0.22)';

  const godRayColor = isSprint
    ? 'rgba(255, 46, 147, 0.22)'
    : isSolarDominant
      ? (isGoldenHour ? 'rgba(255, 167, 38, 0.22)' : 'rgba(255, 229, 0, 0.18)')
      : 'rgba(0, 229, 255, 0.18)';

  return {
    istLabel: formatIstTimeLabel(istMinutes),
    phaseKey,
    isSprint,
    isGoldenHour,
    isSolarDominant,
    sunX: `${sunX.toFixed(2)}%`,
    sunY: `${sunY.toFixed(2)}%`,
    sunOpacity,
    moonX: `${moonX.toFixed(2)}%`,
    moonY: `${moonY.toFixed(2)}%`,
    moonOpacity,
    starlightOpacity,
    cloudOpacity,
    skyAmbientGradient,
    units,
    shadowStyle: `${chassisShadowX}px ${chassisShadowY}px 80px rgba(0, 0, 0, 0.90), 0 0 44px ${boxGlow}`,
    godRayPath: `M ${dominantX * 12.8} ${dominantY * 5.2} L 280 460 L 1000 460 Z`,
    godRayColor,
    godRayOpacity: Math.max(0, Math.min(0.85, dominantOpacity * 0.9))
  };
}

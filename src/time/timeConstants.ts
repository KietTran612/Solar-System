export const TIME_SPEEDS = [1, 10, 100, 1_000, 10_000, 100_000, 1_000_000] as const;
export const TIME_RANGE_DAYS = 30;
export const INITIAL_PREFETCH_DAYS = 30;
export const EPHEMERIS_CACHE_MAX_BYTES = 50 * 1024 * 1024;
export const JPL_RATE_LIMIT_MS = 1_000;
export const JPL_FETCH_TIMEOUT_MS = 10_000;
export const REQUIRED_FETCH_TARGET_MS = 5_000;
export const LOADING_INDICATOR_DELAY_MS = 100;
export const API_HEALTH_CHECK_INTERVAL_MS = 30_000;

export const TIME_RANGE_MS = TIME_RANGE_DAYS * 24 * 60 * 60 * 1_000;

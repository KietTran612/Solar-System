import type { CelestialBodyType } from '@/types';
import { NO_DATA_LABEL } from './constants';

export function hasInfoValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value);
  }

  if (typeof value === 'string') {
    return value.trim().length > 0;
  }

  return true;
}

export function formatText(value: unknown): string {
  return hasInfoValue(value) ? String(value).trim() : NO_DATA_LABEL;
}

export function formatMassKg(value: unknown): string {
  if (!hasInfoValue(value) || typeof value !== 'number') {
    return NO_DATA_LABEL;
  }

  return `${value.toExponential(3)} kg`;
}

export function formatKilometers(value: unknown): string {
  if (!hasInfoValue(value) || typeof value !== 'number') {
    return NO_DATA_LABEL;
  }

  return `${formatNumber(value)} km`;
}

export function formatAstronomicalUnits(value: unknown): string {
  if (!hasInfoValue(value) || typeof value !== 'number') {
    return NO_DATA_LABEL;
  }

  return `${formatNumber(value, value < 10 ? 2 : 1)} AU`;
}

export function formatDaysOrYears(value: unknown): string {
  if (!hasInfoValue(value) || typeof value !== 'number') {
    return NO_DATA_LABEL;
  }

  const absValue = Math.abs(value);
  if (absValue >= 365) {
    return `${formatNumber(value / 365.25, 2)} năm`;
  }

  return `${formatNumber(value, 2)} ngày`;
}

export function formatHoursOrDays(value: unknown): string {
  if (!hasInfoValue(value) || typeof value !== 'number') {
    return NO_DATA_LABEL;
  }

  const absValue = Math.abs(value);
  if (absValue >= 24) {
    return `${formatNumber(value / 24, 2)} ngày`;
  }

  return `${formatNumber(value, 2)} giờ`;
}

export function formatCelsius(value: unknown): string {
  if (!hasInfoValue(value) || typeof value !== 'number') {
    return NO_DATA_LABEL;
  }

  return `${formatNumber(value, 1)} C`;
}

export function formatLightYears(value: unknown): string {
  if (!hasInfoValue(value) || typeof value !== 'number') {
    return NO_DATA_LABEL;
  }

  return `${formatNumber(value)} năm ánh sáng`;
}

export function formatBillionYears(value: unknown): string {
  if (!hasInfoValue(value) || typeof value !== 'number') {
    return NO_DATA_LABEL;
  }

  return `${formatNumber(value, 1)} tỷ năm`;
}

export function formatBodyType(type: CelestialBodyType | string | null | undefined): string {
  const labels: Partial<Record<CelestialBodyType, string>> = {
    star: 'Ngôi sao',
    planet: 'Hành tinh',
    moon: 'Mặt trăng',
    satellite: 'Vệ tinh',
    ring: 'Vành đai',
    asteroid: 'Tiểu hành tinh',
    comet: 'Sao chổi',
    galaxy: 'Thiên hà',
  };

  return type ? (labels[type as CelestialBodyType] ?? formatText(type)) : NO_DATA_LABEL;
}

function formatNumber(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits,
  }).format(value);
}

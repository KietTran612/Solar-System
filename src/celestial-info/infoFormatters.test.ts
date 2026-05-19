import { describe, expect, it } from 'vitest';
import { NO_DATA_LABEL } from './constants';
import {
  formatAstronomicalUnits,
  formatBodyType,
  formatCelsius,
  formatDaysOrYears,
  formatHoursOrDays,
  formatLightYears,
  formatMassKg,
  formatText,
} from './infoFormatters';

describe('infoFormatters', () => {
  it('uses fallback for missing values', () => {
    expect(formatText(null)).toBe(NO_DATA_LABEL);
    expect(formatText(undefined)).toBe(NO_DATA_LABEL);
    expect(formatText('')).toBe(NO_DATA_LABEL);
    expect(formatMassKg(Number.NaN)).toBe(NO_DATA_LABEL);
  });

  it('formats common celestial units', () => {
    expect(formatMassKg(5.972e24)).toContain('kg');
    expect(formatAstronomicalUnits(1)).toBe('1 AU');
    expect(formatDaysOrYears(730.5)).toBe('2 năm');
    expect(formatHoursOrDays(48)).toBe('2 ngày');
    expect(formatCelsius(288)).toBe('288 C');
    expect(formatLightYears(105700)).toBe('105.700 năm ánh sáng');
  });

  it('translates known body types', () => {
    expect(formatBodyType('planet')).toBe('Hành tinh');
    expect(formatBodyType('galaxy')).toBe('Thiên hà');
  });
});

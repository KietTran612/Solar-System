import type { CelestialBodyData, CelestialBodyInfoData, GalaxyInfoData, InfoField } from '@/types';
import {
  formatAstronomicalUnits,
  formatBillionYears,
  formatBodyType,
  formatCelsius,
  formatDaysOrYears,
  formatHoursOrDays,
  formatKilometers,
  formatLightYears,
  formatMassKg,
  formatText,
} from './infoFormatters';

export function toCelestialBodyInfoData(body: CelestialBodyData): CelestialBodyInfoData {
  return {
    id: body.id,
    name: body.name,
    type: body.type,
    massKg: body.mass,
    diameterKm: body.diameter,
    distanceFromSunAu: body.orbitalRadius,
    orbitalPeriodDays: body.orbitalPeriod,
    rotationPeriodHours: body.rotationPeriod * 24,
    averageSurfaceTemperatureC: body.surfaceTemperature - 273.15,
    description: body.description,
  };
}

export function mapBodyInfoFields(body: CelestialBodyInfoData): InfoField[] {
  return [
    { key: 'name', label: 'Tên', value: formatText(body.name) },
    { key: 'type', label: 'Loại vật thể', value: formatBodyType(body.type) },
    { key: 'mass', label: 'Khối lượng', value: formatMassKg(body.massKg) },
    { key: 'diameter', label: 'Đường kính', value: formatKilometers(body.diameterKm) },
    {
      key: 'distance',
      label: 'Khoảng cách từ Mặt Trời',
      value:
        body.distanceFromSunAu !== null && body.distanceFromSunAu !== undefined
          ? formatAstronomicalUnits(body.distanceFromSunAu)
          : formatKilometers(body.distanceFromSunKm),
    },
    {
      key: 'orbital-period',
      label: 'Chu kỳ quỹ đạo',
      value: formatDaysOrYears(body.orbitalPeriodDays),
    },
    {
      key: 'rotation-period',
      label: 'Chu kỳ tự quay',
      value: formatHoursOrDays(body.rotationPeriodHours),
    },
    {
      key: 'temperature',
      label: 'Nhiệt độ bề mặt trung bình',
      value: formatCelsius(body.averageSurfaceTemperatureC),
    },
    { key: 'description', label: 'Mô tả ngắn', value: formatText(body.description) },
  ];
}

export function mapGalaxyInfoFields(galaxy: GalaxyInfoData): InfoField[] {
  return [
    { key: 'name', label: 'Tên', value: formatText(galaxy.name) },
    { key: 'type', label: 'Loại thiên hà', value: formatText(galaxy.galaxyType ?? galaxy.type) },
    {
      key: 'diameter',
      label: 'Đường kính',
      value: formatLightYears(galaxy.diameterLightYears),
    },
    {
      key: 'stars',
      label: 'Số lượng sao ước tính',
      value: formatText(galaxy.estimatedStars),
    },
    { key: 'age', label: 'Tuổi', value: formatBillionYears(galaxy.ageBillionYears) },
    { key: 'description', label: 'Mô tả ngắn', value: formatText(galaxy.description) },
  ];
}

export function mapInfoTargetToFields(target: CelestialBodyInfoData | GalaxyInfoData): InfoField[] {
  if (isGalaxyInfoData(target)) {
    return mapGalaxyInfoFields(target);
  }

  return mapBodyInfoFields(target);
}

function isGalaxyInfoData(target: CelestialBodyInfoData | GalaxyInfoData): target is GalaxyInfoData {
  return target.id === 'milky-way' && target.type === 'galaxy';
}

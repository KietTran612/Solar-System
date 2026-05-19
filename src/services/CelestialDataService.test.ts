import { describe, expect, it, vi, afterEach } from 'vitest';
import { CelestialDataService, SCALE_DISCLAIMER } from './CelestialDataService';

const makeBody = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  name: id,
  type: 'planet',
  mass: 1,
  diameter: 1,
  surfaceTemperature: 1,
  orbitalRadius: 1,
  orbitalPeriod: 1,
  orbitalInclination: 0,
  rotationPeriod: 1,
  textureUrl: '/textures/moon.jpg',
  color: '#ffffff',
  description: id,
  ...overrides,
});

const makeDataSet = () => ({
  metadata: {
    version: 'test',
    scaleDisclaimer: SCALE_DISCLAIMER,
    sizeScaleFactor: 0.0001,
    distanceScaleFactor: 0.1,
  },
  sun: makeBody('sun', { type: 'star', orbitalRadius: 0 }),
  planets: Array.from({ length: 8 }, (_, index) => makeBody(`planet-${index}`)),
  satellites: Array.from({ length: 20 }, (_, index) =>
    makeBody(`moon-${index}`, { type: 'moon', parentId: 'planet-0' }),
  ),
});

describe('CelestialDataService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads, validates, and caches celestial data', async () => {
    const dataSet = makeDataSet();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(dataSet),
    });
    vi.stubGlobal('fetch', fetchMock);

    const service = new CelestialDataService('/data/test.json');
    const loaded = await service.loadData();
    const loadedAgain = await service.loadData();

    expect(loaded.planets).toHaveLength(8);
    expect(loaded.satellites).toHaveLength(20);
    expect(service.getCelestialBody('sun')?.name).toBe('sun');
    expect(service.getAllBodies()).toHaveLength(29);
    expect(loadedAgain).toBe(loaded);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('throws a clear error when fetch fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 404, statusText: 'Not Found' }),
    );
    const service = new CelestialDataService('/missing.json');

    await expect(service.loadData()).rejects.toThrow('Unable to load solar system data');
  });

  it('rejects invalid celestial body fields', async () => {
    const dataSet = makeDataSet();
    delete (dataSet.planets[0] as Record<string, unknown>).diameter;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(dataSet) }),
    );

    const service = new CelestialDataService('/bad.json');
    await expect(service.loadData()).rejects.toThrow('diameter');
  });

  it('exposes the scale disclaimer metadata', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(makeDataSet()) }),
    );
    const service = new CelestialDataService('/data/test.json');

    await service.loadData();

    expect(service.getScaleDisclaimer()).toBe(SCALE_DISCLAIMER);
  });
});

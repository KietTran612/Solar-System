import type { CelestialBodyData, CelestialDataSet } from '@/types';

export const SCALE_DISCLAIMER =
  'Sizes and distances are scaled for visibility, not to real proportions';

const REQUIRED_FIELDS = [
  'id',
  'name',
  'type',
  'mass',
  'diameter',
  'surfaceTemperature',
  'orbitalRadius',
  'orbitalPeriod',
  'rotationPeriod',
  'textureUrl',
  'color',
  'description',
] as const;

export class CelestialDataService {
  private data: CelestialDataSet | null = null;
  private readonly dataCache = new Map<string, CelestialBodyData>();

  constructor(private readonly dataUrl = '/data/celestial-bodies.json') {}

  async loadData(): Promise<CelestialDataSet> {
    if (this.data) {
      return this.data;
    }

    try {
      const response = await fetch(this.dataUrl);

      if (!response.ok) {
        throw new Error(`Failed to load celestial data: ${response.status} ${response.statusText}`);
      }

      const rawData: unknown = await response.json();
      this.data = this.validateAndTransform(rawData);
      this.buildCache(this.data);
      return this.data;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown data loading error';
      throw new Error(`Unable to load solar system data: ${message}`);
    }
  }

  getCelestialBody(id: string): CelestialBodyData | null {
    return this.dataCache.get(id) ?? null;
  }

  getAllBodies(): CelestialBodyData[] {
    if (!this.data) {
      return [];
    }

    return [this.data.sun, ...this.data.planets, ...this.data.satellites];
  }

  getSun(): CelestialBodyData {
    if (!this.data) {
      throw new Error('Celestial data has not been loaded');
    }

    return this.data.sun;
  }

  getPlanets(): CelestialBodyData[] {
    return this.data?.planets ?? [];
  }

  getSatellites(planetId: string): CelestialBodyData[] {
    return this.data?.satellites.filter((satellite) => satellite.parentId === planetId) ?? [];
  }

  getScaleDisclaimer(): string {
    return this.data?.metadata.scaleDisclaimer ?? SCALE_DISCLAIMER;
  }

  private validateAndTransform(rawData: unknown): CelestialDataSet {
    if (!rawData || typeof rawData !== 'object') {
      throw new Error('Celestial data must be an object');
    }

    const candidate = rawData as Partial<CelestialDataSet>;
    if (
      !candidate.sun ||
      !Array.isArray(candidate.planets) ||
      !Array.isArray(candidate.satellites)
    ) {
      throw new Error('Celestial data must include sun, planets, and satellites');
    }

    this.validateBody(candidate.sun);
    candidate.planets.forEach((body) => this.validateBody(body));
    candidate.satellites.forEach((body) => this.validateBody(body));

    if (candidate.planets.length !== 8) {
      throw new Error('Celestial data must include exactly 8 planets');
    }

    if (candidate.satellites.length < 20) {
      throw new Error('Celestial data must include at least 20 satellites');
    }

    return {
      metadata: {
        version: candidate.metadata?.version ?? '1.0.0',
        scaleDisclaimer: candidate.metadata?.scaleDisclaimer ?? SCALE_DISCLAIMER,
        sizeScaleFactor: candidate.metadata?.sizeScaleFactor ?? 0.0001,
        distanceScaleFactor: candidate.metadata?.distanceScaleFactor ?? 0.1,
      },
      sun: candidate.sun,
      planets: candidate.planets,
      satellites: candidate.satellites,
    };
  }

  private validateBody(body: unknown): asserts body is CelestialBodyData {
    if (!body || typeof body !== 'object') {
      throw new Error('Celestial body must be an object');
    }

    const candidate = body as Record<string, unknown>;
    for (const field of REQUIRED_FIELDS) {
      if (!(field in candidate)) {
        throw new Error(`Celestial body is missing required field: ${field}`);
      }
    }
  }

  private buildCache(data: CelestialDataSet): void {
    this.dataCache.clear();
    for (const body of [data.sun, ...data.planets, ...data.satellites]) {
      this.dataCache.set(body.id, body);
    }
  }
}

export const celestialDataService = new CelestialDataService();

export interface LODLevel {
  level: number;
  minDistance: number;
  maxDistance: number;
  geometry: {
    type: 'icosahedron' | 'sphere';
    subdivisions: number;
    estimatedPolygons: number;
  };
}

export interface LODConfiguration {
  levels: LODLevel[];
  transitionDistance: number;
  updateFrequency: number;
}

export const MAX_SCENE_POLYGONS = 500_000;

export const DEFAULT_LOD_CONFIG: LODConfiguration = {
  levels: [
    {
      level: 0,
      minDistance: 0,
      maxDistance: 50,
      geometry: { type: 'icosahedron', subdivisions: 5, estimatedPolygons: 2562 },
    },
    {
      level: 1,
      minDistance: 50,
      maxDistance: 200,
      geometry: { type: 'icosahedron', subdivisions: 3, estimatedPolygons: 642 },
    },
    {
      level: 2,
      minDistance: 200,
      maxDistance: Number.POSITIVE_INFINITY,
      geometry: { type: 'icosahedron', subdivisions: 1, estimatedPolygons: 162 },
    },
  ],
  transitionDistance: 10,
  updateFrequency: 10,
};

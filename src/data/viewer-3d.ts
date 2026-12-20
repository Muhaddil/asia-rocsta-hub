import type { Motor } from "@/data/types";

export type EngineVariant = "F8" | "R2";
export type CameraPresetId = "exterior" | "engine" | "front" | "rear" | "chassis";
export type PartZone = "engine" | "drivetrain" | "chassis" | "exterior";

export interface PaintPreset {
  id: string;
  label: { es: string; en: string };
  hex: string;
}

export const PAINT_PRESETS: PaintPreset[] = [
  { id: "champagne", label: { es: "Beige Champán", en: "Champagne Beige" }, hex: "#b8a487" },
  { id: "olive", label: { es: "Verde Militar", en: "Military Olive" }, hex: "#4d5c40" },
  { id: "white", label: { es: "Blanco Ártico", en: "Arctic White" }, hex: "#e5e3dc" },
  { id: "red", label: { es: "Rojo Clásico", en: "Classic Red" }, hex: "#a93226" },
  { id: "blue", label: { es: "Azul Marino", en: "Navy Blue" }, hex: "#283b54" },
];

export interface CameraPreset {
  id: CameraPresetId;
  label: { es: string; en: string };
  position: [number, number, number];
  target: [number, number, number];
  openHood?: boolean;
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: "exterior",
    label: { es: "Exterior 3/4", en: "Exterior 3/4" },
    position: [3.7, 2.0, 3.6],
    target: [0, 0.75, 0],
  },
  {
    id: "engine",
    label: { es: "Vano Motor", en: "Engine Bay" },
    position: [1.35, 1.85, 2.05],
    target: [0, 0.92, 0.95],
    openHood: true,
  },
  {
    id: "front",
    label: { es: "Frontal", en: "Front" },
    position: [0, 1.15, 3.8],
    target: [0, 0.75, 0.3],
  },
  {
    id: "rear",
    label: { es: "Trasera", en: "Rear" },
    position: [-1.8, 1.35, -3.5],
    target: [0, 0.8, -0.3],
  },
  {
    id: "chassis",
    label: { es: "Transmisión y Chasis", en: "Drivetrain & Chassis" },
    position: [2.7, 0.65, -0.3],
    target: [0, 0.45, 0],
  },
];

export interface Viewer3DPartSpec {
  key: string;
  label: { es: string; en: string };
  motor: Motor;
  zone: PartZone;
  partIds: {
    F8?: string;
    R2?: string;
    common?: string;
  };
  requiresHoodOpen?: boolean;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export const VIEWER_3D_PARTS: Viewer3DPartSpec[] = [
  // Engine bay — shared
  {
    key: "radiator",
    label: { es: "Radiador y tapón", en: "Radiator & cap" },
    motor: "ambos",
    zone: "engine",
    partIds: { common: "p-007" },
    requiresHoodOpen: true,
    cameraPosition: [0.95, 1.65, 2.15],
    cameraTarget: [0, 0.85, 1.45],
  },
  {
    key: "cooling-fan",
    label: { es: "Ventilador de refrigeración", en: "Cooling fan" },
    motor: "ambos",
    zone: "engine",
    partIds: { common: "p-056" },
    requiresHoodOpen: true,
    cameraPosition: [1.05, 1.55, 1.95],
    cameraTarget: [0, 0.84, 1.28],
  },
  {
    key: "expansion-tank",
    label: { es: "Depósito de expansión", en: "Coolant expansion tank" },
    motor: "ambos",
    zone: "engine",
    partIds: { common: "p-057" },
    requiresHoodOpen: true,
    cameraPosition: [1.25, 1.65, 1.85],
    cameraTarget: [0.46, 0.92, 1.18],
  },
  {
    key: "battery",
    label: { es: "Batería 12V", en: "12V Battery" },
    motor: "ambos",
    zone: "engine",
    partIds: { common: "p-028" },
    requiresHoodOpen: true,
    cameraPosition: [-1.35, 1.75, 1.85],
    cameraTarget: [-0.46, 0.92, 1.15],
  },
  {
    key: "alternator",
    label: { es: "Alternador", en: "Alternator" },
    motor: "ambos",
    zone: "engine",
    partIds: { common: "p-026" },
    requiresHoodOpen: true,
    cameraPosition: [1.25, 1.55, 1.75],
    cameraTarget: [0.22, 0.82, 1.15],
  },
  {
    key: "oil-filter",
    label: { es: "Filtro de aceite", en: "Oil filter" },
    motor: "ambos",
    zone: "engine",
    partIds: { common: "p-003" },
    requiresHoodOpen: true,
    cameraPosition: [-1.25, 1.5, 1.55],
    cameraTarget: [-0.22, 0.78, 0.95],
  },
  {
    key: "brake-booster",
    label: { es: "Servofreno y bomba", en: "Brake booster & master cyl." },
    motor: "ambos",
    zone: "engine",
    partIds: { common: "p-036" },
    requiresHoodOpen: true,
    cameraPosition: [1.25, 1.75, 1.45],
    cameraTarget: [0.36, 0.98, 0.62],
  },
  {
    key: "water-pump",
    label: { es: "Bomba de agua", en: "Water pump" },
    motor: "ambos",
    zone: "engine",
    partIds: { F8: "p-005", R2: "p-004" },
    requiresHoodOpen: true,
    cameraPosition: [0.95, 1.5, 1.9],
    cameraTarget: [0, 0.85, 1.2],
  },
  {
    key: "timing-cover",
    label: { es: "Distribución (correa y tapa)", en: "Timing belt & cover" },
    motor: "ambos",
    zone: "engine",
    partIds: { F8: "p-009", R2: "p-008" },
    requiresHoodOpen: true,
    cameraPosition: [0.8, 1.55, 1.95],
    cameraTarget: [0, 0.88, 1.19],
  },
  {
    key: "starter",
    label: { es: "Motor de arranque", en: "Starter motor" },
    motor: "ambos",
    zone: "engine",
    partIds: { F8: "p-025", R2: "p-024" },
    requiresHoodOpen: true,
    cameraPosition: [1.2, 1.4, 1.35],
    cameraTarget: [0.22, 0.72, 0.76],
  },
  {
    key: "fuel-filter",
    label: { es: "Filtro de combustible", en: "Fuel filter" },
    motor: "ambos",
    zone: "engine",
    partIds: { F8: "p-197", R2: "p-196" },
    requiresHoodOpen: true,
    cameraPosition: [1.3, 1.7, 1.45],
    cameraTarget: [0.46, 0.95, 0.82],
  },

  // Engine bay — F8 1.8 Petrol exclusive
  {
    key: "f8-carb-airbox",
    label: { es: "Carburador y filtro de aire (F8)", en: "Carburetor & air box (F8)" },
    motor: "F8",
    zone: "engine",
    partIds: { F8: "p-123" },
    requiresHoodOpen: true,
    cameraPosition: [-1.15, 1.75, 1.65],
    cameraTarget: [-0.22, 1.0, 0.95],
  },
  {
    key: "f8-distributor",
    label: { es: "Distribuidor / Delco (F8)", en: "Ignition distributor (F8)" },
    motor: "F8",
    zone: "engine",
    partIds: { F8: "p-088" },
    requiresHoodOpen: true,
    cameraPosition: [1.15, 1.7, 1.75],
    cameraTarget: [0.16, 0.98, 1.08],
  },
  {
    key: "f8-spark-wires",
    label: { es: "Cables y bujías (F8)", en: "Spark plugs & wires (F8)" },
    motor: "F8",
    zone: "engine",
    partIds: { F8: "p-087" },
    requiresHoodOpen: true,
    cameraPosition: [1.05, 1.75, 1.65],
    cameraTarget: [0.06, 1.03, 0.95],
  },
  {
    key: "f8-coil",
    label: { es: "Bobina de encendido (F8)", en: "Ignition coil (F8)" },
    motor: "F8",
    zone: "engine",
    partIds: { F8: "p-089" },
    requiresHoodOpen: true,
    cameraPosition: [-1.25, 1.7, 1.45],
    cameraTarget: [-0.45, 0.98, 0.78],
  },

  // Engine bay — R2 2.2 Diesel exclusive
  {
    key: "r2-injection-pump",
    label: { es: "Bomba inyectora rotativa (R2)", en: "VE rotary injection pump (R2)" },
    motor: "R2",
    zone: "engine",
    partIds: { R2: "p-001" },
    requiresHoodOpen: true,
    cameraPosition: [1.2, 1.68, 1.7],
    cameraTarget: [0.22, 0.88, 0.96],
  },
  {
    key: "r2-injectors",
    label: { es: "Inyectores y líneas (R2)", en: "Diesel injectors & lines (R2)" },
    motor: "R2",
    zone: "engine",
    partIds: { R2: "p-131" },
    requiresHoodOpen: true,
    cameraPosition: [1.1, 1.74, 1.6],
    cameraTarget: [0.14, 0.97, 0.95],
  },
  {
    key: "r2-glow-plugs",
    label: { es: "Calentadores 11V (R2)", en: "11V glow plugs (R2)" },
    motor: "R2",
    zone: "engine",
    partIds: { R2: "p-027" },
    requiresHoodOpen: true,
    cameraPosition: [1.05, 1.72, 1.55],
    cameraTarget: [0.12, 0.95, 0.92],
  },
  {
    key: "r2-air-intake",
    label: { es: "Admisión y filtro de aire (R2)", en: "Air intake & cleaner (R2)" },
    motor: "R2",
    zone: "engine",
    partIds: { R2: "p-119" },
    requiresHoodOpen: true,
    cameraPosition: [-1.2, 1.75, 1.7],
    cameraTarget: [-0.26, 0.96, 0.98],
  },
  {
    key: "r2-cylinder-head",
    label: { es: "Culata y tapa MAGMA (R2)", en: "Cylinder head & MAGMA cover (R2)" },
    motor: "R2",
    zone: "engine",
    partIds: { R2: "p-002" },
    requiresHoodOpen: true,
    cameraPosition: [0.95, 1.82, 1.75],
    cameraTarget: [0, 1.02, 0.95],
  },
  {
    key: "r2-turbo",
    label: { es: "Turbocompresor VJ11 (R2-T)", en: "VJ11 Turbocharger (R2-T)" },
    motor: "R2",
    zone: "engine",
    partIds: { R2: "p-010" },
    requiresHoodOpen: true,
    cameraPosition: [-1.2, 1.62, 1.5],
    cameraTarget: [-0.25, 0.85, 0.85],
  },

  // Drivetrain & chassis
  {
    key: "clutch-gearbox",
    label: { es: "Caja de 5 vel. y embrague", en: "5-speed gearbox & clutch" },
    motor: "ambos",
    zone: "drivetrain",
    partIds: { common: "p-011" },
    cameraPosition: [2.2, 0.7, 0.6],
    cameraTarget: [0, 0.5, 0.3],
  },
  {
    key: "transfer-case",
    label: { es: "Caja transfer 2H/4H/4L", en: "4x4 transfer case" },
    motor: "ambos",
    zone: "drivetrain",
    partIds: { common: "p-013" },
    cameraPosition: [2.2, 0.68, -0.35],
    cameraTarget: [0, 0.45, -0.18],
  },
  {
    key: "driveshaft",
    label: { es: "Árbol de transmisión y cruceta", en: "Driveshaft & U-joint" },
    motor: "ambos",
    zone: "drivetrain",
    partIds: { common: "p-014" },
    cameraPosition: [2.1, 0.55, -0.85],
    cameraTarget: [0, 0.4, -0.65],
  },
  {
    key: "freewheel-hubs",
    label: { es: "Cubos liberadores manuales", en: "Manual locking hubs" },
    motor: "ambos",
    zone: "drivetrain",
    partIds: { common: "p-015" },
    cameraPosition: [2.2, 0.65, 1.45],
    cameraTarget: [0.82, 0.39, 1.14],
  },
  {
    key: "front-suspension",
    label: { es: "Muelles y amortiguadores del.", en: "Front coils & shocks" },
    motor: "ambos",
    zone: "chassis",
    partIds: { common: "p-017" },
    cameraPosition: [2.1, 0.72, 1.55],
    cameraTarget: [0.48, 0.52, 1.14],
  },
  {
    key: "rear-leaf-springs",
    label: { es: "Ballestas y amortiguadores tras.", en: "Rear leaf springs & shocks" },
    motor: "ambos",
    zone: "chassis",
    partIds: { common: "p-022" },
    cameraPosition: [2.2, 0.68, -1.35],
    cameraTarget: [0.48, 0.46, -1.14],
  },
  {
    key: "front-brakes",
    label: { es: "Discos y pinzas delanteras", en: "Front brake discs & calipers" },
    motor: "ambos",
    zone: "chassis",
    partIds: { common: "p-032" },
    cameraPosition: [2.0, 0.6, 1.25],
    cameraTarget: [0.68, 0.39, 1.14],
  },
  {
    key: "rear-brakes",
    label: { es: "Tambores y zapatas traseras", en: "Rear drums & brake shoes" },
    motor: "ambos",
    zone: "chassis",
    partIds: { common: "p-033" },
    cameraPosition: [2.0, 0.6, -1.25],
    cameraTarget: [0.68, 0.39, -1.14],
  },

  // Exterior & body
  {
    key: "hood",
    label: { es: "Capó y bisagras", en: "Hood & hinges" },
    motor: "ambos",
    zone: "exterior",
    partIds: { common: "p-043" },
    cameraPosition: [2.4, 1.85, 2.3],
    cameraTarget: [0, 1.15, 1.0],
  },
  {
    key: "front-grille",
    label: { es: "Parrilla frontal 7 ranuras", en: "7-slot front grille" },
    motor: "ambos",
    zone: "exterior",
    partIds: { common: "p-265" },
    cameraPosition: [0.4, 1.1, 3.2],
    cameraTarget: [0, 0.82, 1.72],
  },
  {
    key: "front-bumper",
    label: { es: "Parachoques delantero", en: "Front bumper" },
    motor: "ambos",
    zone: "exterior",
    partIds: { common: "p-263" },
    cameraPosition: [1.3, 0.85, 3.2],
    cameraTarget: [0, 0.48, 1.86],
  },
  {
    key: "windshield",
    label: { es: "Parabrisas delantero", en: "Front windshield" },
    motor: "ambos",
    zone: "exterior",
    partIds: { common: "p-040" },
    cameraPosition: [1.4, 1.75, 2.5],
    cameraTarget: [0, 1.42, 0.4],
  },
  {
    key: "mirrors",
    label: { es: "Retrovisores exteriores", en: "Exterior mirrors" },
    motor: "ambos",
    zone: "exterior",
    partIds: { common: "p-041" },
    cameraPosition: [2.2, 1.55, 1.4],
    cameraTarget: [0.88, 1.28, 0.35],
  },
  {
    key: "hardtop",
    label: { es: "Techo Hardtop / Capota", en: "Hardtop / Soft top" },
    motor: "ambos",
    zone: "exterior",
    partIds: { common: "p-042" },
    cameraPosition: [3.2, 2.0, -1.8],
    cameraTarget: [0, 1.38, -0.7],
  },
  {
    key: "wheels-tires",
    label: { es: 'Llantas 16" y neumáticos', en: '16" steel wheels & tires' },
    motor: "ambos",
    zone: "exterior",
    partIds: { common: "p-038" },
    cameraPosition: [2.5, 0.72, 1.75],
    cameraTarget: [0.76, 0.39, 1.14],
  },
];

export function resolvePartId(spec: Viewer3DPartSpec, engine: EngineVariant): string | undefined {
  return spec.partIds[engine] ?? spec.partIds.common;
}

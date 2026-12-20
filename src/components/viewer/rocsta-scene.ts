import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { EngineVariant } from "@/data/viewer-3d";

export interface RocstaSceneHandles {
  root: THREE.Group;
  hoodPivot: THREE.Group;
  hardtopGroup: THREE.Group;
  engineF8Group: THREE.Group;
  engineR2Group: THREE.Group;
  turboGroup: THREE.Group;
  coolingFanGroup: THREE.Group;
  engineVibratingGroup: THREE.Group;
  paintMaterials: THREE.MeshStandardMaterial[];
  bodyXrayMaterials: THREE.MeshStandardMaterial[];
  partMeshes: Map<string, THREE.Mesh[]>;
  setEngine: (engine: EngineVariant) => void;
  setTurbo: (enabled: boolean) => void;
  setHardtop: (visible: boolean) => void;
  setPaintColor: (hex: string) => void;
  setXray: (enabled: boolean) => void;
  highlightPart: (hoveredKey: string | null, selectedKey: string | null) => void;
  dispose: () => void;
}

function createMagmaBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#1a1a1c";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#ea580c";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MAGMA", 128, 34);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpareCoverTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#1d1f23";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#343840";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#e5e7eb";
    ctx.font = "italic bold 56px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("4X4", 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f4f4f0";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(0, 0, 26, 64);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("E", 13, 46);
    ctx.fillStyle = "#111827";
    ctx.font = "bold 30px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ROCSTA", 142, 34);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const GLB_PATH = `${import.meta.env.BASE_URL || "/"}Rocsta.glb`;

const PART_KEYS = [
  "radiator",
  "cooling-fan",
  "expansion-tank",
  "battery",
  "alternator",
  "oil-filter",
  "brake-booster",
  "water-pump",
  "timing-cover",
  "starter",
  "fuel-filter",
  "f8-carb-airbox",
  "f8-distributor",
  "f8-spark-wires",
  "f8-coil",
  "r2-injection-pump",
  "r2-injectors",
  "r2-glow-plugs",
  "r2-air-intake",
  "r2-cylinder-head",
  "r2-turbo",
  "clutch-gearbox",
  "transfer-case",
  "driveshaft",
  "freewheel-hubs",
  "front-suspension",
  "rear-leaf-springs",
  "front-brakes",
  "rear-brakes",
  "hood",
  "front-grille",
  "front-bumper",
  "windshield",
  "mirrors",
  "hardtop",
  "wheels-tires",
];
const PART_KEY_SET = new Set(PART_KEYS);

function findNodeByName(root: THREE.Object3D, name: string): THREE.Object3D | undefined {
  let found: THREE.Object3D | undefined;
  root.traverse((child) => {
    if (found) return;
    if (child.name === name) found = child;
  });
  return found;
}

function meshPartKey(mesh: THREE.Mesh): string | null {
  const ud = mesh.userData as { partKey?: unknown };
  if (typeof ud.partKey === "string") return ud.partKey;
  let cur: THREE.Object3D | null = mesh;
  while (cur) {
    if (PART_KEY_SET.has(cur.name)) return cur.name;
    cur = cur.parent;
  }
  return null;
}

function isolateMaterial(mesh: THREE.Mesh): void {
  const mat = mesh.material;
  if (!(mat instanceof THREE.MeshStandardMaterial)) return;
  const cloned = mat.clone();
  cloned.userData.baseEmissive = cloned.emissive.clone();
  cloned.userData.baseEmissiveIntensity = cloned.emissiveIntensity;
  mesh.material = cloned;
}

async function buildRocstaSceneFromGlb(
  initialPaintHex: string,
  onProgress?: (percent: number) => void,
): Promise<RocstaSceneHandles> {
  const loader = new GLTFLoader();
  const gltf = await new Promise<GLTF>((resolve, reject) => {
    loader.load(
      GLB_PATH,
      resolve,
      (event) => {
        if (onProgress && event.lengthComputable && event.total > 0) {
          onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
        }
      },
      reject,
    );
  });
  const source = gltf.scene;
  const root = new THREE.Group();
  root.name = "RocstaGLB";
  while (source.children.length > 0) {
    root.add(source.children[0]);
  }
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      isolateMaterial(child);
    }
  });

  const byName = (name: string) => findNodeByName(root, name);
  const hoodPivot = byName("hoodPivot") as THREE.Group | undefined;
  const hardtopGroup = byName("hardtopGroup") as THREE.Group | undefined;
  const engineF8Group = byName("engineF8Group") as THREE.Group | undefined;
  const engineR2Group = byName("engineR2Group") as THREE.Group | undefined;
  const turboGroup = byName("turboGroup") as THREE.Group | undefined;
  const coolingFanGroup = byName("coolingFanGroup") as THREE.Group | undefined;
  let engineVibratingGroup = byName("engineVibratingGroup") as THREE.Group | undefined;
  if (!engineVibratingGroup && coolingFanGroup) {
    engineVibratingGroup = coolingFanGroup.parent as THREE.Group | undefined;
  }

  const partMeshes = new Map<string, THREE.Mesh[]>();
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const key = meshPartKey(child);
    if (!key) return;
    child.userData.partKey = key;
    const arr = partMeshes.get(key) ?? [];
    arr.push(child);
    partMeshes.set(key, arr);
  });

  const paintMaterials: THREE.MeshStandardMaterial[] = [];
  const bodyXrayMaterials: THREE.MeshStandardMaterial[] = [];
  const seenMat = new Set<THREE.Material>();
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const mat = child.material;
    if (!(mat instanceof THREE.MeshStandardMaterial)) return;
    if (seenMat.has(mat)) return;
    seenMat.add(mat);
    const name = child.name.toLowerCase();
    const isBody =
      /body|cuerpo|paint|pintura|fender|guardabarros|hood|capó|door|puerta|bonnet|carrocer/i.test(
        name,
      );
    if (isBody) {
      paintMaterials.push(mat);
      bodyXrayMaterials.push(mat);
      mat.userData.baseOpacity = mat.opacity;
    }
  });
  if (paintMaterials.length === 0) {
    root.traverse((child) => {
      if (paintMaterials.length > 0) return;
      if (!(child instanceof THREE.Mesh)) return;
      const m = child.material;
      if (m instanceof THREE.MeshStandardMaterial) paintMaterials.push(m);
    });
  }
  for (const mat of paintMaterials) mat.color.set(initialPaintHex);

  let currentHovered: string | null = null;
  let currentSelected: string | null = null;
  const applyHighlights = () => {
    for (const [key, meshes] of partMeshes.entries()) {
      const isSelected = key === currentSelected;
      const isHovered = key === currentHovered;
      for (const mesh of meshes) {
        const mat = mesh.material;
        if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
        if (isSelected) {
          mat.emissive.set("#22c55e");
          mat.emissiveIntensity = 0.55;
        } else if (isHovered) {
          mat.emissive.set("#f59e0b");
          mat.emissiveIntensity = 0.42;
        } else {
          const base = mat.userData.baseEmissive as THREE.Color | undefined;
          const baseInt = (mat.userData.baseEmissiveIntensity as number | undefined) ?? 0;
          if (base) mat.emissive.copy(base);
          else mat.emissive.set("#000000");
          mat.emissiveIntensity = baseInt;
        }
      }
    }
  };

  return {
    root,
    hoodPivot: hoodPivot ?? new THREE.Group(),
    hardtopGroup: hardtopGroup ?? new THREE.Group(),
    engineF8Group: engineF8Group ?? new THREE.Group(),
    engineR2Group: engineR2Group ?? new THREE.Group(),
    turboGroup: turboGroup ?? new THREE.Group(),
    coolingFanGroup: coolingFanGroup ?? new THREE.Group(),
    engineVibratingGroup: engineVibratingGroup ?? new THREE.Group(),
    paintMaterials,
    bodyXrayMaterials,
    partMeshes,
    setEngine: (engine: EngineVariant) => {
      if (engineF8Group) engineF8Group.visible = engine === "F8";
      if (engineR2Group) engineR2Group.visible = engine === "R2";
    },
    setTurbo: (enabled: boolean) => {
      if (turboGroup) turboGroup.visible = enabled;
    },
    setHardtop: (visible: boolean) => {
      if (hardtopGroup) hardtopGroup.visible = visible;
    },
    setPaintColor: (hex: string) => {
      for (const mat of paintMaterials) mat.color.set(hex);
    },
    setXray: (enabled: boolean) => {
      for (const mat of bodyXrayMaterials) {
        mat.transparent = enabled;
        mat.opacity = enabled ? 0.35 : ((mat.userData.baseOpacity as number) ?? 1);
        mat.depthWrite = !enabled;
        mat.needsUpdate = true;
      }
    },
    highlightPart: (hoveredKey: string | null, selectedKey: string | null) => {
      currentHovered = hoveredKey ?? null;
      currentSelected = selectedKey ?? null;
      applyHighlights();
    },
    dispose: () => {
      const textures = new Set<THREE.Texture>();
      root.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of materials) {
          for (const value of Object.values(mat)) {
            if (value instanceof THREE.Texture) textures.add(value);
          }
          mat.dispose();
        }
      });
      for (const texture of textures) texture.dispose();
    },
  };
}

export async function buildRocstaScene(
  initialPaintHex = "#b8a487",
  onProgress?: (percent: number) => void,
): Promise<RocstaSceneHandles> {
  try {
    return await buildRocstaSceneFromGlb(initialPaintHex, onProgress);
  } catch (err) {
    console.warn("[viewer] No se pudo cargar Rocsta.glb, usando escena procedural:", err);
    onProgress?.(100);
    return buildRocstaSceneProcedural(initialPaintHex);
  }
}

export function buildRocstaSceneProcedural(initialPaintHex = "#b8a487"): RocstaSceneHandles {
  const root = new THREE.Group();
  const partMeshes = new Map<string, THREE.Mesh[]>();
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];
  const disposableTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTextures.push(t);
    return t;
  };

  // Shared base materials
  const bodyPaintMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initialPaintHex,
      metalness: 0.35,
      roughness: 0.42,
    }),
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#22252a",
      metalness: 0.15,
      roughness: 0.78,
    }),
  );
  const exteriorTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#22252a",
      metalness: 0.15,
      roughness: 0.78,
    }),
  );
  const bumperGrayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#383c42",
      metalness: 0.2,
      roughness: 0.68,
    }),
  );
  const chassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#1b1d21",
      metalness: 0.55,
      roughness: 0.65,
    }),
  );
  const castIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#43474e",
      metalness: 0.65,
      roughness: 0.58,
    }),
  );
  const aluminumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#b4bac2",
      metalness: 0.78,
      roughness: 0.35,
    }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#e2e6ec",
      metalness: 0.92,
      roughness: 0.18,
    }),
  );
  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#16181c",
      metalness: 0.05,
      roughness: 0.92,
    }),
  );
  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#b46a3c",
      metalness: 0.75,
      roughness: 0.38,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: "#a7c4d4",
      metalness: 0.1,
      roughness: 0.08,
      transparent: true,
      opacity: 0.42,
    }),
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#f8fafc",
      emissive: "#fef3c7",
      emissiveIntensity: 0.22,
      metalness: 0.2,
      roughness: 0.15,
    }),
  );
  const amberLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#f59e0b",
      emissive: "#d97706",
      emissiveIntensity: 0.18,
      roughness: 0.25,
    }),
  );
  const redLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#dc2626",
      emissive: "#991b1b",
      emissiveIntensity: 0.2,
      roughness: 0.3,
    }),
  );

  const paintMaterials: THREE.MeshStandardMaterial[] = [bodyPaintMat];
  const bodyXrayMaterials: THREE.MeshStandardMaterial[] = [
    bodyPaintMat,
    exteriorTrimMat,
    bumperGrayMat,
  ];

  // Register interactive part meshes with isolated material clones so highlighting a part never affects siblings
  const registerPart = (obj: THREE.Object3D, partKey: string) => {
    const meshes: THREE.Mesh[] = partMeshes.get(partKey) ?? [];
    obj.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.userData.partKey = partKey;
        const origMat = child.material;
        if (origMat instanceof THREE.MeshStandardMaterial) {
          const cloned = origMat.clone();
          cloned.userData.baseEmissive = cloned.emissive.clone();
          cloned.userData.baseEmissiveIntensity = cloned.emissiveIntensity;
          if (origMat === bodyPaintMat) paintMaterials.push(cloned);
          if (bodyXrayMaterials.includes(origMat)) bodyXrayMaterials.push(cloned);
          trackMat(cloned);
          child.material = cloned;
        }
        meshes.push(child);
      }
    });
    partMeshes.set(partKey, meshes);
  };

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addCyl = (
    parent: THREE.Object3D,
    rt: number,
    rb: number,
    h: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    radialSegments = 20,
  ) => {
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rt, rb, h, radialSegments)),
      mat,
    );
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. LADDER CHASSIS, AXLES, SUSPENSION, DRIVETRAIN & BRAKES
  // =========================================================================
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  // Two longitudinal ladder rails (KIA KM410 military frame)
  addBox(chassisGroup, 0.06, 0.1, 3.45, chassisMat, 0.36, 0.44, 0);
  addBox(chassisGroup, 0.06, 0.1, 3.45, chassisMat, -0.36, 0.44, 0);
  // Crossmembers
  for (const cz of [-1.55, -0.85, -0.15, 0.55, 1.48]) {
    addBox(chassisGroup, 0.72, 0.07, 0.07, chassisMat, 0, 0.44, cz);
  }

  // Front & rear solid axle housings + differentials
  const frontAxleZ = 1.14;
  const rearAxleZ = -1.14;
  const wheelY = 0.38;
  const wheelX = 0.76;

  // Front axle tube + diff pumpkin
  addCyl(chassisGroup, 0.042, 0.042, 1.38, chassisMat, 0, wheelY, frontAxleZ, 0, 0, Math.PI / 2);
  const frontDiff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 16, 16)), castIronMat);
  frontDiff.position.set(-0.18, wheelY, frontAxleZ);
  chassisGroup.add(frontDiff);

  // Rear axle tube + diff pumpkin
  addCyl(chassisGroup, 0.044, 0.044, 1.38, chassisMat, 0, wheelY, rearAxleZ, 0, 0, Math.PI / 2);
  const rearDiff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.125, 16, 16)), castIronMat);
  rearDiff.position.set(0.05, wheelY, rearAxleZ);
  chassisGroup.add(rearDiff);

  // Front suspension (coils & shocks) — clickable
  const frontSuspGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const sx = side * 0.43;
    // Coil spring rings
    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.055, 0.011, 8, 16)),
        castIronMat,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(sx, 0.43 + i * 0.032, frontAxleZ);
      frontSuspGroup.add(ring);
    }
    // Shock absorber
    addCyl(
      frontSuspGroup,
      0.022,
      0.022,
      0.28,
      amberLampMat,
      sx * 1.16,
      0.52,
      frontAxleZ - 0.06,
      0,
      0,
      side * -0.18,
    );
  }
  registerPart(frontSuspGroup, "front-suspension");
  chassisGroup.add(frontSuspGroup);

  // Rear leaf springs & shocks — clickable
  const rearSuspGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const sx = side * 0.44;
    for (let leaf = 0; leaf < 3; leaf++) {
      addBox(
        rearSuspGroup,
        0.055,
        0.013,
        0.95 - leaf * 0.18,
        castIronMat,
        sx,
        0.41 - leaf * 0.015,
        rearAxleZ,
      );
    }
    addCyl(
      rearSuspGroup,
      0.024,
      0.024,
      0.32,
      amberLampMat,
      sx * 0.86,
      0.5,
      rearAxleZ + 0.08,
      0.25,
      0,
      0,
    );
  }
  registerPart(rearSuspGroup, "rear-leaf-springs");
  chassisGroup.add(rearSuspGroup);

  // Drivetrain: 5-speed gearbox + clutch bellhousing
  const gearboxGroup = new THREE.Group();
  addCyl(gearboxGroup, 0.16, 0.13, 0.22, aluminumMat, 0, 0.62, 0.52, Math.PI / 2, 0, 0);
  addBox(gearboxGroup, 0.22, 0.22, 0.48, aluminumMat, 0, 0.59, 0.18);
  registerPart(gearboxGroup, "clutch-gearbox");
  chassisGroup.add(gearboxGroup);

  // Transfer case (2H/4H/4L)
  const transferGroup = new THREE.Group();
  addBox(transferGroup, 0.24, 0.23, 0.3, castIronMat, 0.05, 0.54, -0.18);
  addCyl(transferGroup, 0.08, 0.08, 0.26, aluminumMat, 0.13, 0.48, -0.18, Math.PI / 2, 0, 0);
  registerPart(transferGroup, "transfer-case");
  chassisGroup.add(transferGroup);

  // Front & rear driveshafts + U-joints
  const driveshaftGroup = new THREE.Group();
  // Rear driveshaft
  addCyl(
    driveshaftGroup,
    0.032,
    0.032,
    0.85,
    chassisMat,
    0.03,
    0.44,
    -0.68,
    Math.PI / 2 + 0.12,
    0,
    0,
  );
  // Front driveshaft
  addCyl(
    driveshaftGroup,
    0.028,
    0.028,
    1.12,
    chassisMat,
    -0.14,
    0.42,
    0.48,
    Math.PI / 2 - 0.08,
    0,
    0.12,
  );
  // U-joint yokes
  addBox(driveshaftGroup, 0.075, 0.075, 0.075, chromeMat, 0.04, 0.4, -1.04);
  addBox(driveshaftGroup, 0.075, 0.075, 0.075, chromeMat, 0.02, 0.49, -0.32);
  registerPart(driveshaftGroup, "driveshaft");
  chassisGroup.add(driveshaftGroup);

  // Exhaust pipe running rearwards
  addCyl(chassisGroup, 0.024, 0.024, 2.2, castIronMat, -0.24, 0.34, -0.45, Math.PI / 2, 0, 0);
  addCyl(chassisGroup, 0.065, 0.065, 0.38, castIronMat, -0.24, 0.34, -1.05, Math.PI / 2, 0, 0);

  // Front Disc Brakes & Calipers + Rear Drum Brakes
  const frontBrakesGroup = new THREE.Group();
  const rearBrakesGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    addCyl(
      frontBrakesGroup,
      0.16,
      0.16,
      0.026,
      chromeMat,
      side * 0.64,
      wheelY,
      frontAxleZ,
      0,
      0,
      Math.PI / 2,
      24,
    );
    addBox(
      frontBrakesGroup,
      0.06,
      0.11,
      0.08,
      redLampMat,
      side * 0.64,
      wheelY + 0.09,
      frontAxleZ - 0.08,
    );

    addCyl(
      rearBrakesGroup,
      0.155,
      0.155,
      0.065,
      castIronMat,
      side * 0.64,
      wheelY,
      rearAxleZ,
      0,
      0,
      Math.PI / 2,
      24,
    );
  }
  registerPart(frontBrakesGroup, "front-brakes");
  registerPart(rearBrakesGroup, "rear-brakes");
  chassisGroup.add(frontBrakesGroup);
  chassisGroup.add(rearBrakesGroup);

  // =========================================================================
  // 2. WHEELS, TIRES & MANUAL LOCKING HUBS
  // =========================================================================
  const wheelsGroup = new THREE.Group();
  const hubsGroup = new THREE.Group();

  const buildWheel = (x: number, z: number, isFront: boolean) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(x, wheelY, z);
    const side = Math.sign(x);

    // Tire (205/80 R16 proportions: radius ~0.37, width ~0.21)
    const tireGeo = trackGeo(new THREE.CylinderGeometry(0.365, 0.365, 0.21, 28));
    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    tire.receiveShadow = true;
    wGroup.add(tire);

    // Rim dish
    const rim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.215, 0.215, 0.218, 20)),
      aluminumMat,
    );
    rim.rotation.z = Math.PI / 2;
    wGroup.add(rim);

    // 5-spoke / 5-slot cutouts visual
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.02, 0.045, 0.065)),
        darkTrimMat,
      );
      spoke.position.set(side * 0.106, Math.cos(a) * 0.135, Math.sin(a) * 0.135);
      spoke.rotation.x = a;
      wGroup.add(spoke);
    }

    wheelsGroup.add(wGroup);

    if (isFront) {
      // Manual locking hub (free-wheel hub)
      const hub = new THREE.Group();
      hub.position.set(x + side * 0.12, wheelY, z);
      addCyl(hub, 0.052, 0.058, 0.07, darkTrimMat, 0, 0, 0, 0, 0, Math.PI / 2, 16);
      addBox(hub, 0.025, 0.055, 0.022, chromeMat, side * 0.032, 0, 0);
      hubsGroup.add(hub);
    } else {
      addCyl(wGroup, 0.048, 0.052, 0.04, darkTrimMat, side * 0.115, 0, 0, 0, 0, Math.PI / 2, 14);
    }
  };

  buildWheel(wheelX, frontAxleZ, true);
  buildWheel(-wheelX, frontAxleZ, true);
  buildWheel(wheelX, rearAxleZ, false);
  buildWheel(-wheelX, rearAxleZ, false);

  registerPart(wheelsGroup, "wheels-tires");
  registerPart(hubsGroup, "freewheel-hubs");
  root.add(wheelsGroup);
  root.add(hubsGroup);

  // =========================================================================
  // 3. BODY TUB, FENDERS, DOORS, GRILLE, BUMPER, HARDTOP & HINGED HOOD
  // =========================================================================
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Rear tub floor & cargo walls (from z = -1.66 to +0.52)
  addBox(bodyGroup, 1.46, 0.06, 2.2, chassisMat, 0, 0.56, -0.58);
  // Firewall separating cabin & engine bay (z = 0.50)
  addBox(bodyGroup, 1.44, 0.58, 0.05, bodyPaintMat, 0, 0.86, 0.5);
  // Cowl panel right in front of windshield
  addBox(bodyGroup, 1.44, 0.14, 0.14, bodyPaintMat, 0, 1.14, 0.45);

  // Rear side quarters (around rear wheel arches)
  for (const side of [-1, 1]) {
    // Lower rear panel behind rear wheel
    addBox(bodyGroup, 0.07, 0.54, 0.4, bodyPaintMat, side * 0.72, 0.85, -1.48);
    // Upper quarter above rear wheel arch
    addBox(bodyGroup, 0.07, 0.25, 0.74, bodyPaintMat, side * 0.72, 1.0, -1.14);
    // B-pillar quarter & body behind door
    addBox(bodyGroup, 0.07, 0.54, 0.36, bodyPaintMat, side * 0.72, 0.85, -0.62);
    // Rocker sill below door
    addBox(bodyGroup, 0.08, 0.12, 0.96, bodyPaintMat, side * 0.72, 0.62, 0.0);

    // Doors (from z = -0.44 to +0.48)
    addBox(bodyGroup, 0.065, 0.48, 0.88, bodyPaintMat, side * 0.72, 0.89, 0.02);
    // Door step/notch toward front
    addBox(bodyGroup, 0.065, 0.11, 0.44, bodyPaintMat, side * 0.72, 1.14, -0.2);
    // Door handle + external hinges + olive/gold side decal stripe
    addBox(bodyGroup, 0.02, 0.035, 0.12, darkTrimMat, side * 0.76, 1.03, -0.28);
    addBox(bodyGroup, 0.025, 0.035, 0.08, bodyPaintMat, side * 0.76, 1.08, 0.43);
    addBox(bodyGroup, 0.025, 0.035, 0.08, bodyPaintMat, side * 0.76, 0.78, 0.43);
    // Side stripe decal matching user's Rocsta photo!
    addBox(bodyGroup, 0.008, 0.1, 0.85, amberLampMat, side * 0.758, 0.9, 0.02);
    addBox(bodyGroup, 0.008, 0.06, 0.62, darkTrimMat, side * 0.758, 0.84, 0.28);

    // Front fenders (flat-topped fenders with wheel clearance, like Photos 1-3)
    addBox(bodyGroup, 0.2, 0.06, 1.12, bodyPaintMat, side * 0.67, 0.95, 1.12);
    addBox(bodyGroup, 0.06, 0.28, 0.3, bodyPaintMat, side * 0.72, 0.99, 0.64);
    // Side air vent louver on right fender (Photo 3)
    if (side === -1) {
      addBox(bodyGroup, 0.02, 0.13, 0.18, darkTrimMat, -0.755, 1.02, 0.64);
    }

    // Flared grey/black wheel arches + rocker step molding
    addBox(bodyGroup, 0.18, 0.055, 0.76, bumperGrayMat, side * 0.8, 0.86, frontAxleZ);
    addBox(
      bodyGroup,
      0.18,
      0.22,
      0.06,
      bumperGrayMat,
      side * 0.8,
      0.76,
      frontAxleZ + 0.38,
      -0.22,
      0,
      0,
    );
    addBox(
      bodyGroup,
      0.18,
      0.24,
      0.06,
      bumperGrayMat,
      side * 0.8,
      0.75,
      frontAxleZ - 0.38,
      0.22,
      0,
      0,
    );

    addBox(bodyGroup, 0.18, 0.055, 0.76, bumperGrayMat, side * 0.8, 0.86, rearAxleZ);
    addBox(
      bodyGroup,
      0.18,
      0.22,
      0.06,
      bumperGrayMat,
      side * 0.8,
      0.76,
      rearAxleZ + 0.38,
      -0.22,
      0,
      0,
    );
    addBox(
      bodyGroup,
      0.18,
      0.24,
      0.06,
      bumperGrayMat,
      side * 0.8,
      0.75,
      rearAxleZ - 0.38,
      0.22,
      0,
      0,
    );

    // Lower plastic sill + silver aluminum step plate
    addBox(bodyGroup, 0.13, 0.08, 1.56, bumperGrayMat, side * 0.78, 0.54, 0.0);
    addBox(bodyGroup, 0.08, 0.022, 0.38, chromeMat, side * 0.86, 0.52, -0.05);

    // Amber turn signals on top of front fenders! (Photo 2)
    addBox(bodyGroup, 0.075, 0.025, 0.11, chromeMat, side * 0.69, 0.99, 1.54);
    addBox(bodyGroup, 0.065, 0.055, 0.09, amberLampMat, side * 0.69, 1.03, 1.54);
  }

  // Rear tailgate + tail lights + tubular rear bumper + spare wheel cover
  addBox(bodyGroup, 1.38, 0.56, 0.06, bodyPaintMat, 0, 0.86, -1.68);
  // Tail lights
  for (const side of [-1, 1]) {
    addBox(bodyGroup, 0.1, 0.26, 0.11, darkTrimMat, side * 0.74, 0.78, -1.7);
    addBox(bodyGroup, 0.08, 0.11, 0.03, redLampMat, side * 0.74, 0.84, -1.75);
    addBox(bodyGroup, 0.08, 0.09, 0.03, amberLampMat, side * 0.74, 0.72, -1.75);
    // Triple tubular rear bumper corner bars (Photo 4)
    for (let bar = 0; bar < 3; bar++) {
      addCyl(
        bodyGroup,
        0.018,
        0.018,
        0.54,
        bumperGrayMat,
        side * 0.56,
        0.45 + bar * 0.048,
        -1.8,
        0,
        0,
        Math.PI / 2,
      );
    }
  }
  // Rear plate
  const plateTex = trackTex(createPlateTexture());
  const plateMat = trackMat(new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4 }));
  addBox(bodyGroup, 0.44, 0.11, 0.02, plateMat, 0, 0.49, -1.74);

  // Rear spare wheel with "4X4" cover
  const spareTex = trackTex(createSpareCoverTexture());
  const spareCoverMat = trackMat(
    new THREE.MeshStandardMaterial({ map: spareTex, roughness: 0.75 }),
  );
  addCyl(bodyGroup, 0.34, 0.34, 0.2, darkTrimMat, 0.08, 0.9, -1.82, Math.PI / 2, 0, 0, 24);
  addCyl(
    bodyGroup,
    0.33,
    0.33,
    0.02,
    spareCoverMat,
    0.08,
    0.9,
    -1.925,
    Math.PI / 2,
    Math.PI,
    0,
    24,
  );

  // Interior seats + steering wheel + dash (visible through windows / open top)
  addBox(bodyGroup, 1.32, 0.22, 0.24, darkTrimMat, 0, 1.08, 0.4);
  for (const sx of [-0.36, 0.36]) {
    addBox(bodyGroup, 0.44, 0.12, 0.44, darkTrimMat, sx, 0.74, -0.04);
    addBox(bodyGroup, 0.42, 0.54, 0.11, darkTrimMat, sx, 1.04, -0.22, -0.15, 0, 0);
    addBox(bodyGroup, 0.22, 0.14, 0.08, darkTrimMat, sx, 1.36, -0.27);
  }
  // Steering column & 2-spoke wheel on +X driver side
  addCyl(bodyGroup, 0.022, 0.022, 0.36, darkTrimMat, 0.36, 1.05, 0.28, -0.85, 0, 0);
  const wheelRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.16, 0.016, 8, 24)),
    darkTrimMat,
  );
  wheelRing.position.set(0.36, 1.15, 0.16);
  wheelRing.rotation.x = 0.65;
  bodyGroup.add(wheelRing);

  // Gearshift & 4x4 transfer levers
  addCyl(bodyGroup, 0.01, 0.01, 0.34, chromeMat, 0.03, 0.78, 0.18, 0.12, 0, 0);
  addCyl(bodyGroup, 0.01, 0.01, 0.26, chromeMat, -0.07, 0.74, 0.06, 0.18, 0, 0);

  // Front Grille (7 vertical slots + twin round headlights) — clickable
  const grilleGroup = new THREE.Group();
  // Grille surround
  addBox(grilleGroup, 1.16, 0.44, 0.08, bumperGrayMat, 0, 0.87, 1.71);
  // Slotted center opening recessed backing
  addBox(grilleGroup, 0.6, 0.3, 0.05, chassisMat, 0, 0.88, 1.69);
  for (let i = -3; i <= 3; i++) {
    addBox(grilleGroup, 0.022, 0.29, 0.07, bumperGrayMat, i * 0.075, 0.88, 1.72);
  }
  // Twin round headlights
  for (const side of [-1, 1]) {
    addCyl(
      grilleGroup,
      0.11,
      0.11,
      0.06,
      chromeMat,
      side * 0.43,
      0.89,
      1.73,
      Math.PI / 2,
      0,
      0,
      20,
    );
    addCyl(
      grilleGroup,
      0.095,
      0.095,
      0.04,
      headlightMat,
      side * 0.43,
      0.89,
      1.745,
      Math.PI / 2,
      0,
      0,
      20,
    );
  }
  // Lower bumper valance intake
  addBox(grilleGroup, 0.72, 0.12, 0.06, chassisMat, 0, 0.62, 1.72);
  registerPart(grilleGroup, "front-grille");
  bodyGroup.add(grilleGroup);

  // Front Bumper + Aux Fog Lamps — clickable
  const frontBumperGroup = new THREE.Group();
  addBox(frontBumperGroup, 1.64, 0.12, 0.14, bumperGrayMat, 0, 0.5, 1.85);
  addBox(frontBumperGroup, 0.44, 0.11, 0.02, plateMat, 0, 0.5, 1.925);
  for (const side of [-1, 1]) {
    // Round auxiliary fog lamps (Photo 2)
    addCyl(
      frontBumperGroup,
      0.07,
      0.07,
      0.06,
      chromeMat,
      side * 0.35,
      0.62,
      1.83,
      Math.PI / 2,
      0,
      0,
      18,
    );
    addCyl(
      frontBumperGroup,
      0.06,
      0.06,
      0.03,
      headlightMat,
      side * 0.35,
      0.62,
      1.855,
      Math.PI / 2,
      0,
      0,
      18,
    );
  }
  registerPart(frontBumperGroup, "front-bumper");
  bodyGroup.add(frontBumperGroup);

  // Windshield Frame + Glass + Wipers — clickable
  const windshieldGroup = new THREE.Group();
  windshieldGroup.position.set(0, 1.2, 0.46);
  windshieldGroup.rotation.x = -0.14; // subtle Jeep-style rake
  // Frame posts + top bar
  addBox(windshieldGroup, 1.44, 0.06, 0.06, bodyPaintMat, 0, 0.54, 0);
  addBox(windshieldGroup, 1.44, 0.07, 0.06, bodyPaintMat, 0, 0.03, 0);
  addBox(windshieldGroup, 0.06, 0.52, 0.06, bodyPaintMat, 0.69, 0.285, 0);
  addBox(windshieldGroup, 0.06, 0.52, 0.06, bodyPaintMat, -0.69, 0.285, 0);
  // Glass
  addBox(windshieldGroup, 1.32, 0.46, 0.015, glassMat, 0, 0.285, 0);
  // Wipers
  addBox(windshieldGroup, 0.32, 0.015, 0.02, darkTrimMat, 0.24, 0.09, 0.035, 0, 0, 0.18);
  addBox(windshieldGroup, 0.32, 0.015, 0.02, darkTrimMat, -0.22, 0.09, 0.035, 0, 0, 0.18);
  registerPart(windshieldGroup, "windshield");
  bodyGroup.add(windshieldGroup);

  // Side Mirrors — clickable
  const mirrorsGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    addBox(mirrorsGroup, 0.08, 0.03, 0.03, exteriorTrimMat, side * 0.78, 1.22, 0.39);
    addBox(mirrorsGroup, 0.05, 0.2, 0.11, exteriorTrimMat, side * 0.83, 1.28, 0.38);
  }
  registerPart(mirrorsGroup, "mirrors");
  bodyGroup.add(mirrorsGroup);

  // Removable Hardtop + Rollbar inside — clickable
  const hardtopGroup = new THREE.Group();
  // Top roof panel (front & rear)
  addBox(hardtopGroup, 1.44, 0.06, 2.12, exteriorTrimMat, 0, 1.78, -0.68);
  // Rear side panels with big window cutouts
  for (const side of [-1, 1]) {
    // B-pillar band
    addBox(hardtopGroup, 0.07, 0.62, 0.22, exteriorTrimMat, side * 0.72, 1.44, -0.55);
    // Rear C-pillar corner
    addBox(hardtopGroup, 0.07, 0.62, 0.18, exteriorTrimMat, side * 0.72, 1.44, -1.62);
    // Window sill & top rail
    addBox(hardtopGroup, 0.07, 0.12, 0.94, exteriorTrimMat, side * 0.72, 1.19, -1.1);
    addBox(hardtopGroup, 0.07, 0.1, 0.94, exteriorTrimMat, side * 0.72, 1.71, -1.1);
    // Rear side glass
    addBox(hardtopGroup, 0.015, 0.42, 0.88, glassMat, side * 0.72, 1.45, -1.1);
  }
  // Rear hatch frame & glass
  addBox(hardtopGroup, 1.44, 0.1, 0.06, exteriorTrimMat, 0, 1.71, -1.68);
  addBox(hardtopGroup, 1.22, 0.46, 0.015, glassMat, 0, 1.43, -1.68);
  // Diagonal roll bar visible inside (Photo 1)
  for (const side of [-1, 1]) {
    addCyl(hardtopGroup, 0.025, 0.025, 0.88, chassisMat, side * 0.56, 1.38, -1.04, 0.75, 0, 0);
  }
  registerPart(hardtopGroup, "hardtop");
  root.add(hardtopGroup);

  // Hinged Hood (pivots around rear edge z = 0.52, y = 1.15) — clickable
  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, 1.15, 0.52);
  const hoodMeshGroup = new THREE.Group();
  // Main hood deck (from pivot z=0 out to z=+1.18, slightly tapering)
  addBox(hoodMeshGroup, 1.14, 0.04, 1.18, bodyPaintMat, 0, 0.01, 0.59);
  // Signature raised Jeep-style center bulge
  addBox(hoodMeshGroup, 0.88, 0.045, 1.14, bodyPaintMat, 0, 0.04, 0.57);
  // Front nose lip
  addBox(hoodMeshGroup, 1.1, 0.08, 0.05, bodyPaintMat, 0, -0.02, 1.17);
  // Side skirts of hood
  for (const side of [-1, 1]) {
    addBox(hoodMeshGroup, 0.04, 0.14, 1.15, bodyPaintMat, side * 0.55, -0.06, 0.58);
    // External cowl hinges + front rubber latches
    addBox(hoodMeshGroup, 0.06, 0.025, 0.08, bodyPaintMat, side * 0.42, 0.05, 0.03);
    addBox(hoodMeshGroup, 0.035, 0.08, 0.035, darkTrimMat, side * 0.57, -0.04, 1.06);
  }
  registerPart(hoodMeshGroup, "hood");
  hoodPivot.add(hoodMeshGroup);
  root.add(hoodPivot);

  // =========================================================================
  // 4. ENGINE BAY (SHARED COMPONENTS + SWAPPABLE F8 PETROL / R2 DIESEL)
  // =========================================================================
  const engineBayGroup = new THREE.Group();
  root.add(engineBayGroup);

  // Inner fender aprons so engine bay feels enclosed cleanly
  for (const side of [-1, 1]) {
    addBox(engineBayGroup, 0.03, 0.38, 1.12, chassisMat, side * 0.56, 0.8, 1.08);
  }

  // Shared: Radiator + Cap
  const radiatorGroup = new THREE.Group();
  addBox(radiatorGroup, 0.62, 0.42, 0.08, aluminumMat, 0, 0.85, 1.54);
  addBox(radiatorGroup, 0.56, 0.34, 0.09, castIronMat, 0, 0.85, 1.54); // fin core
  addBox(radiatorGroup, 0.64, 0.05, 0.1, darkTrimMat, 0, 1.06, 1.54); // top tank
  addCyl(radiatorGroup, 0.028, 0.028, 0.025, chromeMat, -0.18, 1.095, 1.54); // cap
  // Upper & lower radiator hoses
  addCyl(radiatorGroup, 0.022, 0.022, 0.34, rubberMat, -0.04, 1.01, 1.36, Math.PI / 2, 0, 0.35);
  registerPart(radiatorGroup, "radiator");
  engineBayGroup.add(radiatorGroup);

  // Shared: Expansion Tank (front-left / driver side near radiator, matching Photo 5)
  const expansionGroup = new THREE.Group();
  const expTankMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#e5e7d8", roughness: 0.45, metalness: 0.05 }),
  );
  addBox(expansionGroup, 0.12, 0.17, 0.12, expTankMat, 0.44, 0.96, 1.24);
  addCyl(expansionGroup, 0.022, 0.022, 0.02, darkTrimMat, 0.44, 1.05, 1.24);
  registerPart(expansionGroup, "expansion-tank");
  engineBayGroup.add(expansionGroup);

  // Shared: Battery 12V (on passenger/right side -X, matching Photo 5)
  const batteryGroup = new THREE.Group();
  addBox(batteryGroup, 0.18, 0.2, 0.25, darkTrimMat, -0.45, 0.9, 1.15);
  addBox(batteryGroup, 0.17, 0.025, 0.24, castIronMat, -0.45, 1.005, 1.15);
  addCyl(batteryGroup, 0.012, 0.012, 0.025, redLampMat, -0.49, 1.025, 1.22);
  addCyl(batteryGroup, 0.012, 0.012, 0.025, chromeMat, -0.41, 1.025, 1.08);
  registerPart(batteryGroup, "battery");
  engineBayGroup.add(batteryGroup);

  // Shared: Brake Booster & Master Cylinder (on firewall +X driver side, matching Photos 5 & 6)
  const boosterGroup = new THREE.Group();
  addCyl(boosterGroup, 0.12, 0.12, 0.09, chassisMat, 0.35, 0.99, 0.58, Math.PI / 2, 0, 0);
  addCyl(boosterGroup, 0.03, 0.03, 0.16, aluminumMat, 0.35, 0.99, 0.7, Math.PI / 2, 0, 0);
  addBox(boosterGroup, 0.075, 0.08, 0.11, expTankMat, 0.35, 1.06, 0.72);
  addCyl(boosterGroup, 0.02, 0.02, 0.02, darkTrimMat, 0.35, 1.105, 0.72);
  registerPart(boosterGroup, "brake-booster");
  engineBayGroup.add(boosterGroup);

  // Shared: Fuel Filter on firewall/inner fender
  const fuelFilterGroup = new THREE.Group();
  addCyl(fuelFilterGroup, 0.042, 0.042, 0.12, aluminumMat, 0.47, 0.95, 0.82);
  addBox(fuelFilterGroup, 0.08, 0.03, 0.08, darkTrimMat, 0.47, 1.02, 0.82);
  registerPart(fuelFilterGroup, "fuel-filter");
  engineBayGroup.add(fuelFilterGroup);

  // Vibrating engine assembly (holds block, fan, alternator, water pump, and F8/R2 variants)
  const engineVibratingGroup = new THREE.Group();
  engineBayGroup.add(engineVibratingGroup);

  // Common Engine Block + Oil Pan
  addBox(engineVibratingGroup, 0.24, 0.32, 0.56, castIronMat, 0, 0.78, 0.95);
  addBox(engineVibratingGroup, 0.22, 0.1, 0.48, chassisMat, 0, 0.58, 0.95);

  // Cooling Fan (spins when running)
  const coolingFanGroup = new THREE.Group();
  coolingFanGroup.position.set(0, 0.86, 1.32);
  addCyl(coolingFanGroup, 0.04, 0.04, 0.04, aluminumMat, 0, 0, 0, Math.PI / 2, 0, 0);
  for (let b = 0; b < 6; b++) {
    const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.17, 0.01)), darkTrimMat);
    const angle = (b / 6) * Math.PI * 2;
    blade.position.set(Math.cos(angle) * 0.1, Math.sin(angle) * 0.1, 0);
    blade.rotation.z = angle + Math.PI / 2;
    blade.rotation.y = 0.32;
    coolingFanGroup.add(blade);
  }
  registerPart(coolingFanGroup, "cooling-fan");
  engineVibratingGroup.add(coolingFanGroup);

  // Water Pump
  const waterPumpGroup = new THREE.Group();
  addCyl(waterPumpGroup, 0.055, 0.06, 0.09, aluminumMat, 0, 0.86, 1.25, Math.PI / 2, 0, 0);
  registerPart(waterPumpGroup, "water-pump");
  engineVibratingGroup.add(waterPumpGroup);

  // Timing Cover
  const timingCoverGroup = new THREE.Group();
  addBox(timingCoverGroup, 0.22, 0.34, 0.06, darkTrimMat, 0, 0.88, 1.22);
  addCyl(timingCoverGroup, 0.075, 0.075, 0.05, darkTrimMat, 0, 0.98, 1.23, Math.PI / 2, 0, 0);
  addCyl(timingCoverGroup, 0.06, 0.06, 0.05, darkTrimMat, 0, 0.75, 1.25, Math.PI / 2, 0, 0);
  registerPart(timingCoverGroup, "timing-cover");
  engineVibratingGroup.add(timingCoverGroup);

  // Alternator + pulley
  const alternatorGroup = new THREE.Group();
  addCyl(alternatorGroup, 0.068, 0.068, 0.14, aluminumMat, 0.22, 0.84, 1.13, Math.PI / 2, 0, 0);
  addCyl(alternatorGroup, 0.032, 0.032, 0.025, chromeMat, 0.22, 0.84, 1.22, Math.PI / 2, 0, 0);
  registerPart(alternatorGroup, "alternator");
  engineVibratingGroup.add(alternatorGroup);

  // Starter Motor
  const starterGroup = new THREE.Group();
  addCyl(starterGroup, 0.055, 0.055, 0.22, castIronMat, 0.19, 0.68, 0.74, Math.PI / 2, 0, 0);
  addCyl(starterGroup, 0.032, 0.032, 0.12, darkTrimMat, 0.22, 0.74, 0.74, Math.PI / 2, 0, 0);
  registerPart(starterGroup, "starter");
  engineVibratingGroup.add(starterGroup);

  // Oil Filter
  const oilFilterGroup = new THREE.Group();
  addCyl(oilFilterGroup, 0.042, 0.042, 0.11, amberLampMat, -0.18, 0.77, 0.95, 0, 0, Math.PI / 3);
  registerPart(oilFilterGroup, "oil-filter");
  engineVibratingGroup.add(oilFilterGroup);

  // -------------------------------------------------------------------------
  // 4A. MAZDA F8 — 1.8L PETROL ENGINE (matching Photo 5!)
  // -------------------------------------------------------------------------
  const engineF8Group = new THREE.Group();

  // Cast aluminum SOHC 8v cylinder head & valve cover with oil cap
  addBox(engineF8Group, 0.21, 0.11, 0.52, aluminumMat, 0, 0.98, 0.95);
  addBox(engineF8Group, 0.17, 0.07, 0.48, chromeMat, 0, 1.055, 0.95);
  addCyl(engineF8Group, 0.032, 0.032, 0.03, darkTrimMat, 0, 1.095, 1.12); // oil filler cap

  // Carburetor + iconic rectangular chrome/pleated air filter housing on -X side (Photo 5!)
  const f8CarbGroup = new THREE.Group();
  addBox(f8CarbGroup, 0.14, 0.09, 0.14, aluminumMat, -0.17, 0.98, 0.95); // intake/carb body
  addBox(f8CarbGroup, 0.16, 0.015, 0.24, chromeMat, -0.22, 1.05, 0.95); // bottom chrome plate
  addBox(f8CarbGroup, 0.15, 0.065, 0.22, expTankMat, -0.22, 1.09, 0.95); // pleated filter element
  addBox(f8CarbGroup, 0.17, 0.018, 0.25, chromeMat, -0.22, 1.13, 0.95); // top chrome lid
  for (const bz of [0.89, 1.01]) {
    addCyl(f8CarbGroup, 0.008, 0.008, 0.02, chromeMat, -0.22, 1.145, bz);
  }
  registerPart(f8CarbGroup, "f8-carb-airbox");
  engineF8Group.add(f8CarbGroup);

  // Distributor (Delco) at front-left of head
  const f8DistGroup = new THREE.Group();
  addCyl(f8DistGroup, 0.042, 0.038, 0.11, copperMat, 0.14, 1.04, 1.12, 0.15, 0, -0.35);
  addCyl(f8DistGroup, 0.044, 0.044, 0.05, darkTrimMat, 0.16, 1.09, 1.13, 0.15, 0, -0.35);
  registerPart(f8DistGroup, "f8-distributor");
  engineF8Group.add(f8DistGroup);

  // Spark plugs & HT wires
  const f8WiresGroup = new THREE.Group();
  for (let c = 0; c < 4; c++) {
    const pz = 0.78 + c * 0.115;
    addCyl(f8WiresGroup, 0.01, 0.01, 0.06, expTankMat, 0.11, 0.99, pz, 0, 0, -0.7);
    addBox(f8WiresGroup, 0.04, 0.012, 0.012, redLampMat, 0.13, 1.03, pz);
  }
  registerPart(f8WiresGroup, "f8-spark-wires");
  engineF8Group.add(f8WiresGroup);

  // Ignition coil on passenger inner fender
  const f8CoilGroup = new THREE.Group();
  addCyl(f8CoilGroup, 0.032, 0.032, 0.11, darkTrimMat, -0.47, 0.98, 0.78);
  addCyl(f8CoilGroup, 0.012, 0.012, 0.03, copperMat, -0.47, 1.04, 0.78);
  registerPart(f8CoilGroup, "f8-coil");
  engineF8Group.add(f8CoilGroup);

  // Exhaust manifold (+X side)
  addBox(engineF8Group, 0.08, 0.09, 0.44, castIronMat, 0.16, 0.93, 0.95);

  engineVibratingGroup.add(engineF8Group);

  // -------------------------------------------------------------------------
  // 4B. MAZDA R2 — 2.2L DIESEL ENGINE (matching Photo 6!)
  // -------------------------------------------------------------------------
  const engineR2Group = new THREE.Group();

  // Cylinder head + iconic black valve cover with orange "MAGMA" plate (Photo 6!)
  const r2HeadGroup = new THREE.Group();
  addBox(r2HeadGroup, 0.22, 0.12, 0.54, aluminumMat, 0, 0.98, 0.95);
  addBox(r2HeadGroup, 0.18, 0.085, 0.5, darkTrimMat, 0, 1.075, 0.95);
  const magmaTex = trackTex(createMagmaBadgeTexture());
  const magmaMat = trackMat(new THREE.MeshStandardMaterial({ map: magmaTex, roughness: 0.4 }));
  addBox(r2HeadGroup, 0.075, 0.012, 0.22, magmaMat, 0, 1.12, 0.91, 0, Math.PI / 2, 0);
  addCyl(r2HeadGroup, 0.035, 0.035, 0.025, darkTrimMat, 0, 1.12, 1.12); // oil cap
  registerPart(r2HeadGroup, "r2-cylinder-head");
  engineR2Group.add(r2HeadGroup);

  // VE Rotary Injection Pump (on +X driver side, matching Photo 6!)
  const r2PumpGroup = new THREE.Group();
  addCyl(r2PumpGroup, 0.068, 0.068, 0.22, aluminumMat, 0.21, 0.89, 1.02, Math.PI / 2, 0, 0);
  addBox(r2PumpGroup, 0.09, 0.1, 0.11, castIronMat, 0.21, 0.94, 0.96);
  addCyl(r2PumpGroup, 0.045, 0.045, 0.08, castIronMat, 0.21, 0.89, 0.87, Math.PI / 2, 0, 0); // distributor head
  registerPart(r2PumpGroup, "r2-injection-pump");
  engineR2Group.add(r2PumpGroup);

  // 4 Diesel Injectors + steel high-pressure lines
  const r2InjectorsGroup = new THREE.Group();
  for (let c = 0; c < 4; c++) {
    const iz = 0.78 + c * 0.115;
    addCyl(r2InjectorsGroup, 0.012, 0.012, 0.08, chromeMat, 0.12, 1.0, iz, 0, 0, -0.55);
    addBox(r2InjectorsGroup, 0.09, 0.008, 0.008, chromeMat, 0.17, 0.98, (iz + 0.88) / 2);
  }
  registerPart(r2InjectorsGroup, "r2-injectors");
  engineR2Group.add(r2InjectorsGroup);

  // 4 Glow Plugs + copper busbar
  const r2GlowGroup = new THREE.Group();
  for (let c = 0; c < 4; c++) {
    const gz = 0.79 + c * 0.115;
    addCyl(r2GlowGroup, 0.008, 0.008, 0.055, copperMat, 0.12, 0.95, gz, 0, 0, -0.95);
  }
  addBox(r2GlowGroup, 0.014, 0.012, 0.36, copperMat, 0.145, 0.965, 0.96);
  registerPart(r2GlowGroup, "r2-glow-plugs");
  engineR2Group.add(r2GlowGroup);

  // Cast aluminum intake manifold + large corrugated intake duct on -X side (Photo 6!)
  const r2IntakeGroup = new THREE.Group();
  addBox(r2IntakeGroup, 0.12, 0.09, 0.44, aluminumMat, -0.17, 1.0, 0.95);
  addCyl(r2IntakeGroup, 0.052, 0.052, 0.32, rubberMat, -0.34, 1.0, 0.95, 0, 0, Math.PI / 2);
  addCyl(r2IntakeGroup, 0.11, 0.11, 0.24, darkTrimMat, -0.45, 0.98, 0.78, Math.PI / 2, 0, 0); // round air canister
  registerPart(r2IntakeGroup, "r2-air-intake");
  engineR2Group.add(r2IntakeGroup);

  // R2 Exhaust manifold + optional Turbocharger VJ11
  addBox(engineR2Group, 0.08, 0.09, 0.44, castIronMat, -0.16, 0.89, 0.95);
  const turboGroup = new THREE.Group();
  addCyl(turboGroup, 0.068, 0.068, 0.07, castIronMat, -0.25, 0.86, 0.82, 0, 0, Math.PI / 2);
  addCyl(turboGroup, 0.062, 0.062, 0.07, aluminumMat, -0.25, 0.86, 0.9, 0, 0, Math.PI / 2);
  registerPart(turboGroup, "r2-turbo");
  engineR2Group.add(turboGroup);

  engineVibratingGroup.add(engineR2Group);
  engineR2Group.visible = false;

  // =========================================================================
  // 5. STATE CONTROLS & CLEANUP
  // =========================================================================
  let currentHovered: string | null = null;
  let currentSelected: string | null = null;

  const applyHighlights = () => {
    for (const [key, meshes] of partMeshes.entries()) {
      const isSelected = key === currentSelected;
      const isHovered = key === currentHovered;
      for (const mesh of meshes) {
        const mat = mesh.material;
        if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
        if (isSelected) {
          mat.emissive.set("#22c55e");
          mat.emissiveIntensity = 0.55;
        } else if (isHovered) {
          mat.emissive.set("#f59e0b");
          mat.emissiveIntensity = 0.42;
        } else {
          const baseColor = mat.userData.baseEmissive as THREE.Color | undefined;
          const baseInt = (mat.userData.baseEmissiveIntensity as number | undefined) ?? 0;
          if (baseColor) mat.emissive.copy(baseColor);
          else mat.emissive.set("#000000");
          mat.emissiveIntensity = baseInt;
        }
      }
    }
  };

  return {
    root,
    hoodPivot,
    hardtopGroup,
    engineF8Group,
    engineR2Group,
    turboGroup,
    coolingFanGroup,
    engineVibratingGroup,
    paintMaterials,
    bodyXrayMaterials,
    partMeshes,
    setEngine(engine: EngineVariant) {
      engineF8Group.visible = engine === "F8";
      engineR2Group.visible = engine === "R2";
    },
    setTurbo(enabled: boolean) {
      turboGroup.visible = enabled;
    },
    setHardtop(visible: boolean) {
      hardtopGroup.visible = visible;
    },
    setPaintColor(hex: string) {
      for (const mat of paintMaterials) {
        mat.color.set(hex);
      }
    },
    setXray(enabled: boolean) {
      for (const mat of bodyXrayMaterials) {
        mat.transparent = enabled;
        mat.opacity = enabled ? 0.22 : 1;
        mat.depthWrite = !enabled;
        mat.needsUpdate = true;
      }
    },
    highlightPart(hoveredKey: string | null, selectedKey: string | null) {
      currentHovered = hoveredKey;
      currentSelected = selectedKey;
      applyHighlights();
    },
    dispose() {
      for (const g of disposableGeometries) g.dispose();
      for (const m of disposableMaterials) m.dispose();
      for (const t of disposableTextures) t.dispose();
    },
  };
}

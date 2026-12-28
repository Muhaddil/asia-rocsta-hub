import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildRocstaScene, type RocstaSceneHandles } from "./rocsta-scene";
import { VIEWER_3D_PARTS, type EngineVariant } from "@/data/viewer-3d";
import { useLanguage } from "@/components/language-provider";
import { useTheme } from "@/components/theme-provider";

export interface CameraGoal {
  position: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

interface RocstaCanvasProps {
  engine: EngineVariant;
  hoodOpen: boolean;
  hardtopVisible: boolean;
  turboVisible: boolean;
  xrayEnabled: boolean;
  engineRunning: boolean;
  paintHex: string;
  selectedPartKey: string | null;
  cameraGoal: CameraGoal | null;
  onSelectPart: (partKey: string | null) => void;
}

export function RocstaCanvas({
  engine,
  hoodOpen,
  hardtopVisible,
  turboVisible,
  xrayEnabled,
  engineRunning,
  paintHex,
  selectedPartKey,
  cameraGoal,
  onSelectPart,
}: RocstaCanvasProps) {
  const { t, language } = useLanguage();
  const { resolved } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<RocstaSceneHandles | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const threeSceneRef = useRef<THREE.Scene | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState<number | null>(null);
  const [sceneError, setSceneError] = useState<string | null>(null);

  const hoodOpenRef = useRef(hoodOpen);
  const engineRunningRef = useRef(engineRunning);
  const engineRef = useRef(engine);
  const hardtopVisibleRef = useRef(hardtopVisible);
  const turboVisibleRef = useRef(turboVisible);
  const xrayEnabledRef = useRef(xrayEnabled);
  const paintHexRef = useRef(paintHex);
  const languageRef = useRef(language);
  const selectedKeyRef = useRef(selectedPartKey);
  const hoveredKeyRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelectPart);

  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(3.7, 2.0, 3.6),
    target: new THREE.Vector3(0, 0.75, 0),
    active: false,
  });

  const [hoveredInfo, setHoveredInfo] = useState<{
    key: string;
    label: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    hoodOpenRef.current = hoodOpen;
  }, [hoodOpen]);

  useEffect(() => {
    engineRunningRef.current = engineRunning;
  }, [engineRunning]);

  useEffect(() => {
    engineRef.current = engine;
    sceneRef.current?.setEngine(engine);
    sceneRef.current?.setTurbo(turboVisibleRef.current && engine === "R2");
  }, [engine]);

  useEffect(() => {
    selectedKeyRef.current = selectedPartKey;
    sceneRef.current?.highlightPart(hoveredKeyRef.current, selectedPartKey);
  }, [selectedPartKey]);

  useEffect(() => {
    onSelectRef.current = onSelectPart;
  }, [onSelectPart]);

  useEffect(() => {
    hardtopVisibleRef.current = hardtopVisible;
    sceneRef.current?.setHardtop(hardtopVisible);
  }, [hardtopVisible]);

  useEffect(() => {
    turboVisibleRef.current = turboVisible;
    sceneRef.current?.setTurbo(turboVisible && engineRef.current === "R2");
  }, [turboVisible]);

  useEffect(() => {
    xrayEnabledRef.current = xrayEnabled;
    sceneRef.current?.setXray(xrayEnabled);
  }, [xrayEnabled]);

  useEffect(() => {
    paintHexRef.current = paintHex;
    sceneRef.current?.setPaintColor(paintHex);
  }, [paintHex]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    if (!cameraGoal) return;
    cameraGoalRef.current = {
      pos: new THREE.Vector3(...cameraGoal.position),
      target: new THREE.Vector3(...cameraGoal.target),
      active: true,
    };
  }, [cameraGoal]);

  // Update background & grid colors cleanly when theme changes
  useEffect(() => {
    const scene = threeSceneRef.current;
    if (!scene) return;
    const isDark = resolved === "dark";
    scene.background = new THREE.Color(isDark ? "#0f141c" : "#eef2f6");
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.set(isDark ? "#0f141c" : "#eef2f6");
    }
    if (gridRef.current) {
      scene.remove(gridRef.current);
      gridRef.current.geometry.dispose();
      if (Array.isArray(gridRef.current.material)) {
        gridRef.current.material.forEach((m) => m.dispose());
      } else {
        gridRef.current.material.dispose();
      }
      const nextGrid = new THREE.GridHelper(
        14,
        28,
        isDark ? 0x2f3b4d : 0xc2ccd6,
        isDark ? 0x1d2531 : 0xdce3ea,
      );
      nextGrid.position.y = 0.002;
      scene.add(nextGrid);
      gridRef.current = nextGrid;
    }
  }, [resolved]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      const msg = document.createElement("div");
      msg.className =
        "flex h-full min-h-[420px] items-center justify-center p-8 text-center text-sm text-muted-foreground";
      msg.textContent =
        language === "en"
          ? "3D WebGL context could not be initialized on this device."
          : "No se pudo inicializar el visor 3D WebGL en este dispositivo.";
      container.replaceChildren(msg);
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const isDark = resolved === "dark";
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDark ? "#0f141c" : "#eef2f6");
    scene.fog = new THREE.Fog(isDark ? "#0f141c" : "#eef2f6", 9, 22);
    threeSceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(3.7, 2.0, 3.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.75, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.05;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();

    const stopAutoCamera = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener("start", stopAutoCamera);

    // Studio lighting
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.0);
    keyLight.position.set(4.5, 6.5, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.75);
    fillLight.position.set(-4.5, 3.0, -3.5);
    scene.add(fillLight);

    const underLight = new THREE.DirectionalLight(0xf1f5f9, 0.45);
    underLight.position.set(0, -1.5, 2.0);
    scene.add(underLight);

    // Ground & Grid
    const shadowPlaneGeo = new THREE.PlaneGeometry(16, 16);
    const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.24 });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const grid = new THREE.GridHelper(
      14,
      28,
      isDark ? 0x2f3b4d : 0xc2ccd6,
      isDark ? 0x1d2531 : 0xdce3ea,
    );
    grid.position.y = 0.002;
    scene.add(grid);
    gridRef.current = grid;

    let rocsta: RocstaSceneHandles | null = null;
    let cancelled = false;
    void (async () => {
      try {
        const handles = await buildRocstaScene(paintHexRef.current, (percent) => {
          if (!cancelled) setLoadProgress(percent);
        });
        if (!cancelled && handles) {
          rocsta = handles;
          sceneRef.current = handles;
          handles.setEngine(engineRef.current);
          handles.setHardtop(hardtopVisibleRef.current);
          handles.setTurbo(turboVisibleRef.current && engineRef.current === "R2");
          handles.setXray(xrayEnabledRef.current);
          handles.setPaintColor(paintHexRef.current);
          handles.highlightPart(null, selectedKeyRef.current);
          scene.add(handles.root);
          setSceneReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("[viewer] buildRocstaScene failed:", err);
          setSceneError(String(err));
        }
      }
    })();

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number; pointerId: number } | null = null;
    const activePointers = new Set<number>();
    let hoverRaf = 0;
    let pendingHover: { clientX: number; clientY: number } | null = null;

    const isEffectivelyVisible = (mesh: THREE.Mesh): boolean => {
      let cur: THREE.Object3D | null = mesh;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    const getVisibleMeshes = (): THREE.Mesh[] => {
      const list: THREE.Mesh[] = [];
      rocsta?.root.traverse((child) => {
        if (child instanceof THREE.Mesh && isEffectivelyVisible(child)) list.push(child);
      });
      return list;
    };

    const pickPartAt = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(getVisibleMeshes(), false);
      if (hits.length === 0) return null;

      if (xrayEnabledRef.current) {
        // In x-ray mode the body is translucent, so pick the first solid part behind it.
        const partHit = hits.find((hit) => {
          if (typeof hit.object.userData.partKey !== "string") return false;
          const mat = (hit.object as THREE.Mesh).material;
          if (Array.isArray(mat)) return true;
          return !mat.transparent || mat.opacity >= 0.5;
        });
        return (partHit?.object.userData.partKey as string | undefined) ?? null;
      }

      // Without x-ray, opaque body panels occlude parts behind them.
      return (hits[0].object.userData.partKey as string | undefined) ?? null;
    };

    const processHover = () => {
      hoverRaf = 0;
      if (!pendingHover) return;
      const { clientX, clientY } = pendingHover;
      pendingHover = null;

      const key = pickPartAt(clientX, clientY);
      if (hoveredKeyRef.current !== key) {
        hoveredKeyRef.current = key;
        rocsta?.highlightPart(key, selectedKeyRef.current);
      }
      if (key) {
        const rect = container.getBoundingClientRect();
        const spec = VIEWER_3D_PARTS.find((p) => p.key === key);
        const label = spec ? spec.label[languageRef.current] || spec.label.es : key;
        const halfTooltip = Math.min(112, rect.width / 2);
        setHoveredInfo({
          key,
          label,
          x: Math.max(halfTooltip, Math.min(clientX - rect.left, rect.width - halfTooltip)),
          y: clientY - rect.top,
        });
        renderer.domElement.style.cursor = "pointer";
      } else {
        setHoveredInfo(null);
        renderer.domElement.style.cursor = "grab";
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      pendingHover = { clientX: e.clientX, clientY: e.clientY };
      if (!hoverRaf) hoverRaf = requestAnimationFrame(processHover);
    };

    const handlePointerDown = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      pointerDownPos =
        activePointers.size === 1 ? { x: e.clientX, y: e.clientY, pointerId: e.pointerId } : null;
      if (!hoveredKeyRef.current) {
        renderer.domElement.style.cursor = "grabbing";
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (!pointerDownPos || pointerDownPos.pointerId !== e.pointerId) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (dist < 6) {
        const hitKey = pickPartAt(e.clientX, e.clientY);
        onSelectRef.current(hitKey);
      }
    };

    const handlePointerLeave = () => {
      pendingHover = null;
      if (hoverRaf) {
        cancelAnimationFrame(hoverRaf);
        hoverRaf = 0;
      }
      hoveredKeyRef.current = null;
      rocsta?.highlightPart(null, selectedKeyRef.current);
      setHoveredInfo(null);
    };

    const handlePointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      pointerDownPos = null;
      renderer.domElement.style.cursor = "grab";
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);
    renderer.domElement.addEventListener("pointercancel", handlePointerCancel);
    renderer.domElement.addEventListener("pointerleave", handlePointerLeave);

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, Math.floor(entry.contentRect.width));
      const h = Math.max(240, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Pause rendering while the viewport is scrolled out of view
    let onScreen = true;
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
    });
    intersectionObserver.observe(container);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!onScreen) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Smooth hood hinge animation (pivots up around -X)
      if (rocsta) {
        const targetHoodAngle = hoodOpenRef.current ? -1.12 : 0;
        rocsta.hoodPivot.rotation.x +=
          (targetHoodAngle - rocsta.hoodPivot.rotation.x) * Math.min(1, dt * 8);
      }

      // Smooth camera transition
      if (cameraGoalRef.current.active) {
        const lerpAlpha = Math.min(1, dt * 5.5);
        camera.position.lerp(cameraGoalRef.current.pos, lerpAlpha);
        controls.target.lerp(cameraGoalRef.current.target, lerpAlpha);
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.02 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.02
        ) {
          cameraGoalRef.current.active = false;
        }
      }

      // Engine running animation: fan spin + subtle idle vibration
      if (rocsta) {
        if (engineRunningRef.current) {
          const isDiesel = engineRef.current === "R2";
          rocsta.coolingFanGroup.rotation.z += dt * (isDiesel ? 20 : 24);
          const amp = isDiesel ? 0.0028 : 0.0014;
          const freq = isDiesel ? 42 : 56;
          rocsta.engineVibratingGroup.position.y = Math.sin(elapsed * freq) * amp;
          rocsta.engineVibratingGroup.rotation.z = Math.cos(elapsed * freq * 0.7) * amp * 1.4;
        } else {
          rocsta.engineVibratingGroup.position.y *= 0.85;
          rocsta.engineVibratingGroup.rotation.z *= 0.85;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      if (hoverRaf) cancelAnimationFrame(hoverRaf);
      sceneRef.current = null;
      setSceneReady(false);
      setLoadProgress(null);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      controls.removeEventListener("start", stopAutoCamera);
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      renderer.domElement.removeEventListener("pointercancel", handlePointerCancel);
      renderer.domElement.removeEventListener("pointerleave", handlePointerLeave);
      rocsta?.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      if (gridRef.current) {
        gridRef.current.geometry.dispose();
        if (Array.isArray(gridRef.current.material)) {
          gridRef.current.material.forEach((m) => m.dispose());
        } else {
          gridRef.current.material.dispose();
        }
      }
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // Initial mount builds scene once; prop updates synchronize via refs & effects
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={t("viewer.canvasLabel")}
      className="relative h-full w-full select-none overflow-hidden"
    >
      {!sceneReady && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-4 text-center text-sm text-muted-foreground animate-pulse"
        >
          {sceneError
            ? t("viewer.loadError")
            : loadProgress !== null && loadProgress > 0
              ? `${t("viewer.loading")} ${loadProgress}%`
              : t("viewer.loading")}
        </div>
      )}
      {hoveredInfo && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20 max-w-56 -translate-x-1/2 -translate-y-full rounded-md border border-border bg-card/95 px-2.5 py-1 text-center text-xs font-semibold text-foreground shadow-md backdrop-blur-sm"
          style={{
            left: hoveredInfo.x,
            top: Math.max(36, hoveredInfo.y - 12),
          }}
        >
          {hoveredInfo.label}
        </div>
      )}
    </div>
  );
}

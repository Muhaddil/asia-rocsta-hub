import { lazy, Suspense, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "@tanstack/react-router";
import {
  Box,
  Camera,
  CheckCircle2,
  ChevronRight,
  Cog,
  Eye,
  ExternalLink,
  Flame,
  Fuel,
  HelpCircle,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Wrench,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { parts as staticParts } from "@/data/parts";
import { localize, type Part } from "@/data/types";
import {
  CAMERA_PRESETS,
  PAINT_PRESETS,
  VIEWER_3D_PARTS,
  resolvePartId,
  type CameraPreset,
  type EngineVariant,
  type PartZone,
  type Viewer3DPartSpec,
} from "@/data/viewer-3d";
import { localePath } from "@/lib/locale-helpers";
import type { CameraGoal } from "./rocsta-canvas";

const LazyRocstaCanvas = lazy(() =>
  import("./rocsta-canvas").then((mod) => ({ default: mod.RocstaCanvas })),
);

const ZONE_ORDER: PartZone[] = ["engine", "drivetrain", "chassis", "exterior"];

const emptySubscribe = () => () => {};

export function RocstaViewer() {
  const { t, language } = useLanguage();
  const lp = (path: string) => localePath(path, language);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [engine, setEngine] = useState<EngineVariant>("F8");
  const [hoodOpen, setHoodOpen] = useState(false);
  const [hardtopVisible, setHardtopVisible] = useState(true);
  const [turboVisible, setTurboVisible] = useState(false);
  const [xrayEnabled, setXrayEnabled] = useState(false);
  const [engineRunning, setEngineRunning] = useState(false);
  const [paintHex, setPaintHex] = useState(PAINT_PRESETS[0].hex);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [activeZone, setActiveZone] = useState<PartZone | "all">("all");
  const [cameraGoal, setCameraGoal] = useState<CameraGoal | null>(null);
  const cameraNonceRef = useRef(0);

  const partsById = useMemo(() => {
    const map = new Map<string, Part>();
    for (const p of staticParts) {
      map.set(p.id, p);
    }
    return map;
  }, []);

  const visibleSpecs = useMemo(() => {
    return VIEWER_3D_PARTS.filter((spec) => {
      if (spec.motor !== "ambos" && spec.motor !== engine) return false;
      if (spec.key === "r2-turbo" && (engine !== "R2" || !turboVisible)) return false;
      return true;
    });
  }, [engine, turboVisible]);

  const filteredDirectory = useMemo(() => {
    if (activeZone === "all") return visibleSpecs;
    return visibleSpecs.filter((s) => s.zone === activeZone);
  }, [visibleSpecs, activeZone]);

  const selectedSpec = useMemo(
    () => VIEWER_3D_PARTS.find((s) => s.key === selectedKey) ?? null,
    [selectedKey],
  );

  const selectedPart: Part | null = useMemo(() => {
    if (!selectedSpec) return null;
    const id = resolvePartId(selectedSpec, engine);
    if (!id) return null;
    return partsById.get(id) ?? null;
  }, [selectedSpec, engine, partsById]);

  const triggerCamera = (position: [number, number, number], target: [number, number, number]) => {
    cameraNonceRef.current += 1;
    setCameraGoal({ position, target, nonce: cameraNonceRef.current });
  };

  const handleEngineChange = (nextEngine: EngineVariant) => {
    setEngine(nextEngine);
    // Clear selection if selected part belongs only to the other engine
    if (selectedSpec && selectedSpec.motor !== "ambos" && selectedSpec.motor !== nextEngine) {
      setSelectedKey(null);
    }
    if (!hoodOpen) {
      setHoodOpen(true);
      const enginePreset = CAMERA_PRESETS.find((c) => c.id === "engine");
      if (enginePreset) triggerCamera(enginePreset.position, enginePreset.target);
    }
  };

  const handlePreset = (preset: CameraPreset) => {
    if (preset.openHood) {
      setHoodOpen(true);
    }
    if (preset.id === "chassis") {
      setXrayEnabled(true);
    }
    triggerCamera(preset.position, preset.target);
  };

  const handleSelectSpecFromList = (spec: Viewer3DPartSpec) => {
    setSelectedKey(spec.key);
    if (spec.requiresHoodOpen && !hoodOpen) {
      setHoodOpen(true);
    }
    if ((spec.zone === "drivetrain" || spec.zone === "chassis") && !xrayEnabled) {
      setXrayEnabled(true);
    }
    triggerCamera(spec.cameraPosition, spec.cameraTarget);
  };

  const handleResetView = () => {
    setSelectedKey(null);
    setXrayEnabled(false);
    const exterior = CAMERA_PRESETS[0];
    triggerCamera(exterior.position, exterior.target);
  };

  const zoneLabel = (zone: PartZone) => {
    switch (zone) {
      case "engine":
        return t("viewer.zone.engine");
      case "drivetrain":
        return t("viewer.zone.drivetrain");
      case "chassis":
        return t("viewer.zone.chassis");
      case "exterior":
        return t("viewer.zone.exterior");
    }
  };

  const getStatusBadge = (status: Part["status"]) => {
    switch (status) {
      case "verified":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 gap-1">
            <CheckCircle2 className="size-3" /> {t("home.popular.verified")}
          </Badge>
        );
      case "mod":
        return (
          <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 gap-1">
            <Wrench className="size-3" /> {t("home.popular.requiresMod")}
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="gap-1 text-muted-foreground">
            <HelpCircle className="size-3" /> {t("parts.filter.statusUnverified")}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Studio Control Bar */}
      <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        {/* Engine Switcher (F8 Petrol vs R2 Diesel) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
            {t("viewer.engineLabel")}:
          </span>
          <div className="inline-flex rounded-lg border border-border bg-muted/50 p-1">
            <button
              type="button"
              onClick={() => handleEngineChange("F8")}
              className={[
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-all",
                engine === "F8"
                  ? "bg-rocsta-green text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              <Flame className="size-3.5" />
              Mazda F8 · 1.8 {t("viewer.petrol")}
            </button>
            <button
              type="button"
              onClick={() => handleEngineChange("R2")}
              className={[
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-all",
                engine === "R2"
                  ? "bg-amber-600 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              <Fuel className="size-3.5" />
              Mazda R2 · 2.2 {t("viewer.diesel")}
            </button>
          </div>

          {engine === "R2" && (
            <button
              type="button"
              onClick={() => setTurboVisible((v) => !v)}
              className={[
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors",
                turboVisible
                  ? "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-border bg-background text-muted-foreground hover:text-foreground",
              ].join(" ")}
              title={t("viewer.turboHint")}
            >
              <Sparkles className="size-3.5" />
              Turbo R2-T
            </button>
          )}
        </div>

        {/* Interactive Toggles + Paint Swatches */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !hoodOpen;
              setHoodOpen(next);
              if (next) {
                const p = CAMERA_PRESETS.find((c) => c.id === "engine");
                if (p) triggerCamera(p.position, p.target);
              }
            }}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-all",
              hoodOpen
                ? "border-rocsta-green bg-rocsta-green/10 text-rocsta-green"
                : "border-border bg-background hover:bg-muted",
            ].join(" ")}
          >
            <Cog className="size-3.5" />
            {hoodOpen ? t("viewer.closeHood") : t("viewer.openHood")}
          </button>

          <button
            type="button"
            onClick={() => setHardtopVisible((v) => !v)}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              !hardtopVisible
                ? "border-rocsta-accent bg-rocsta-accent/15 text-foreground"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            <Box className="size-3.5" />
            {hardtopVisible ? t("viewer.removeTop") : t("viewer.putTop")}
          </button>

          <button
            type="button"
            onClick={() => setXrayEnabled((v) => !v)}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              xrayEnabled
                ? "border-sky-500/60 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            <Eye className="size-3.5" />
            {t("viewer.xray")}
          </button>

          <button
            type="button"
            onClick={() => setEngineRunning((v) => !v)}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              engineRunning
                ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            {engineRunning ? <Square className="size-3" /> : <Play className="size-3.5" />}
            {engineRunning ? t("viewer.stopEngine") : t("viewer.startEngine")}
          </button>

          <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-border">
            {PAINT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setPaintHex(preset.hex)}
                aria-label={preset.label[language] || preset.label.es}
                title={preset.label[language] || preset.label.es}
                className={[
                  "size-5 rounded-full border-2 transition-transform",
                  paintHex === preset.hex
                    ? "border-rocsta-green scale-115 shadow-sm"
                    : "border-border hover:scale-105",
                ].join(" ")}
                style={{ backgroundColor: preset.hex }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Layout: 3D Viewport + Side Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* 3D Viewport */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="relative h-[440px] sm:h-[540px] w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            {mounted ? (
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    {t("viewer.loading")}
                  </div>
                }
              >
                <LazyRocstaCanvas
                  engine={engine}
                  hoodOpen={hoodOpen}
                  hardtopVisible={hardtopVisible}
                  turboVisible={turboVisible}
                  xrayEnabled={xrayEnabled}
                  engineRunning={engineRunning}
                  paintHex={paintHex}
                  selectedPartKey={selectedKey}
                  cameraGoal={cameraGoal}
                  onSelectPart={setSelectedKey}
                />
              </Suspense>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                {t("viewer.loading")}
              </div>
            )}

            {/* Top-left floating badge showing active engine */}
            <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2">
              <div className="rounded-lg border border-border/80 bg-card/85 px-2.5 py-1 text-[11px] font-bold backdrop-blur-md shadow-sm flex items-center gap-1.5">
                <span
                  className={
                    engine === "F8"
                      ? "size-2 rounded-full bg-emerald-500"
                      : "size-2 rounded-full bg-amber-500"
                  }
                />
                {engine === "F8" ? "Mazda F8 (1.8L · 8v)" : "Mazda R2 (2.2L · Diesel)"}
              </div>
              {hoodOpen && (
                <div className="rounded-lg border border-rocsta-green/40 bg-rocsta-green/15 text-rocsta-green px-2 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
                  {t("viewer.hoodOpenBadge")}
                </div>
              )}
            </div>

            {/* Top-right reset button */}
            <button
              type="button"
              onClick={handleResetView}
              className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-card/85 px-2.5 py-1.5 text-[11px] font-semibold text-foreground backdrop-blur-md hover:bg-card shadow-sm transition-colors"
            >
              <RotateCcw className="size-3.5" />
              {t("viewer.resetView")}
            </button>

            {/* Bottom camera presets */}
            <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-border/80 bg-card/85 p-1 backdrop-blur-md shadow-sm">
                <Camera className="size-3.5 text-muted-foreground ml-1.5 hidden sm:block" />
                {CAMERA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePreset(preset)}
                    className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted transition-colors"
                  >
                    {preset.label[language] || preset.label.es}
                  </button>
                ))}
              </div>
              <span className="hidden md:inline-block rounded-lg border border-border/70 bg-card/80 px-2.5 py-1 text-[10px] font-medium text-muted-foreground backdrop-blur-md">
                {t("viewer.controlsHint")}
              </span>
            </div>
          </div>
        </div>

        {/* Right Side Panel: Selected Part Technical Card + Quick Parts Directory */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Selected Part Card */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            {selectedSpec && selectedPart ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-rocsta-green">
                      {zoneLabel(selectedSpec.zone)}
                    </div>
                    <h2 className="text-base font-bold text-foreground mt-0.5">
                      {localize(selectedPart.name, language)}
                    </h2>
                  </div>
                  <Badge variant="secondary" className="font-mono text-[10px] shrink-0">
                    {selectedPart.motor === "ambos"
                      ? t("parts.filter.engineBoth")
                      : selectedPart.motor}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {getStatusBadge(selectedPart.status)}
                  <span className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                    OEM: {localize(selectedPart.oem, language)}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  {localize(selectedPart.description, language)}
                </p>

                {selectedPart.equiv.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {t("viewer.equivalences")}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {selectedPart.equiv.slice(0, 4).map((eq) => (
                        <span
                          key={eq}
                          className="rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-foreground"
                        >
                          {eq}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedPart.refs && selectedPart.refs.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {t("viewer.aftermarketRefs")}
                    </div>
                    <p className="font-mono text-[11px] text-foreground">
                      {selectedPart.refs.join(" · ")}
                    </p>
                  </div>
                )}

                {selectedPart.notes && (
                  <div className="rounded-lg border border-border/70 bg-muted/30 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                    {localize(selectedPart.notes, language)}
                  </div>
                )}

                <div className="pt-1 flex items-center gap-2">
                  <Link
                    to={lp("/parts") as "/{-$locale}/parts/"}
                    search={{
                      search: localize(selectedPart.name, language),
                      motor: engine,
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rocsta-green px-3 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    {t("viewer.openInCatalog")}
                    <ExternalLink className="size-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-4 text-center space-y-2">
                <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-rocsta-green/10 text-rocsta-green">
                  <Layers className="size-5" />
                </div>
                <h2 className="text-sm font-bold text-foreground">
                  {t("viewer.selectPromptTitle")}
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t("viewer.selectPromptDesc")}
                </p>
              </div>
            )}
          </div>

          {/* Interactive Parts Directory */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {t("viewer.clickableParts")} ({visibleSpecs.length})
              </h3>
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setActiveZone("all")}
                className={[
                  "rounded-md px-2 py-1 text-[11px] font-semibold transition-colors",
                  activeZone === "all"
                    ? "bg-rocsta-green text-primary-foreground"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground",
                ].join(" ")}
              >
                {t("viewer.zone.all")}
              </button>
              {ZONE_ORDER.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setActiveZone(z)}
                  className={[
                    "rounded-md px-2 py-1 text-[11px] font-semibold transition-colors",
                    activeZone === z
                      ? "bg-rocsta-green text-primary-foreground"
                      : "bg-muted/60 text-muted-foreground hover:text-foreground",
                  ].join(" ")}
                >
                  {zoneLabel(z)}
                </button>
              ))}
            </div>

            <div className="max-h-[290px] overflow-y-auto pr-1 space-y-1">
              {filteredDirectory.map((spec) => {
                const active = selectedKey === spec.key;
                const partId = resolvePartId(spec, engine);
                const part = partId ? partsById.get(partId) : undefined;
                return (
                  <button
                    key={spec.key}
                    type="button"
                    onClick={() => handleSelectSpecFromList(spec)}
                    className={[
                      "w-full flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-all",
                      active
                        ? "border-rocsta-green bg-rocsta-green/10 text-foreground font-semibold"
                        : "border-transparent hover:border-border hover:bg-muted/50 text-muted-foreground hover:text-foreground",
                    ].join(" ")}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-foreground">
                        {spec.label[language] || spec.label.es}
                      </div>
                      {part && (
                        <div className="truncate font-mono text-[10px] text-muted-foreground">
                          {localize(part.oem, language)}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {spec.motor !== "ambos" && (
                        <span
                          className={[
                            "rounded px-1.5 py-0.5 text-[9px] font-bold uppercase",
                            spec.motor === "F8"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                          ].join(" ")}
                        >
                          {spec.motor}
                        </span>
                      )}
                      <ChevronRight className="size-3.5 opacity-60" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

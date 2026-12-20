import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
  const [showAllParts, setShowAllParts] = useState(false);
  const [cameraGoal, setCameraGoal] = useState<CameraGoal | null>(null);
  const cameraNonceRef = useRef(0);
  const selectedCardRef = useRef<HTMLDivElement>(null);
  const pendingMobileScrollRef = useRef(false);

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

  const handleSelectPartFromCanvas = (key: string | null) => {
    if (key) pendingMobileScrollRef.current = true;
    setSelectedKey(key);
  };

  useEffect(() => {
    if (!pendingMobileScrollRef.current || !selectedKey) return;
    pendingMobileScrollRef.current = false;
    if (window.matchMedia("(max-width: 1023px)").matches) {
      selectedCardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedKey]);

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
          <span className="mr-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {t("viewer.engineLabel")}:
          </span>
          <div
            role="group"
            aria-label={t("viewer.engineLabel")}
            className="grid w-full grid-cols-2 gap-1 rounded-lg border border-border bg-muted/50 p-1 sm:inline-flex sm:w-auto"
          >
            <button
              type="button"
              aria-pressed={engine === "F8"}
              onClick={() => handleEngineChange("F8")}
              className={[
                "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold transition-all sm:min-h-8 sm:py-1.5",
                engine === "F8"
                  ? "bg-rocsta-green text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              <Flame className="size-3.5" aria-hidden="true" />
              Mazda F8 · 1.8 {t("viewer.petrol")}
            </button>
            <button
              type="button"
              aria-pressed={engine === "R2"}
              onClick={() => handleEngineChange("R2")}
              className={[
                "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold transition-all sm:min-h-8 sm:py-1.5",
                engine === "R2"
                  ? "bg-amber-600 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              <Fuel className="size-3.5" aria-hidden="true" />
              Mazda R2 · 2.2 {t("viewer.diesel")}
            </button>
          </div>

          {engine === "R2" && (
            <button
              type="button"
              aria-pressed={turboVisible}
              onClick={() => setTurboVisible((v) => !v)}
              className={[
                "inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:min-h-8 sm:flex-none sm:py-1.5",
                turboVisible
                  ? "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-border bg-background text-muted-foreground hover:text-foreground",
              ].join(" ")}
              title={t("viewer.turboHint")}
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              Turbo R2-T
            </button>
          )}
        </div>

        {/* Interactive Toggles + Paint Swatches */}
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <button
            type="button"
            aria-pressed={hoodOpen}
            onClick={() => {
              const next = !hoodOpen;
              setHoodOpen(next);
              if (next) {
                const p = CAMERA_PRESETS.find((c) => c.id === "engine");
                if (p) triggerCamera(p.position, p.target);
              }
            }}
            className={[
              "inline-flex min-h-10 flex-1 basis-[calc(50%-0.25rem)] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] font-bold transition-all sm:min-h-9 sm:flex-none sm:basis-auto sm:py-1.5 sm:text-xs",
              hoodOpen
                ? "border-rocsta-green bg-rocsta-green/10 text-rocsta-green"
                : "border-border bg-background hover:bg-muted",
            ].join(" ")}
          >
            <Cog className="size-4 sm:size-3.5" aria-hidden="true" />
            {hoodOpen ? t("viewer.closeHood") : t("viewer.openHood")}
          </button>

          <button
            type="button"
            aria-pressed={!hardtopVisible}
            onClick={() => setHardtopVisible((v) => !v)}
            className={[
              "inline-flex min-h-10 flex-1 basis-[calc(50%-0.25rem)] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] font-semibold transition-colors sm:min-h-9 sm:flex-none sm:basis-auto sm:py-1.5 sm:text-xs",
              !hardtopVisible
                ? "border-rocsta-accent bg-rocsta-accent/15 text-foreground"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            <Box className="size-4 sm:size-3.5" aria-hidden="true" />
            {hardtopVisible ? t("viewer.removeTop") : t("viewer.putTop")}
          </button>

          <button
            type="button"
            aria-pressed={xrayEnabled}
            onClick={() => setXrayEnabled((v) => !v)}
            className={[
              "inline-flex min-h-10 flex-1 basis-[calc(50%-0.25rem)] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] font-semibold transition-colors sm:min-h-9 sm:flex-none sm:basis-auto sm:py-1.5 sm:text-xs",
              xrayEnabled
                ? "border-sky-500/60 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            <Eye className="size-4 sm:size-3.5" aria-hidden="true" />
            {t("viewer.xray")}
          </button>

          <button
            type="button"
            aria-pressed={engineRunning}
            onClick={() => setEngineRunning((v) => !v)}
            className={[
              "inline-flex min-h-10 flex-1 basis-[calc(50%-0.25rem)] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] font-semibold transition-colors sm:min-h-9 sm:flex-none sm:basis-auto sm:py-1.5 sm:text-xs",
              engineRunning
                ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            {engineRunning ? (
              <Square className="size-3.5 sm:size-3" aria-hidden="true" />
            ) : (
              <Play className="size-4 sm:size-3.5" aria-hidden="true" />
            )}
            {engineRunning ? t("viewer.stopEngine") : t("viewer.startEngine")}
          </button>

          <div
            role="group"
            aria-label={t("viewer.paintLabel")}
            className="flex w-full items-center justify-between gap-2 border-t border-border pt-2.5 sm:w-auto sm:justify-start sm:gap-1.5 sm:border-t-0 sm:border-l sm:pl-2 sm:pt-0"
          >
            {PAINT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={paintHex === preset.hex}
                onClick={() => setPaintHex(preset.hex)}
                aria-label={preset.label[language] || preset.label.es}
                title={preset.label[language] || preset.label.es}
                className={[
                  "size-10 shrink-0 rounded-full border-2 transition-transform sm:size-7",
                  paintHex === preset.hex
                    ? "border-foreground ring-2 ring-rocsta-green ring-offset-2 ring-offset-card scale-105"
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
          <div className="relative h-[clamp(300px,56svh,440px)] sm:h-[540px] w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            {mounted ? (
              <Suspense
                fallback={
                  <div
                    role="status"
                    className="flex h-full items-center justify-center px-4 text-center text-sm text-muted-foreground"
                  >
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
                  onSelectPart={handleSelectPartFromCanvas}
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
              className="absolute top-3 right-3 z-10 inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border/80 bg-card/85 px-3 py-2 text-xs font-semibold text-foreground backdrop-blur-md hover:bg-card shadow-sm transition-colors sm:min-h-8 sm:px-2.5 sm:py-1.5 sm:text-[11px]"
            >
              <RotateCcw className="size-4 sm:size-3.5" aria-hidden="true" />
              {t("viewer.resetView")}
            </button>

            {/* Bottom camera presets */}
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2">
              <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl border border-border/80 bg-card/90 p-1.5 backdrop-blur-md shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <Camera
                  className="ml-1.5 hidden size-3.5 shrink-0 text-muted-foreground sm:block"
                  aria-hidden="true"
                />
                {CAMERA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePreset(preset)}
                    className="min-h-10 shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted sm:min-h-8 sm:px-2.5 sm:py-1 sm:text-[11px]"
                  >
                    {preset.label[language] || preset.label.es}
                  </button>
                ))}
              </div>
              <span className="hidden shrink-0 rounded-lg border border-border/70 bg-card/80 px-2.5 py-1 text-[10px] font-medium text-muted-foreground backdrop-blur-md md:inline-block">
                {t("viewer.controlsHint")}
              </span>
            </div>
          </div>
          <p className="rounded-xl border border-border bg-card px-3 py-2 text-center text-xs text-muted-foreground md:hidden">
            {t("viewer.controlsHintTouch")}
          </p>
        </div>

        {/* Right Side Panel: Selected Part Technical Card + Quick Parts Directory */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Selected Part Card */}
          <div
            ref={selectedCardRef}
            aria-live="polite"
            className="scroll-mt-20 rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            {selectedSpec && selectedPart ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-widest text-rocsta-green sm:text-[10px]">
                      {zoneLabel(selectedSpec.zone)}
                    </div>
                    <h2 className="mt-0.5 text-base font-bold text-foreground">
                      {localize(selectedPart.name, language)}
                    </h2>
                  </div>
                  <Badge
                    variant="secondary"
                    className="shrink-0 font-mono text-[11px] sm:text-[10px]"
                  >
                    {selectedPart.motor === "ambos"
                      ? t("parts.filter.engineBoth")
                      : selectedPart.motor}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {getStatusBadge(selectedPart.status)}
                  <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground sm:text-[11px]">
                    OEM: {localize(selectedPart.oem, language)}
                  </span>
                </div>

                <p className="text-[13px] leading-relaxed text-muted-foreground sm:text-xs">
                  {localize(selectedPart.description, language)}
                </p>

                {selectedPart.equiv.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:text-[10px]">
                      {t("viewer.equivalences")}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {selectedPart.equiv.slice(0, 4).map((eq) => (
                        <span
                          key={eq}
                          className="rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs text-foreground sm:text-[11px]"
                        >
                          {eq}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedPart.refs && selectedPart.refs.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:text-[10px]">
                      {t("viewer.aftermarketRefs")}
                    </div>
                    <p className="font-mono text-xs text-foreground sm:text-[11px]">
                      {selectedPart.refs.join(" · ")}
                    </p>
                  </div>
                )}

                {selectedPart.notes && (
                  <div className="rounded-lg border border-border/70 bg-muted/30 p-2.5 text-xs leading-relaxed text-muted-foreground sm:text-[11px]">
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
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-rocsta-green px-3 py-2.5 text-[13px] font-bold text-primary-foreground hover:opacity-90 transition-opacity sm:min-h-9 sm:py-2 sm:text-xs"
                  >
                    {t("viewer.openInCatalog")}
                    <ExternalLink className="size-4 sm:size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-4 text-center space-y-2">
                <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-rocsta-green/10 text-rocsta-green">
                  <Layers className="size-5" aria-hidden="true" />
                </div>
                <h2 className="text-sm font-bold text-foreground">
                  {t("viewer.selectPromptTitle")}
                </h2>
                <p className="text-[13px] text-muted-foreground leading-relaxed sm:text-xs">
                  {t("viewer.selectPromptDesc")}
                </p>
              </div>
            )}
          </div>

          {/* Interactive Parts Directory */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:text-xs">
                {t("viewer.clickableParts")} ({visibleSpecs.length})
              </h3>
            </div>

            <div
              role="group"
              aria-label={t("viewer.zoneFilter")}
              className="flex flex-wrap gap-1.5 sm:gap-1"
            >
              <button
                type="button"
                aria-pressed={activeZone === "all"}
                onClick={() => setActiveZone("all")}
                className={[
                  "min-h-10 rounded-md px-3 py-2 text-xs font-semibold transition-colors sm:min-h-7 sm:px-2 sm:py-1 sm:text-[11px]",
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
                  aria-pressed={activeZone === z}
                  onClick={() => setActiveZone(z)}
                  className={[
                    "min-h-10 rounded-md px-3 py-2 text-xs font-semibold transition-colors sm:min-h-7 sm:px-2 sm:py-1 sm:text-[11px]",
                    activeZone === z
                      ? "bg-rocsta-green text-primary-foreground"
                      : "bg-muted/60 text-muted-foreground hover:text-foreground",
                  ].join(" ")}
                >
                  {zoneLabel(z)}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 lg:max-h-[290px] lg:space-y-1 lg:overflow-y-auto lg:pr-1">
              {filteredDirectory.map((spec, index) => {
                const active = selectedKey === spec.key;
                const partId = resolvePartId(spec, engine);
                const part = partId ? partsById.get(partId) : undefined;
                const collapsedOnMobile = index >= 6 && !showAllParts;
                return (
                  <button
                    key={spec.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectSpecFromList(spec)}
                    className={[
                      collapsedOnMobile ? "hidden lg:flex" : "flex",
                      "min-h-11 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-[13px] transition-all sm:min-h-0 sm:px-2.5 sm:py-2 sm:text-xs",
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
                        <div className="truncate font-mono text-[11px] text-muted-foreground sm:text-[10px]">
                          {localize(part.oem, language)}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {spec.motor !== "ambos" && (
                        <span
                          className={[
                            "rounded px-1.5 py-0.5 text-[10px] font-bold uppercase sm:text-[9px]",
                            spec.motor === "F8"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                          ].join(" ")}
                        >
                          {spec.motor}
                        </span>
                      )}
                      <ChevronRight className="size-4 opacity-60 sm:size-3.5" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>

            {filteredDirectory.length > 6 && (
              <button
                type="button"
                aria-expanded={showAllParts}
                onClick={() => setShowAllParts((v) => !v)}
                className="min-h-11 w-full rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted lg:hidden"
              >
                {showAllParts
                  ? t("viewer.showFewerParts")
                  : `${t("viewer.showAllParts")} (${filteredDirectory.length})`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

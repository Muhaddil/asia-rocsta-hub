import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useMemo, useEffect, useCallback } from "react";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { PageShell, Crumbs } from "@/components/page-shell";
import { useLanguage } from "@/components/language-provider";
import { useMetaTags } from "@/hooks/use-meta-tags";
import { useDebounce, normalizeString, compactString } from "@/lib/utils";
import { parts as staticParts } from "@/data/parts";
import { api } from "@/lib/api";
import type { Part, PartCategory, Motor, VerificationStatus } from "@/data/types";
import { localize } from "@/data/types";
import { getMetaTranslation } from "@/lib/meta-translations";
import { resolveLocale, getAlternateHrefs } from "@/lib/i18n-routing";
import ogImage from "@/assets/rocsta-hero.jpg";
import { absoluteUrl } from "@/lib/site";
import {
  Search,
  FilterX,
  CheckCircle2,
  HelpCircle,
  Wrench,
  Info,
  Sparkles,
  Loader2,
  FileText,
  ExternalLink,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { localePath } from "@/lib/locale-helpers";

const SITE_URL = "https://muhaddil.github.io/asia-rocsta-hub";
const PARTS_TEXT_URL = `${import.meta.env.BASE_URL}manual/am102-parts-text.json`;

type OcrMatch = { page: number; snippet: string };

const partsSearchSchema = z.object({
  category: z
    .enum(["engine", "transmission", "suspension", "electrical", "brakes", "tires", "body"])
    .optional(),
  search: z.string().optional(),
  motor: z.enum(["F8", "R2", "ambos"]).optional(),
  status: z.enum(["verified", "mod", "unverified"]).optional(),
});

type PartsSearch = z.infer<typeof partsSearchSchema>;

export const Route = createFileRoute("/{-$locale}/parts")({
  validateSearch: (search) => partsSearchSchema.parse(search),
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    return {
      meta: [
        { title: getMetaTranslation("meta.parts.title", locale) },
        {
          name: "description",
          content: getMetaTranslation("meta.parts.description", locale),
        },
        { name: "keywords", content: getMetaTranslation("meta.parts.keywords", locale) },
        { property: "og:title", content: getMetaTranslation("meta.parts.ogTitle", locale) },
        {
          property: "og:description",
          content: getMetaTranslation("meta.parts.ogDescription", locale),
        },
        { property: "og:url", content: `${SITE_URL}/${locale}/parts/` },
        { property: "og:image", content: absoluteUrl(ogImage) },
        { name: "twitter:image", content: absoluteUrl(ogImage) },
      ],
      links: [
        { rel: "canonical", href: `${SITE_URL}/${locale}/parts/` },
        ...getAlternateHrefs("/parts", SITE_URL).map((a) => ({
          rel: "alternate" as const,
          hrefLang: a.hreflang,
          href: a.href,
        })),
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: locale === "en" ? "Home" : "Inicio",
                item: "https://muhaddil.github.io/asia-rocsta-hub/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: locale === "en" ? "Parts Catalog" : "Catálogo de Piezas",
                item: "https://muhaddil.github.io/asia-rocsta-hub/parts",
              },
            ],
          }),
        },
      ],
    };
  },
  component: PartsPage,
});

function PartsPage() {
  const { t, language } = useLanguage();
  const lp = (path: string) => localePath(path, language);
  const { locale } = Route.useParams();
  const lang = resolveLocale(locale);
  const CATEGORY_LABELS: Record<PartCategory, string> = {
    engine: t("cat.engine"),
    transmission: t("cat.transmission"),
    suspension: t("cat.suspension"),
    electrical: t("cat.electrical"),
    brakes: t("cat.brakes"),
    tires: t("cat.tires"),
    body: t("cat.body"),
  };
  const searchParams = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  useMetaTags({
    title: getMetaTranslation("meta.parts.title", lang),
    description: getMetaTranslation("meta.parts.description", lang),
    ogTitle: getMetaTranslation("meta.parts.ogTitle", lang),
    ogDescription: getMetaTranslation("meta.parts.ogDescription", lang),
    ogImage: ogImage,
  });

  const { data: parts, isLoading: loading } = useQuery({
    queryKey: ["parts"],
    queryFn: async () => {
      const apiParts = await api.getParts();
      return apiParts.map((ap) => ({
        id: ap.id,
        name: ap.name,
        category: ap.category as PartCategory,
        description: ap.description,
        oem:
          typeof ap.oem === "string" && ap.oem.startsWith("{")
            ? (() => {
                try {
                  return JSON.parse(ap.oem);
                } catch {
                  return ap.oem;
                }
              })()
            : ap.oem,
        equiv: ap.equiv,
        status: ap.status as VerificationStatus,
        motor: ap.motor as Motor,
        notes: ap.notes,
        refs: ap.refs || [],
      })) as Part[];
    },
    initialData: staticParts,
    initialDataUpdatedAt: 0,
    refetchInterval: 60000,
    refetchOnWindowFocus: true,
  });

  const [selectedPart, setSelectedPart] = useState<Part | null>(null);

  const updateSearch = useCallback(
    (newParams: Partial<PartsSearch>) => {
      void navigate({
        search: (prev) => {
          const next = { ...prev, ...newParams };
          Object.keys(next).forEach((key) => {
            const k = key as keyof PartsSearch;
            if (next[k] === undefined || next[k] === "") {
              delete next[k];
            }
          });
          return next;
        },
      });
    },
    [navigate],
  );

  const currentCategory = searchParams.category;
  const currentSearch = searchParams.search || "";
  const currentMotor = searchParams.motor;
  const currentStatus = searchParams.status;

  const [searchInput, setSearchInput] = useState(currentSearch);
  const [prevSearchParam, setPrevSearchParam] = useState(searchParams.search);
  if (searchParams.search !== prevSearchParam) {
    setPrevSearchParam(searchParams.search);
    setSearchInput(currentSearch);
  }
  const debouncedSearch = useDebounce(searchInput, 300);
  useEffect(() => {
    updateSearch({ search: debouncedSearch || undefined });
  }, [debouncedSearch, updateSearch]);

  const hasActiveFilters = Boolean(
    currentCategory || currentSearch || currentMotor || currentStatus,
  );

  const clearFilters = () => {
    void navigate({
      search: () => ({}),
    });
  };

  const filteredParts = useMemo(() => {
    return parts.filter((part) => {
      if (currentCategory && part.category !== currentCategory) return false;

      if (currentMotor) {
        if (currentMotor === "F8" && part.motor === "R2") return false;
        if (currentMotor === "R2" && part.motor === "F8") return false;
      }

      if (currentStatus && part.status !== currentStatus) return false;

      if (currentSearch) {
        const query = normalizeString(currentSearch);
        const queryCompact = compactString(currentSearch);
        const name = normalizeString(localize(part.name, language));
        const oem = normalizeString(localize(part.oem, language));
        const oemCompact = compactString(localize(part.oem, language));
        const desc = normalizeString(localize(part.description, language));
        const equivs = part.equiv.map((e) => normalizeString(e));
        const refs = (part.refs || []).map((r) => normalizeString(r));

        const matchesName = name.includes(query);
        const matchesOem = oem.includes(query) || oemCompact.includes(queryCompact);
        const matchesDesc = desc.includes(query);
        const matchesEquiv = equivs.some((e) => e.includes(query));
        const matchesRefs = refs.some((r) => r.includes(query));

        if (!matchesName && !matchesOem && !matchesDesc && !matchesEquiv && !matchesRefs) {
          return false;
        }
      }

      return true;
    });
  }, [currentCategory, currentSearch, currentMotor, currentStatus, language, parts]);

  // OCR fallback: search parts catalog PDF when no DB results found
  const [ocrMatches, setOcrMatches] = useState<OcrMatch[]>([]);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrSearched, setOcrSearched] = useState<string | null>(null);

  const searchOcrCorpus = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setOcrMatches([]);
      return;
    }
    setOcrLoading(true);
    try {
      const res = await fetch(PARTS_TEXT_URL);
      if (!res.ok) throw new Error("Failed to load parts OCR corpus");
      const corpus: { page: number; text: string }[] = await res.json();
      const q = normalizeString(query);
      const qCompact = q.replace(/[\s\-_.,;:!?/\\()]/g, "");
      const found: OcrMatch[] = [];
      for (const doc of corpus) {
        const normalized = normalizeString(doc.text);
        let idx = normalized.indexOf(q);
        if (idx === -1) {
          const compact = normalized.replace(/[\s\-_.,;:!?/\\()]/g, "");
          const ci = compact.indexOf(qCompact);
          if (ci !== -1) {
            let charCount = 0;
            idx = 0;
            while (idx < normalized.length && charCount < ci) {
              if (/\S/.test(normalized[idx])) charCount++;
              idx++;
            }
          }
        }
        if (idx === -1) continue;
        const start = Math.max(0, idx - 60);
        const end = Math.min(doc.text.length, idx + q.length + 110);
        const pre = start > 0 ? "…" : "";
        const post = end < doc.text.length ? "…" : "";
        const snippet = pre + doc.text.slice(start, end).replace(/\s+/g, " ") + post;
        found.push({ page: doc.page, snippet });
        if (found.length >= 10) break;
      }
      setOcrMatches(found);
    } catch {
      setOcrMatches([]);
    } finally {
      setOcrLoading(false);
      setOcrSearched(query);
    }
  }, []);

  useEffect(() => {
    if (currentSearch && filteredParts.length === 0) {
      const timer = setTimeout(() => searchOcrCorpus(currentSearch), 400);
      return () => clearTimeout(timer);
    }
  }, [currentSearch, filteredParts.length, searchOcrCorpus]);

  const ocrActive = Boolean(currentSearch && filteredParts.length === 0);
  const visibleOcrMatches = ocrActive ? ocrMatches : [];
  const visibleOcrSearched = ocrActive ? ocrSearched : null;

  return (
    <PageShell>
      <div className="space-y-6">
        <Crumbs items={[{ label: t("ui.archive") }, { label: t("nav.parts"), active: true }]} />

        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground">
            {currentCategory ? CATEGORY_LABELS[currentCategory] : t("parts.title")}
          </h1>
          <p className="mt-2 text-base text-muted-foreground max-w-3xl">{t("parts.desc")}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                type="text"
                aria-label={t("parts.searchPartsPlaceholder")}
                placeholder={t("parts.searchPartsPlaceholder")}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9 bg-muted/40 focus-visible:ring-rocsta-green"
              />
            </div>

            <div>
              <select
                aria-label={t("parts.filter.allCategories")}
                value={currentCategory || ""}
                onChange={(e) =>
                  updateSearch({
                    category: (e.target.value || undefined) as PartCategory | undefined,
                  })
                }
                className="w-full h-9 rounded-md border border-input bg-card px-3 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rocsta-green"
              >
                <option value="">{t("parts.filter.allCategories")}</option>
                <option value="engine">{t("cat.engine")}</option>
                <option value="transmission">{t("cat.transmission")}</option>
                <option value="suspension">{t("cat.suspension")}</option>
                <option value="electrical">{t("cat.electrical")}</option>
                <option value="brakes">{t("cat.brakes")}</option>
                <option value="tires">{t("cat.tires")}</option>
                <option value="body">{t("cat.body")}</option>
              </select>
            </div>

            <div>
              <select
                aria-label={t("parts.filter.allEnginesLabel")}
                value={currentMotor || ""}
                onChange={(e) =>
                  updateSearch({ motor: (e.target.value || undefined) as Motor | undefined })
                }
                className="w-full h-9 rounded-md border border-input bg-card px-3 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rocsta-green"
              >
                <option value="">{t("parts.filter.allEnginesLabel")}</option>
                <option value="F8">{t("parts.filter.engineF8")}</option>
                <option value="R2">{t("parts.filter.engineR2")}</option>
                <option value="ambos">{t("parts.filter.engineBothOption")}</option>
              </select>
            </div>

            <div>
              <select
                aria-label={t("parts.filter.allStatusLabel")}
                value={currentStatus || ""}
                onChange={(e) =>
                  updateSearch({
                    status: (e.target.value || undefined) as VerificationStatus | undefined,
                  })
                }
                className="w-full h-9 rounded-md border border-input bg-card px-3 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rocsta-green"
              >
                <option value="">{t("parts.filter.allStatusLabel")}</option>
                <option value="verified">{t("parts.filter.verified100")}</option>
                <option value="mod">{t("parts.filter.requiresMod")}</option>
                <option value="unverified">{t("parts.filter.unverified")}</option>
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-muted-foreground font-semibold">{t("ui.filters")}</span>
                {currentCategory && (
                  <Badge
                    variant="secondary"
                    className="bg-rocsta-green/10 text-rocsta-green hover:bg-rocsta-green/15 font-semibold"
                  >
                    {t("ui.category")}: {CATEGORY_LABELS[currentCategory]}
                  </Badge>
                )}
                {currentSearch && (
                  <Badge variant="secondary" className="font-mono">
                    {t("ui.search")}: "{currentSearch}"
                  </Badge>
                )}
                {currentMotor && (
                  <Badge variant="secondary">
                    {t("ui.motor")}:{" "}
                    {currentMotor === "F8"
                      ? t("parts.filter.engineF8")
                      : currentMotor === "R2"
                        ? t("parts.filter.engineR2")
                        : t("parts.filter.engineBothOption")}
                  </Badge>
                )}
                {currentStatus && (
                  <Badge variant="secondary">
                    {t("ui.status")}:{" "}
                    {currentStatus === "verified"
                      ? t("parts.badge.verified")
                      : currentStatus === "mod"
                        ? t("parts.badge.mod")
                        : t("parts.badge.unverified")}
                  </Badge>
                )}
              </div>
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-bold text-rocsta-accent hover:underline"
              >
                <FilterX className="size-3" /> {t("ui.clearFilters")}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            {loading && <Loader2 className="size-3.5 animate-spin" />}
            {t("ui.showing")} <strong className="text-foreground">{filteredParts.length}</strong>{" "}
            {t("ui.of")} <strong className="text-foreground">{parts.length}</strong>{" "}
            {t("ui.partsDocumented")}.
          </span>
          {currentCategory && (
            <Link to={lp("/parts")} className="font-bold text-rocsta-green hover:underline">
              {t("parts.viewAllCats")}
            </Link>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/55 border-b border-border">
                <TableRow>
                  <TableHead className="px-6 font-bold py-3 text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("parts.table.name")}
                  </TableHead>
                  <TableHead className="px-4 font-bold py-3 text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("parts.table.oem")}
                  </TableHead>
                  <TableHead className="px-4 font-bold py-3 text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("parts.table.crossover")}
                  </TableHead>
                  <TableHead className="px-4 font-bold py-3 text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("parts.table.engine")}
                  </TableHead>
                  <TableHead className="px-6 font-bold py-3 text-[11px] uppercase tracking-wider text-muted-foreground text-right">
                    {t("parts.table.status")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredParts.length > 0 ? (
                  filteredParts.map((part) => (
                    <TableRow
                      key={part.id}
                      onClick={() => setSelectedPart(part)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedPart(part);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      className="cursor-pointer hover:bg-muted/30 transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-rocsta-green/30"
                    >
                      <TableCell className="px-6 py-4">
                        <div className="font-bold text-sm text-foreground">
                          {localize(part.name, language)}
                        </div>
                        <div className="text-xs text-muted-foreground font-normal max-w-sm truncate mt-0.5">
                          {localize(part.description, language)}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-4">
                        <span className="font-mono text-xs px-2 py-1 bg-muted rounded border border-border/40 text-foreground font-semibold">
                          {localize(part.oem, language)}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-4 text-xs text-muted-foreground font-medium max-w-xs truncate">
                        {part.equiv.length > 0 ? part.equiv.join(", ") : "—"}
                      </TableCell>
                      <TableCell className="px-4 py-4">
                        <Badge
                          variant="outline"
                          className={[
                            "text-[10px] font-bold uppercase py-0.5",
                            part.motor === "F8" &&
                              "border-sky-500/20 bg-sky-500/5 text-sky-600 dark:text-sky-400",
                            part.motor === "R2" &&
                              "border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-400",
                            part.motor === "ambos" &&
                              "border-purple-500/20 bg-purple-500/5 text-purple-600 dark:text-purple-400",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          {part.motor === "ambos" ? t("parts.badge.common") : part.motor}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right">
                        <StatusBadge status={part.status} />
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center">
                      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-rocsta-accent/10 text-rocsta-accent mb-3">
                        <FilterX className="size-6" />
                      </div>
                      <h3 className="text-base font-bold text-foreground">{t("ui.noResults")}</h3>
                      <p className="mt-1 text-sm text-muted-foreground max-w-xs mx-auto">
                        {t("parts.noResultsDesc")}
                      </p>
                      <button
                        onClick={clearFilters}
                        className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-rocsta-green px-4 text-xs font-bold text-primary-foreground hover:opacity-90 transition-all"
                      >
                        {t("ui.resetFilters")}
                      </button>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {ocrActive && (ocrLoading || visibleOcrMatches.length > 0 || visibleOcrSearched) && (
          <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-muted/40 border-b border-border flex items-center gap-2">
              <FileText className="size-4 text-rocsta-accent" />
              <span className="text-xs font-extrabold text-foreground">
                {t("parts.ocrFallback.title")}
              </span>
              {ocrLoading && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
            </div>
            <div className="p-4">
              {ocrLoading ? (
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  <Loader2 className="size-3.5 animate-spin" /> {t("parts.ocrFallback.searching")}
                </p>
              ) : visibleOcrMatches.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-3">
                    {t("parts.ocrFallback.found", { count: visibleOcrMatches.length })}
                  </p>
                  <ul className="space-y-2">
                    {visibleOcrMatches.map((m) => (
                      <li key={m.page}>
                        <Link
                          to={lp("/manuals/am102")}
                          search={{
                            tab: "reader",
                            page: m.page,
                            pdf: "manual/am102-parts.pdf",
                            q: currentSearch,
                          }}
                          className="block rounded-lg border border-border bg-muted/30 p-3 text-left transition-all hover:border-rocsta-green/40 hover:shadow-sm group"
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-[11px] font-extrabold text-rocsta-green">
                              {t("manual.page")} {m.page + 1}
                            </span>
                            <ExternalLink className="size-3 text-muted-foreground group-hover:text-rocsta-green transition-colors" />
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                            {m.snippet}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : visibleOcrSearched ? (
                <p className="text-xs text-muted-foreground">{t("parts.ocrFallback.noResults")}</p>
              ) : null}
            </div>
          </div>
        )}
      </div>

      <Dialog open={selectedPart !== null} onOpenChange={(open) => !open && setSelectedPart(null)}>
        {selectedPart && (
          <DialogContent className="max-w-xl sm:rounded-2xl border-border bg-card">
            <DialogHeader className="pb-4 border-b border-border">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider font-mono">
                  ID: {selectedPart.id}
                </span>
                <span className="text-muted-foreground/60">⬢</span>
                <Badge variant="outline" className="text-[10px] font-bold uppercase bg-muted/40">
                  {CATEGORY_LABELS[selectedPart.category]}
                </Badge>
              </div>
              <DialogTitle className="text-2xl font-extrabold tracking-tight text-foreground">
                {localize(selectedPart.name, language)}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground text-pretty mt-1 leading-relaxed">
                {localize(selectedPart.description, language)}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 bg-muted/35 p-3 rounded-lg border border-border/40">
                <div>
                  <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    {t("parts.dialog.oem")}
                  </h4>
                  <div className="font-mono text-xs font-bold text-foreground">
                    {localize(selectedPart.oem, language)}
                  </div>
                </div>
                <div>
                  <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    {t("parts.engineCompat")}
                  </h4>
                  <Badge
                    variant="outline"
                    className={[
                      "text-[9px] font-bold uppercase py-0.5",
                      selectedPart.motor === "F8" &&
                        "border-sky-500/20 bg-sky-500/5 text-sky-600 dark:text-sky-400",
                      selectedPart.motor === "R2" &&
                        "border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-400",
                      selectedPart.motor === "ambos" &&
                        "border-purple-500/20 bg-purple-500/5 text-purple-600 dark:text-purple-400",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {selectedPart.motor === "F8"
                      ? "Mazda F8 1.8 Gasolina"
                      : selectedPart.motor === "R2"
                        ? "Mazda R2 2.2 Diésel"
                        : t("parts.badge.engineBoth")}
                  </Badge>
                </div>
                <div className="col-span-2 border-t border-border/40 pt-2">
                  <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    {t("parts.verificationStatus")}
                  </h4>
                  <div className="inline-flex items-center gap-2 mt-0.5">
                    <StatusBadge status={selectedPart.status} />
                    <span className="text-xs text-muted-foreground">
                      {selectedPart.status === "verified" && t("parts.statusVerifiedDesc")}
                      {selectedPart.status === "mod" && t("parts.statusModDesc")}
                      {selectedPart.status === "unverified" && t("parts.statusUnverifiedDesc")}
                    </span>
                  </div>
                </div>
              </div>

              {selectedPart.refs && selectedPart.refs.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                    {t("parts.crossRefs")}
                  </h4>
                  <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                    {selectedPart.refs.map((r, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 bg-muted rounded border border-border/40 text-foreground font-semibold"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                  {t("parts.equivVehicles")}
                </h4>
                {selectedPart.equiv.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedPart.equiv.map((e, i) => (
                      <Badge
                        key={i}
                        variant="secondary"
                        className="text-xs py-0.5 px-2 bg-muted border border-border/20 text-muted-foreground font-semibold"
                      >
                        {e}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">{t("parts.noDonors")}</p>
                )}
              </div>

              <div>
                <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Info className="size-3 text-rocsta-accent" /> {t("parts.installNotes")}
                </h4>
                <div className="rounded-lg border border-rocsta-accent/15 bg-rocsta-accent/[0.02] p-3 text-xs leading-relaxed text-muted-foreground">
                  {selectedPart.notes ? localize(selectedPart.notes, language) : t("parts.noNotes")}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-border flex items-center justify-between text-xs">
              <span className="text-muted-foreground flex items-center gap-1">
                <Sparkles className="size-3 text-rocsta-accent" /> {t("parts.classicParts")}
              </span>
              <button
                onClick={() => setSelectedPart(null)}
                className="inline-flex h-9 items-center justify-center rounded-md bg-muted px-4 font-bold text-foreground hover:bg-muted/70 transition-colors"
              >
                {t("parts.dialog.close")}
              </button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </PageShell>
  );
}

function StatusBadge({ status }: { status: VerificationStatus }) {
  const { t } = useLanguage();
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 dark:bg-green-500/10 px-2.5 py-0.5 text-xs font-bold text-green-700 dark:text-green-400 border border-green-600/10">
        <CheckCircle2 className="size-3" /> {t("parts.badge.verified")}
      </span>
    );
  }
  if (status === "mod") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-400 border border-amber-500/20">
        <Wrench className="size-3" /> {t("parts.badge.mod")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground border border-border/80">
      <HelpCircle className="size-3" /> {t("parts.badge.unverified")}
    </span>
  );
}

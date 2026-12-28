import { Link, useNavigate } from "@tanstack/react-router";
import {
  Search,
  Moon,
  Sun,
  Menu,
  Wrench,
  GitCompare,
  BookOpen,
  AlertTriangle,
  FileText,
  Sparkles,
  Home,
  Users,
  MessageSquare,
  MoreHorizontal,
  Camera,
  Box,
  X,
} from "lucide-react";
import { useTheme } from "./theme-provider";
import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { globalSearch } from "@/data/search";
import type { SearchResult } from "@/data/types";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useLanguage, type Language } from "@/components/language-provider";
import { localePath, stripBase } from "@/lib/locale-helpers";

const SUGGESTED_SEARCHES: {
  term: Partial<Record<Language, string>>;
  typeKey: string;
}[] = [
  { term: { es: "Bomba inyectora", en: "Injection pump" }, typeKey: "header.badgeSwap" },
  { term: { es: "Correa de distribución", en: "Timing belt" }, typeKey: "header.badgeGuide" },
  { term: { es: "Pastillas de freno", en: "Brake pads" }, typeKey: "header.badgePart" },
  { term: { es: "Caja de dirección", en: "Steering box" }, typeKey: "header.badgeIssue" },
];

const MOBILE_CATEGORIES = (t: (key: string) => string) => [
  { label: t("cat.engine"), to: "/parts" as const, tag: "engine" as const },
  { label: t("cat.transmission"), to: "/parts" as const, tag: "transmission" as const },
  { label: t("cat.suspension"), to: "/parts" as const, tag: "suspension" as const },
  { label: t("cat.electrical"), to: "/parts" as const, tag: "electrical" as const },
  { label: t("cat.brakes"), to: "/parts" as const, tag: "brakes" as const },
  { label: t("cat.tires"), to: "/parts" as const, tag: "tires" as const },
];

const PRIMARY_NAV = (t: (key: string) => string) => [
  { label: t("nav.parts"), to: "/parts" },
  { label: t("nav.compatibility"), to: "/compatibility" },
  { label: t("nav.guides"), to: "/guides" },
  { label: t("nav.problems"), to: "/problems" },
];

const SECONDARY_NAV = (t: (key: string) => string) => [
  { label: t("nav.viewer"), to: "/viewer" },
  { label: t("nav.manuals"), to: "/manuals" },
  { label: t("nav.community"), to: "/community" },
  { label: t("nav.forum"), to: "/forum" },
  { label: t("nav.about"), to: "/about" },
  { label: t("nav.gallery"), to: "/gallery" },
];

const emptySubscribe = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;
const getCurrentYear = () => new Date().getFullYear();
const getServerYear = () => 2026;

export function SiteHeader() {
  const { resolved, setTheme } = useTheme();
  const navigate = useNavigate();
  const { t, language, setLanguage } = useLanguage();
  const lp = (path: string) => localePath(path, language);

  const mounted = useSyncExternalStore(emptySubscribe, getClientMounted, getServerMounted);
  const currentYear = useSyncExternalStore(emptySubscribe, getCurrentYear, getServerYear);

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    if (moreOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [moreOpen]);

  const results = useMemo(() => {
    return globalSearch(query, language);
  }, [query, language]);

  const handleResultClick = (item: SearchResult) => {
    setSearchOpen(false);
    setQuery("");
    void navigate({
      to: item.to,
      search: item.params,
    });
  };

  const getResultIcon = (type: SearchResult["type"]) => {
    switch (type) {
      case "part":
        return <Wrench className="size-4 text-green-500 shrink-0" />;
      case "compatibility":
        return <GitCompare className="size-4 text-blue-500 shrink-0" />;
      case "guide":
        return <BookOpen className="size-4 text-amber-500 shrink-0" />;
      case "problem":
        return <AlertTriangle className="size-4 text-red-500 shrink-0" />;
      case "manual":
        return <FileText className="size-4 text-purple-500 shrink-0" />;
    }
  };

  const getResultBadgeLabel = (type: SearchResult["type"]) => {
    switch (type) {
      case "part":
        return t("header.badgePart");
      case "compatibility":
        return t("header.badgeSwap");
      case "guide":
        return t("header.badgeGuide");
      case "problem":
        return t("header.badgeIssue");
      case "manual":
        return t("header.badgeManual");
    }
  };

  return (
    <>
      <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-6 xl:gap-8">
            <Link
              to={lp("/")}
              aria-label="Asia Rocsta Archive"
              className="flex min-h-11 shrink-0 items-center gap-2 rounded-md"
            >
              <div
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-rocsta-green"
              >
                <span className="text-xs font-bold text-primary-foreground">AR</span>
              </div>
              <span className="text-base font-bold uppercase tracking-tight max-[359px]:hidden sm:text-lg">
                Rocsta<span className="hidden text-rocsta-accent sm:inline">Archive</span>
              </span>
            </Link>
            <div className="hidden md:flex items-center gap-3 xl:gap-4 text-sm font-medium text-muted-foreground min-w-0">
              {PRIMARY_NAV(t).map((link) => (
                <Link
                  key={link.to}
                  to={lp(link.to)}
                  activeProps={{ "aria-current": "page", className: "text-rocsta-green" }}
                  className="hover:text-foreground transition-colors whitespace-nowrap"
                >
                  {link.label}
                </Link>
              ))}
              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  aria-expanded={moreOpen}
                  aria-haspopup="true"
                  onClick={() => setMoreOpen((o) => !o)}
                  className="flex items-center gap-1 hover:text-foreground transition-colors whitespace-nowrap"
                >
                  <MoreHorizontal className="size-4" aria-hidden="true" />
                  {t("nav.more")}
                </button>
                {moreOpen && (
                  <div className="absolute top-full left-0 mt-1 z-50 min-w-[160px] rounded-md border border-border bg-card shadow-md py-1">
                    {SECONDARY_NAV(t).map((link) => (
                      <Link
                        key={link.to}
                        to={lp(link.to)}
                        onClick={() => setMoreOpen(false)}
                        className="flex min-h-10 items-center px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 xl:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="relative hidden lg:flex h-9 w-64 xl:w-72 items-center justify-between rounded-md border border-border bg-muted/50 px-3 text-xs text-muted-foreground hover:bg-muted/80 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Search className="size-4" aria-hidden="true" /> {t("search.placeholder")}
              </span>
              <kbd className="inline-flex items-center rounded border border-border bg-background px-1.5 py-0.5 text-[9px] font-mono font-bold tracking-widest text-muted-foreground">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t("header.ariaSearch")}
              className="inline-flex size-11 items-center justify-center rounded-md border border-border transition-colors hover:bg-muted sm:size-9 lg:hidden"
            >
              <Search className="size-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setTheme(resolved === "dark" ? "light" : "dark")}
              aria-label={t("header.ariaTheme")}
              className="inline-flex size-11 items-center justify-center rounded-md border border-border transition-colors hover:bg-muted sm:size-9"
            >
              {!mounted ? (
                <div className="size-4" />
              ) : resolved === "dark" ? (
                <Sun className="size-4" aria-hidden="true" />
              ) : (
                <Moon className="size-4" aria-hidden="true" />
              )}
            </button>

            <select
              value={language}
              onChange={(e) => {
                const newLang = e.target.value as Language;
                setLanguage(newLang);
                const withoutBase = stripBase(window.location.pathname);
                const pathWithoutLocale = withoutBase.replace(/^\/(es|en)/, "") || "/";
                void navigate({
                  to: `/${newLang}${pathWithoutLocale}`,
                  search: true,
                  replace: true,
                });
              }}
              aria-label={t("ui.language")}
              className="h-11 cursor-pointer rounded-md border border-border bg-background px-2 text-base font-bold uppercase transition-colors hover:bg-muted sm:h-9 sm:text-xs"
            >
              <option value="es">ES</option>
              <option value="en">EN</option>
            </select>

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="inline-flex size-11 items-center justify-center rounded-md border border-border transition-colors hover:bg-muted sm:size-9 md:hidden"
                  aria-label={t("header.ariaMenu")}
                >
                  <Menu className="size-4" aria-hidden="true" />
                </button>
              </SheetTrigger>
              <SheetContent
                side="right"
                closeLabel={t("ui.close")}
                className="flex w-[min(300px,85vw)] flex-col justify-between overflow-y-auto border-border bg-card p-6"
              >
                <SheetDescription className="sr-only">
                  {t("header.menuDescription")}
                </SheetDescription>
                <div className="space-y-6">
                  <SheetHeader className="text-left pb-4 border-b border-border/60">
                    <SheetTitle className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded bg-rocsta-green flex items-center justify-center text-primary-foreground font-bold text-xs">
                        AR
                      </div>
                      <span className="text-base font-bold uppercase tracking-tight">
                        Rocsta<span className="text-rocsta-accent">Archive</span>
                      </span>
                    </SheetTitle>
                  </SheetHeader>

                  <div className="space-y-4">
                    <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                      {t("header.sections")}
                    </h3>
                    <div className="grid grid-cols-1 gap-2 text-sm font-semibold text-foreground pl-1">
                      <Link
                        to={lp("/")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <Home className="size-4 text-rocsta-accent" /> {t("header.mobileHome")}
                      </Link>
                      <Link
                        to={lp("/parts")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <Wrench className="size-4 text-rocsta-accent" /> {t("header.mobileParts")}
                      </Link>
                      <Link
                        to={lp("/compatibility")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <GitCompare className="size-4 text-rocsta-accent" />{" "}
                        {t("header.mobileCompat")}
                      </Link>
                      <Link
                        to={lp("/guides")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <BookOpen className="size-4 text-rocsta-accent" />{" "}
                        {t("header.mobileGuides")}
                      </Link>
                      <Link
                        to={lp("/problems")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <AlertTriangle className="size-4 text-rocsta-accent" />{" "}
                        {t("header.mobileProblems")}
                      </Link>
                      <Link
                        to={lp("/manuals")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <FileText className="size-4 text-rocsta-accent" />{" "}
                        {t("header.mobileManuals")}
                      </Link>
                      <Link
                        to={lp("/community")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <Users className="size-4 text-rocsta-accent" />{" "}
                        {t("header.mobileCommunity")}
                      </Link>
                      <Link
                        to={lp("/forum")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <MessageSquare className="size-4 text-rocsta-accent" />{" "}
                        {t("header.mobileForum")}
                      </Link>
                      <Link
                        to={lp("/about")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <FileText className="size-4 text-rocsta-accent" /> {t("header.mobileAbout")}
                      </Link>
                      <Link
                        to={lp("/gallery")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <Camera className="size-4 text-rocsta-accent" /> {t("header.mobileGallery")}
                      </Link>
                      <Link
                        to={lp("/viewer")}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                      >
                        <Box className="size-4 text-rocsta-accent" /> {t("nav.viewer")}
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                      {t("header.systems")}
                    </h3>
                    <div className="grid grid-cols-1 gap-1 text-xs text-muted-foreground font-medium pl-1">
                      {MOBILE_CATEGORIES(t).map((cat, i) => (
                        <Link
                          key={i}
                          to={lp(cat.to)}
                          search={{ category: cat.tag } as never}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex min-h-11 items-center rounded-lg px-2 py-2 hover:bg-muted/50 hover:text-rocsta-green transition-colors"
                        >
                          {cat.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground font-semibold text-center border-t border-border/40 pt-4">
                  Asia Rocsta Archive © {currentYear}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent
          closeLabel={t("ui.close")}
          className="w-[calc(100%-1.5rem)] max-w-xl gap-0 overflow-hidden border-border bg-card p-0 shadow-2xl sm:rounded-2xl"
        >
          <DialogTitle className="sr-only">{t("search.dialogTitle")}</DialogTitle>
          <DialogDescription className="sr-only">{t("search.dialogDescription")}</DialogDescription>
          <div className="flex items-center border-b border-border/80 py-2.5 pl-4 pr-14 sm:py-3">
            <Search className="size-4.5 text-muted-foreground shrink-0" aria-hidden="true" />
            <Input
              type="text"
              autoFocus
              placeholder={t("header.searchDialogPlaceholder")}
              aria-label={t("header.searchDialogPlaceholder")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="ml-3 h-10 sm:h-8 w-full border-0 bg-transparent p-0 text-base shadow-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:ring-transparent focus-visible:border-0 sm:text-sm select-none"
            />
            {query && (
              <button
                type="button"
                aria-label={t("search.clear")}
                onClick={() => setQuery("")}
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded bg-muted px-2 text-muted-foreground hover:text-foreground sm:min-h-8 sm:min-w-8"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="max-h-[min(380px,60svh)] overflow-y-auto py-2">
            {!query && (
              <div className="px-4 py-2 space-y-2">
                <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1 sm:text-[10px]">
                  <Sparkles className="size-3 text-rocsta-accent" aria-hidden="true" />{" "}
                  {t("search.suggested")}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {SUGGESTED_SEARCHES.map((s, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setQuery(s.term[language] || s.term["es"] || "")}
                      className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-border/40 bg-muted/20 p-2.5 text-left text-[13px] hover:bg-muted/65 hover:border-rocsta-green/20 transition-all sm:text-xs"
                    >
                      <span className="font-semibold text-foreground">
                        {s.term[language] || s.term["es"]}
                      </span>
                      <span className="shrink-0 text-[10px] font-bold uppercase text-muted-foreground sm:text-[9px]">
                        {t(s.typeKey)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {query && (
              <div className="space-y-1 px-2">
                <div className="px-2 pb-1 text-[11px] font-bold text-muted-foreground uppercase tracking-wider sm:text-[10px]">
                  {t("search.results")} ({results.length})
                </div>
                {results.length > 0 ? (
                  results.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => handleResultClick(item)}
                      className="w-full min-h-11 flex items-start gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] hover:bg-muted/50 transition-colors sm:text-xs"
                    >
                      <div className="mt-0.5">{getResultIcon(item.type)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-foreground truncate">
                            {item.title}
                          </span>
                          <span className="shrink-0 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border/60 sm:text-[9px]">
                            {getResultBadgeLabel(item.type)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5 sm:text-[11px]">
                          {item.description}
                        </p>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="py-12 text-center text-[13px] text-muted-foreground sm:text-xs">
                    {t("search.noMatches")} "<strong className="text-foreground">{query}</strong>"
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border/70 bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground font-semibold sm:text-[10px]">
            <span className="flex items-center gap-1">{t("search.info")}</span>
            <kbd className="font-mono text-[10px] px-1 py-0.5 rounded bg-muted border border-border/60 sm:text-[9px]">
              {t("search.esc")}
            </kbd>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

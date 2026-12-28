import { useLanguage } from "@/components/language-provider";
import { useSyncExternalStore } from "react";
import { Link } from "@tanstack/react-router";
import { localePath } from "@/lib/locale-helpers";
import { CURRENT_VERSION } from "@/data/version";

const emptySubscribe = () => () => {};
const getCurrentYear = () => new Date().getFullYear();
const getServerYear = () => 2026;

export function SiteFooter() {
  const { t, language } = useLanguage();
  const lp = (path: string) => localePath(path, language);
  const year = useSyncExternalStore(emptySubscribe, getCurrentYear, getServerYear);
  return (
    <footer className="border-t border-border bg-card mt-12">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="text-center text-xs text-muted-foreground md:text-left">
          © {year} Asia Rocsta Archive · {t("footer.tagline")}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-0">
          <Link
            to={lp("/about")}
            className="inline-flex min-h-11 items-center text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors sm:min-h-9 sm:text-[11px]"
          >
            {t("nav.about")}
          </Link>
          <Link
            to={lp("/coming-soon")}
            className="inline-flex min-h-11 items-center text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors sm:min-h-9 sm:text-[11px]"
          >
            {t("footer.docs")}
          </Link>
          <Link
            to={lp("/coming-soon")}
            className="inline-flex min-h-11 items-center text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors sm:min-h-9 sm:text-[11px]"
          >
            {t("footer.api")}
          </Link>
          <Link
            to={lp("/community")}
            className="inline-flex min-h-11 items-center text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors sm:min-h-9 sm:text-[11px]"
          >
            {t("footer.contribute")}
          </Link>
        </div>
        <Link
          to={lp("/changelog")}
          className="inline-flex min-h-11 items-center rounded border border-border/60 bg-muted/40 px-2.5 text-xs font-mono text-muted-foreground/70 hover:bg-muted/60 sm:min-h-9 sm:text-[11px]"
        >
          v{CURRENT_VERSION}
        </Link>
      </div>
    </footer>
  );
}

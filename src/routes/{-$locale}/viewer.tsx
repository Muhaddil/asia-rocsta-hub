import { createFileRoute } from "@tanstack/react-router";
import { Box } from "lucide-react";
import { PageShell, Crumbs } from "@/components/page-shell";
import { useLanguage } from "@/components/language-provider";
import { useMetaTags } from "@/hooks/use-meta-tags";
import { getMetaTranslation } from "@/lib/meta-translations";
import { resolveLocale, getAlternateHrefs } from "@/lib/i18n-routing";
import { RocstaViewer } from "@/components/viewer/rocsta-viewer";
import ogImage from "@/assets/rocsta-hero.jpg";
import { absoluteUrl } from "@/lib/site";

const SITE_URL = "https://muhaddil.github.io/asia-rocsta-hub";

export const Route = createFileRoute("/{-$locale}/viewer")({
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    return {
      meta: [
        { title: getMetaTranslation("meta.viewer.title", locale) },
        {
          name: "description",
          content: getMetaTranslation("meta.viewer.description", locale),
        },
        { name: "keywords", content: getMetaTranslation("meta.viewer.keywords", locale) },
        { property: "og:title", content: getMetaTranslation("meta.viewer.ogTitle", locale) },
        {
          property: "og:description",
          content: getMetaTranslation("meta.viewer.ogDescription", locale),
        },
        { property: "og:url", content: `${SITE_URL}/${locale}/viewer/` },
        { property: "og:image", content: absoluteUrl(ogImage) },
        { name: "twitter:image", content: absoluteUrl(ogImage) },
      ],
      links: [
        { rel: "canonical", href: `${SITE_URL}/${locale}/viewer/` },
        ...getAlternateHrefs("/viewer", SITE_URL).map((a) => ({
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
                item: `${SITE_URL}/${locale}/`,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: locale === "en" ? "3D Garage" : "Visor 3D",
                item: `${SITE_URL}/${locale}/viewer/`,
              },
            ],
          }),
        },
      ],
    };
  },
  component: ViewerPage,
});

function ViewerPage() {
  const { t, language } = useLanguage();
  const lang = resolveLocale(language);

  useMetaTags({
    title: getMetaTranslation("meta.viewer.title", lang),
    description: getMetaTranslation("meta.viewer.description", lang),
    ogTitle: getMetaTranslation("meta.viewer.ogTitle", lang),
    ogDescription: getMetaTranslation("meta.viewer.ogDescription", lang),
    ogImage,
  });

  return (
    <PageShell>
      <Crumbs items={[{ label: t("nav.home") }, { label: t("nav.viewer"), active: true }]} />

      <div className="mb-6 flex flex-col gap-2">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-rocsta-green/30 bg-rocsta-green/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rocsta-green">
          <Box className="size-3.5" />
          {t("viewer.badge")}
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          {t("viewer.title")}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
          {t("viewer.desc")}
        </p>
      </div>

      <RocstaViewer />
    </PageShell>
  );
}

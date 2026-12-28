// vp migrate: merged .oxlintrc.json (0ab6ea08b70ffc99971968155f27b50c).
// vite.config.ts
import { defineConfig, lazyPlugins } from "vite-plus";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";
import path from "node:path";

const isGitHubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGitHubPages ? "/asia-rocsta-hub" : "";
const basePathWithSlash = isGitHubPages ? "/asia-rocsta-hub/" : "/";
const apiUrl = (process.env.VITE_API_URL || "").trim();

if (isGitHubPages && apiUrl && !apiUrl.startsWith("https://")) {
  throw new Error("VITE_API_URL debe usar HTTPS en producción.");
}
if (isGitHubPages && !apiUrl) {
  console.warn(
    "[config] VITE_API_URL no está definido; el sitio se compilará sin API y las funciones dinámicas fallarán.",
  );
}

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  lint: {
    plugins: ["oxc", "typescript", "unicorn", "vitest"],
    categories: {
      correctness: "warn",
    },
    env: {
      builtin: true,
    },
    ignorePatterns: ["dist", ".output", ".vinxi", "public", "src/routeTree.gen.ts"],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "vite-plus/vitest-matcher-types": "error",
    },
    overrides: [
      {
        files: ["**/*.{ts,tsx}"],
        rules: {
          "constructor-super": "off",
          "for-direction": "error",
          "getter-return": "off",
          "no-async-promise-executor": "error",
          "no-case-declarations": "error",
          "no-class-assign": "off",
          "no-compare-neg-zero": "error",
          "no-cond-assign": "error",
          "no-const-assign": "off",
          "no-constant-binary-expression": "error",
          "no-constant-condition": "error",
          "no-control-regex": "error",
          "no-debugger": "error",
          "no-delete-var": "error",
          "no-dupe-class-members": "off",
          "no-dupe-else-if": "error",
          "no-dupe-keys": "off",
          "no-duplicate-case": "error",
          "no-empty": "error",
          "no-empty-character-class": "error",
          "no-empty-pattern": "error",
          "no-empty-static-block": "error",
          "no-ex-assign": "error",
          "no-extra-boolean-cast": "error",
          "no-fallthrough": "error",
          "no-func-assign": "off",
          "no-global-assign": "error",
          "no-import-assign": "off",
          "no-invalid-regexp": "error",
          "no-irregular-whitespace": "error",
          "no-loss-of-precision": "error",
          "no-misleading-character-class": "error",
          "no-new-native-nonconstructor": "off",
          "no-nonoctal-decimal-escape": "error",
          "no-obj-calls": "off",
          "no-prototype-builtins": "error",
          "no-redeclare": "off",
          "no-regex-spaces": "error",
          "no-self-assign": "error",
          "no-setter-return": "off",
          "no-shadow-restricted-names": "error",
          "no-sparse-arrays": "error",
          "no-this-before-super": "off",
          "no-unassigned-vars": "error",
          "no-undef": "off",
          "no-unexpected-multiline": "error",
          "no-unreachable": "off",
          "no-unsafe-finally": "error",
          "no-unsafe-negation": "off",
          "no-unsafe-optional-chaining": "error",
          "no-unused-labels": "error",
          "no-unused-private-class-members": "error",
          "no-unused-vars": [
            "warn",
            {
              argsIgnorePattern: "^_",
              varsIgnorePattern: "^_",
            },
          ],
          "no-useless-assignment": "error",
          "no-useless-backreference": "error",
          "no-useless-catch": "error",
          "no-useless-escape": "error",
          "no-with": "off",
          "preserve-caught-error": "error",
          "require-yield": "error",
          "use-isnan": "error",
          "valid-typeof": "error",
          "no-var": "error",
          "prefer-const": "error",
          "prefer-rest-params": "error",
          "prefer-spread": "error",
          "no-array-constructor": "error",
          "no-unused-expressions": "error",
          "typescript/ban-ts-comment": "error",
          "typescript/no-duplicate-enum-values": "error",
          "typescript/no-empty-object-type": "error",
          "typescript/no-explicit-any": "error",
          "typescript/no-extra-non-null-assertion": "error",
          "typescript/no-misused-new": "error",
          "typescript/no-namespace": "error",
          "typescript/no-non-null-asserted-optional-chain": "error",
          "typescript/no-require-imports": "error",
          "typescript/no-this-alias": "error",
          "typescript/no-unnecessary-type-constraint": "error",
          "typescript/no-unsafe-declaration-merging": "error",
          "typescript/no-unsafe-function-type": "error",
          "typescript/no-wrapper-object-types": "error",
          "typescript/prefer-as-const": "error",
          "typescript/prefer-namespace-keyword": "error",
          "typescript/triple-slash-reference": "error",
          "no-restricted-imports": [
            "error",
            {
              paths: [
                {
                  name: "server-only",
                  message:
                    "TanStack Start does not use the Next.js `server-only` package. Rename the module to `*.server.ts` or mark it with `@tanstack/react-start/server-only`.",
                },
              ],
            },
          ],
          "react/rules-of-hooks": "error",
          "react/exhaustive-deps": "warn",
          "react/static-components": "error",
          "react/use-memo": "error",
          "react/preserve-manual-memoization": "error",
          "react/incompatible-library": "warn",
          "react/immutability": "error",
          "react/globals": "error",
          "react/refs": "error",
          "react/set-state-in-effect": "error",
          "react/error-boundaries": "error",
          "react/purity": "error",
          "react/set-state-in-render": "error",
          "react/unsupported-syntax": "warn",
          "react/only-export-components": [
            "warn",
            {
              allowConstantExport: true,
            },
          ],
        },
        plugins: ["react"],
        env: {
          es2020: true,
          browser: true,
        },
      },
      {
        files: [
          "src/routes/**/*.{ts,tsx}",
          "src/components/ui/**/*.{ts,tsx}",
          "src/components/language-provider.tsx",
          "src/components/theme-provider.tsx",
        ],
        plugins: ["react"],
        rules: {
          "react/only-export-components": "off",
        },
      },
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
  },
  test: {
    // Vitest v4 compatibility: preserve mock call history.
    // Remove after tests no longer rely on calls from setup or earlier tests.
    // https://viteplus.dev/guide/vitest-v5#remove-unneeded-compatibility-settings
    // https://vitest.dev/guide/migration/#clearmocks-is-enabled-by-default
    clearMocks: false,
    environment: "jsdom",
    globals: true,
    setupFiles: [],
  },
  fmt: {
    printWidth: 100,
    semi: true,
    singleQuote: false,
    trailingComma: "all",
    sortPackageJson: false,
    ignorePatterns: [
      "node_modules",
      "dist",
      ".output",
      ".vinxi",
      "pnpm-lock.yaml",
      "package-lock.json",
      "bun.lock",
      "routeTree.gen.ts",
    ],
  },
  base: basePathWithSlash,
  plugins: lazyPlugins(() => [
    tanstackStart({
      spa: {
        enabled: true,
        prerender: {
          enabled: true,
        },
      },
      prerender: {
        crawlLinks: false,
      },
      pages: [
        { path: "/" },
        ...["es", "en"].flatMap((locale) =>
          [
            "",
            "about",
            "parts",
            "guides",
            "problems",
            "manuals",
            "manuals/am102",
            "compatibility",
            "community",
            "coming-soon",
            "forum",
            "changelog",
            "gallery",
            "viewer",
          ].map((page) => ({ path: `/${locale}/${page}${page ? "/" : ""}` })),
        ),
      ],
      router: {
        basepath: basePath,
      },
      client: {
        base: basePathWithSlash,
      },
    }),
    react(),
    tailwindcss(),
    ViteImageOptimizer({
      exclude: ["favicon.svg"],
      jpeg: { quality: 75, progressive: true },
      jpg: { quality: 75, progressive: true },
      png: { quality: 75 },
      webp: { quality: 75 },
    }),
  ]),

  resolve: {
    tsconfigPaths: true,

    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },

    dedupe: ["react", "react-dom", "@tanstack/react-router"],
  },

  // server: {
  //   host: true,
  //   strictPort: true,
  //   port: 3000,
  //   allowedHosts: true,
  //   proxy: {
  //     "/api": {
  //       target: "http://localhost:3001",
  //       changeOrigin: true,
  //     },
  //     "/assets": {
  //       target: "http://localhost:3001",
  //       changeOrigin: true,
  //     },
  //     "/uploads": {
  //       target: "http://localhost:3001",
  //       changeOrigin: true,
  //     },
  //   },
  // },

  preview: {
    host: true,
    strictPort: true,
    port: 3000,
  },

  define: {
    "process.env.VITE_API_URL": JSON.stringify(process.env.VITE_API_URL || ""),
    "process.env.GITHUB_PAGES": JSON.stringify(process.env.GITHUB_PAGES || ""),
  },
});

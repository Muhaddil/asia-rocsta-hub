import { describe, expect, it } from "vite-plus/test";
import { parts } from "@/data/parts";
import { VIEWER_3D_PARTS, resolvePartId } from "@/data/viewer-3d";

describe("viewer-3d part catalog mapping", () => {
  const partMap = new Map(parts.map((p) => [p.id, p]));

  it("has unique part keys", () => {
    const keys = VIEWER_3D_PARTS.map((p) => p.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("maps every 3D part to existing entries in parts.json", () => {
    const checks: { label: string; id: string | undefined }[] = [];
    for (const spec of VIEWER_3D_PARTS) {
      if (spec.motor === "F8" || spec.motor === "ambos") {
        checks.push({ label: `${spec.key} F8`, id: resolvePartId(spec, "F8") });
      }
      if (spec.motor === "R2" || spec.motor === "ambos") {
        checks.push({ label: `${spec.key} R2`, id: resolvePartId(spec, "R2") });
      }
    }
    expect(checks.length).toBeGreaterThan(0);
    for (const { label, id } of checks) {
      expect(id, `${label} partId`).toBeDefined();
      expect(partMap.has(id!), `${label} missing ${id}`).toBe(true);
    }
  });
});

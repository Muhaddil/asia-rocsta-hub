import { describe, expect, it } from "vitest";
import { parts } from "@/data/parts";
import { VIEWER_3D_PARTS, resolvePartId } from "@/data/viewer-3d";

describe("viewer-3d part catalog mapping", () => {
  const partMap = new Map(parts.map((p) => [p.id, p]));

  it("has unique part keys", () => {
    const keys = VIEWER_3D_PARTS.map((p) => p.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("maps every 3D part to existing entries in parts.json", () => {
    for (const spec of VIEWER_3D_PARTS) {
      if (spec.motor === "F8" || spec.motor === "ambos") {
        const f8Id = resolvePartId(spec, "F8");
        expect(f8Id, `${spec.key} F8 partId`).toBeDefined();
        expect(partMap.has(f8Id!), `${spec.key} missing ${f8Id}`).toBe(true);
      }
      if (spec.motor === "R2" || spec.motor === "ambos") {
        const r2Id = resolvePartId(spec, "R2");
        expect(r2Id, `${spec.key} R2 partId`).toBeDefined();
        expect(partMap.has(r2Id!), `${spec.key} missing ${r2Id}`).toBe(true);
      }
    }
  });
});

import { describe, expect, it } from "vitest";
import { parseAnnotations } from "../annotations/format";
import { placeHighlights } from "../annotations/highlights";
import { sidecarPath } from "../annotations/sidecar";
import { isMarkdownFile } from "../fs/path";
import { DEMO_ROOT, sampleFiles } from "./samples";

describe("sampleFiles", () => {
  const files = sampleFiles();
  const docs = Object.keys(files).filter(isMarkdownFile);

  it("has 3 to 4 documents in the demo folder, each with a sidecar", () => {
    expect(docs.length).toBeGreaterThanOrEqual(3);
    expect(docs.length).toBeLessThanOrEqual(4);
    for (const doc of docs) {
      expect(doc.startsWith(`${DEMO_ROOT}/`)).toBe(true);
      expect(files[sidecarPath(doc)]).toBeDefined();
    }
  });

  it.each(docs)("places every sample highlight in %s", (doc) => {
    const { highlights } = parseAnnotations(files[sidecarPath(doc)]);
    expect(highlights.length).toBeGreaterThan(0);
    const { placed, orphaned } = placeHighlights(files[doc], highlights);
    expect(orphaned).toEqual([]);
    expect(placed).toHaveLength(highlights.length);
  });
});

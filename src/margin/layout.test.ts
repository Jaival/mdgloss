import { describe, expect, it } from "vitest";
import { layoutMargin, type MarginItem } from "./layout";

/** A box level with the top of its line, which is 20px high unless given. */
function box(anchor: number, height: number, line: Partial<MarginItem> = {}): MarginItem {
  return { lineTop: anchor, lineBottom: anchor + 20, anchor, height, ...line };
}

describe("layoutMargin", () => {
  it("returns nothing for no items", () => {
    expect(layoutMargin([], 8)).toEqual([]);
  });

  it("puts boxes that fit level with their anchors", () => {
    const items = [box(0, 40), box(100, 40), box(300, 60)];
    expect(layoutMargin(items, 8)).toEqual([0, 100, 300]);
  });

  it("pushes an overlapping box down below the one above, with the gap", () => {
    const items = [box(10, 50), box(30, 20)];
    expect(layoutMargin(items, 8)).toEqual([10, 68]);
  });

  it("carries a push down a chain of boxes", () => {
    const items = [box(0, 100), box(20, 30), box(40, 30), box(500, 30)];
    expect(layoutMargin(items, 10)).toEqual([0, 110, 150, 500]);
  });

  it("lets a box touch the one above when they meet exactly", () => {
    const items = [box(0, 20), box(24, 20)];
    expect(layoutMargin(items, 4)).toEqual([0, 24]);
  });

  it("moves a box up past an earlier one on a lower line, and returns tops in input order", () => {
    const items = [box(200, 30), box(0, 210)];
    expect(layoutMargin(items, 8)).toEqual([218, 0]);
  });

  it("keeps input order on the same line", () => {
    const items = [box(50, 20), box(50, 20), box(50, 20)];
    expect(layoutMargin(items, 5)).toEqual([50, 75, 100]);
  });

  it("keeps input order when a dot's anchor is above a card's on the same line", () => {
    // The dot is taller than its line, so centring it lifts its anchor.
    const card = box(100, 40);
    const dot = box(98, 24, { lineTop: 100, lineBottom: 120 });
    expect(layoutMargin([card, dot], 8)).toEqual([100, 148]);
    expect(layoutMargin([dot, card], 8)).toEqual([98, 130]);
  });

  it("treats marks of different heights on one line as one line", () => {
    // Inline code is smaller than the text beside it, so its mark starts lower.
    const code = box(103, 30, { lineTop: 103, lineBottom: 118 });
    const text = box(100, 30, { lineTop: 100, lineBottom: 120 });
    expect(layoutMargin([code, text], 8)).toEqual([103, 141]);
  });

  it("allows negative anchors (a mark above the margin's top)", () => {
    expect(layoutMargin([box(-12, 10)], 4)).toEqual([-12]);
  });
});

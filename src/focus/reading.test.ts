import { describe, expect, it } from "vitest";
import {
  TICK_TARGET,
  WORDS_PER_MINUTE,
  countWords,
  groupTicks,
  minutesLeft,
  progressLabel,
  readingProgress,
  tickPositions,
} from "./reading";

describe("countWords", () => {
  it("counts words, not markup", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("# Why spacing works\n\n- one\n- two **three**")).toBe(6);
    expect(countWords("don't re-read it — twice")).toBe(4);
    expect(countWords("Ünïcode wörds 42")).toBe(3);
  });
});

describe("readingProgress", () => {
  it("goes from 0 at the top to 1 at the bottom", () => {
    expect(readingProgress(0, 1000, 400)).toBe(0);
    expect(readingProgress(300, 1000, 400)).toBe(0.5);
    expect(readingProgress(600, 1000, 400)).toBe(1);
  });

  it("clamps overscroll", () => {
    expect(readingProgress(-20, 1000, 400)).toBe(0);
    expect(readingProgress(700, 1000, 400)).toBe(1);
  });

  it("counts a document that fits as read", () => {
    expect(readingProgress(0, 400, 400)).toBe(1);
    expect(readingProgress(0, 300, 400)).toBe(1);
  });
});

describe("minutesLeft", () => {
  it("rounds up what is left", () => {
    expect(minutesLeft(WORDS_PER_MINUTE * 10, 0)).toBe(10);
    expect(minutesLeft(WORDS_PER_MINUTE * 10, 0.38)).toBe(7);
    expect(minutesLeft(10, 0.99)).toBe(1);
  });

  it("is 0 only when nothing is left", () => {
    expect(minutesLeft(5000, 1)).toBe(0);
    expect(minutesLeft(0, 0)).toBe(0);
  });
});

describe("progressLabel", () => {
  it("shows the percent and the minutes left", () => {
    expect(progressLabel(WORDS_PER_MINUTE * 10, 0.38)).toBe("38% · 7 min left");
    expect(progressLabel(WORDS_PER_MINUTE * 10, 0)).toBe("0% · 10 min left");
  });

  it("says done at the end", () => {
    expect(progressLabel(1000, 1)).toBe("100% · done");
  });
});

describe("tickPositions", () => {
  it("places each tick as a share of the document's height", () => {
    const ticks = tickPositions(
      [
        { id: "a", color: "yellow", top: 0 },
        { id: "b", color: "green", top: 250 },
        { id: "c", color: "pink", top: 1000 },
      ],
      1000,
    );
    expect(ticks).toEqual([
      { id: "a", color: "yellow", at: 0 },
      { id: "b", color: "green", at: 0.25 },
      { id: "c", color: "pink", at: 1 },
    ]);
  });

  it("keeps ticks on the track", () => {
    const ticks = tickPositions(
      [
        { id: "a", color: "yellow", top: -10 },
        { id: "b", color: "purple", top: 1200 },
      ],
      1000,
    );
    expect(ticks.map((t) => t.at)).toEqual([0, 1]);
  });

  it("returns nothing for a document with no height", () => {
    expect(tickPositions([{ id: "a", color: "yellow", top: 0 }], 0)).toEqual([]);
  });
});

describe("groupTicks", () => {
  const tick = (id: string, at: number) => ({ id, color: "yellow" as const, at });
  const ids = (ticks: ReturnType<typeof tick>[], height: number) =>
    groupTicks(ticks, height).map((g) => g.ticks.map((t) => t.id));

  it("gives a tick with room around it its own centred target", () => {
    expect(groupTicks([tick("a", 0.1), tick("b", 0.5)], 1000)).toEqual([
      { top: 100 - TICK_TARGET / 2, height: TICK_TARGET, ticks: [tick("a", 0.1)] },
      { top: 500 - TICK_TARGET / 2, height: TICK_TARGET, ticks: [tick("b", 0.5)] },
    ]);
  });

  it("joins ticks too close for a target each", () => {
    expect(ids([tick("a", 0.5), tick("b", 0.505), tick("c", 0.8)], 1000)).toEqual([
      ["a", "b"],
      ["c"],
    ]);
  });

  it("orders ticks by place, not by input order", () => {
    expect(ids([tick("b", 0.505), tick("a", 0.5)], 1000)).toEqual([["a", "b"]]);
  });

  it("keeps the targets of the first and last lines on the track", () => {
    expect(groupTicks([tick("a", 0), tick("b", 1)], 500).map((g) => g.top)).toEqual([
      0,
      500 - TICK_TARGET,
    ]);
    // 480 and 492.5: 8px are left under the first target, too few for a second.
    expect(groupTicks([tick("a", 0.96), tick("b", 0.985)], 500)).toEqual([
      { top: 468, height: 32, ticks: [tick("a", 0.96), tick("b", 0.985)] },
    ]);
  });

  it("never overlaps targets, and keeps each tick inside its own", () => {
    // A tick every 7px from the top to the bottom, much denser than the targets.
    const dense = Array.from({ length: 86 }, (_, i) => tick(String(i), (i * 7) / 600));
    const groups = groupTicks(dense, 600);
    expect(groups.flatMap((g) => g.ticks)).toEqual(dense);
    expect(groups.at(-1)!.top + groups.at(-1)!.height).toBeLessThanOrEqual(600);
    for (const [i, group] of groups.entries()) {
      expect(group.height).toBeGreaterThanOrEqual(TICK_TARGET);
      if (i > 0) expect(group.top).toBeGreaterThanOrEqual(groups[i - 1].top + groups[i - 1].height);
      for (const t of group.ticks) {
        expect(t.at * 600).toBeGreaterThanOrEqual(group.top);
        expect(t.at * 600).toBeLessThanOrEqual(group.top + group.height);
      }
    }
  });
});

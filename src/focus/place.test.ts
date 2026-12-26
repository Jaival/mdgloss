// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { findBlock, readingPlace, returnToPlace } from "./place";

describe("findBlock", () => {
  it("follows a block when others are added or removed above it", () => {
    expect(findBlock(["a", "b", "c"], ["new", "a", "b", "c"], 1)).toBe(2);
    expect(findBlock(["a", "b", "c"], ["b", "c"], 2)).toBe(1);
  });

  it("stays put for changes below", () => {
    expect(findBlock(["a", "b", "c"], ["a", "b", "new", "c"], 1)).toBe(1);
    expect(findBlock(["a", "b", "c"], ["a", "b"], 1)).toBe(1);
  });

  it("isn't misled by repeated text", () => {
    const before = ["one", "", "two", "", "three"];
    expect(findBlock(before, ["new", ...before], 3)).toBe(4);
  });

  it("finds a block between two changes by its nearest text", () => {
    expect(findBlock(["a", "b", "c", "d"], ["A", "new", "b", "c", "D"], 2)).toBe(3);
    expect(findBlock(["a", "x", "b", "c"], ["x", "A", "new", "x", "C"], 1)).toBe(0);
  });

  it("gives up on a block that was changed or removed", () => {
    expect(findBlock(["a", "b", "c"], ["a", "B", "c"], 1)).toBeNull();
    expect(findBlock(["a", "b", "c"], ["a", "c"], 1)).toBeNull();
    // The other "x" is a block of its own, not the one that was removed.
    expect(findBlock(["x", "a", "x"], ["x", "a"], 2)).toBeNull();
  });
});

describe("the reading place", () => {
  afterEach(() => vi.restoreAllMocks());

  /** A reader with blocks of 100 px each: `items` in a list, `paragraphs` under it. */
  function render(items: string[], paragraphs: string[]) {
    const reader = document.createElement("section");
    const article = document.createElement("article");
    reader.append(article);
    const show = (items: string[], paragraphs: string[]) => {
      const list = items.map((text) => `<li>${text}</li>`).join("");
      article.innerHTML = `<ul>${list}</ul>${paragraphs.map((text) => `<p>${text}</p>`).join("")}`;
    };
    show(items, paragraphs);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      if (this === reader) return new DOMRect(0, 0, 500, 300);
      const index = [...article.querySelectorAll("li, p")].indexOf(this);
      return new DOMRect(0, index * 100 - reader.scrollTop, 500, 100);
    });
    return { reader, article, show };
  }

  it("keeps a list item and a paragraph in place when text is added above", () => {
    const { reader, article, show } = render(["a", "b", "c"], ["d", "e"]);
    reader.scrollTop = 130;
    const item = readingPlace(reader, article)!;
    show(["new", "a", "b", "c"], ["d", "e"]);
    returnToPlace(reader, article, item);
    expect(reader.scrollTop).toBe(230);

    reader.scrollTop = 450;
    const paragraph = readingPlace(reader, article)!;
    show(["b", "c"], ["d", "e"]);
    returnToPlace(reader, article, paragraph);
    expect(reader.scrollTop).toBe(250);
  });

  it("leaves the start of the document alone", () => {
    const { reader, article } = render(["a"], ["b"]);
    expect(readingPlace(reader, article)).toBeNull();
  });
});

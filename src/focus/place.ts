/** Elements that hold a line of the document; the reading place is the innermost one at the top. */
const BLOCKS = "p, li, h1, h2, h3, h4, h5, h6, pre, tr, hr";

/** The block at the top of the reader, so the text can come back to it after a change. */
export interface ReadingPlace {
  /** The text of every block, to find the one at `index` again in changed text. */
  texts: string[];
  index: number;
  /** From the top of the visible text to the top of the block, in px. */
  offset: number;
}

/** null at the start of the document: it stays there, with the masthead in view. */
export function readingPlace(reader: HTMLElement, article: HTMLElement): ReadingPlace | null {
  if (reader.scrollTop === 0) return null;
  const top = visibleTop(reader);
  const blocks = blocksOf(article);
  const index = blocks.findIndex((block) => block.getBoundingClientRect().bottom > top);
  if (index === -1) return null;
  return {
    texts: blocks.map(textOf),
    index,
    offset: blocks[index].getBoundingClientRect().top - top,
  };
}

/** Scrolls the reader so the block of `place` is where it was. */
export function returnToPlace(reader: HTMLElement, article: HTMLElement, place: ReadingPlace) {
  const blocks = blocksOf(article);
  const index = findBlock(place.texts, blocks.map(textOf), place.index);
  if (index === null) return;
  const offset = blocks[index].getBoundingClientRect().top - visibleTop(reader);
  reader.scrollTop += offset - place.offset;
}

/**
 * Where the block at `index` in `before` is in `after`; null when it was
 * changed or removed. Blocks before the first change and after the last one are
 * matched by position, so repeated text can't be mixed up there. In between,
 * the nearest block with the same text counts.
 */
export function findBlock(
  before: readonly string[],
  after: readonly string[],
  index: number,
): number | null {
  const shorter = Math.min(before.length, after.length);
  let same = 0;
  while (same < shorter && before[same] === after[same]) same++;
  if (index < same) return index;

  let sameEnd = 0;
  while (sameEnd < shorter - same && before.at(-1 - sameEnd) === after.at(-1 - sameEnd)) sameEnd++;
  if (index >= before.length - sameEnd) return index + after.length - before.length;

  let nearest: number | null = null;
  for (let i = same; i < after.length - sameEnd; i++) {
    if (after[i] !== before[index]) continue;
    if (nearest === null || Math.abs(i - index) < Math.abs(nearest - index)) nearest = i;
  }
  return nearest;
}

/** Where the text in view starts: below the strip that focus mode has at the top. */
function visibleTop(reader: HTMLElement): number {
  const padding = parseFloat(getComputedStyle(reader).scrollPaddingTop) || 0;
  return reader.getBoundingClientRect().top + padding;
}

function blocksOf(article: HTMLElement): Element[] {
  return [...article.querySelectorAll(BLOCKS)].filter((block) => !block.querySelector(BLOCKS));
}

function textOf(block: Element): string {
  return block.textContent;
}

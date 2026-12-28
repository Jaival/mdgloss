/** One box in the margin: the line its highlight starts on, and the box itself. */
export interface MarginItem {
  /** The top and bottom of the highlight's first line, relative to the margin. */
  lineTop: number;
  lineBottom: number;
  /** The box's own top when nothing is in its way. */
  anchor: number;
  height: number;
}

/**
 * Places margin boxes (comment cards, dots) beside their highlights. Each box
 * starts at its anchor and is pushed down when it would overlap the box above
 * it, keeping `gap` between them. Items come in document order and stack in that
 * order; one that shows on a line above an earlier one (a footnote's highlight,
 * for example) moves up past it. The anchor never decides the order: a dot's is
 * shifted to the middle of its line, a card's is not. The result is in input order.
 */
export function layoutMargin(items: readonly MarginItem[], gap: number): number[] {
  const order: number[] = [];
  items.forEach((item, i) => {
    let at = order.length;
    while (at > 0 && item.lineBottom <= items[order[at - 1]].lineTop) at--;
    order.splice(at, 0, i);
  });
  const tops = new Array<number>(items.length);
  let free = -Infinity;
  for (const i of order) {
    const top = Math.max(items[i].anchor, free);
    tops[i] = top;
    free = top + items[i].height + gap;
  }
  return tops;
}

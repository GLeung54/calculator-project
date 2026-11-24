type Glyph = {
  bounds: DOMRect;
  start: number;
  end: number;
  element: HTMLElement;
};

function glyphs(view: HTMLElement): Glyph[] {
  return Array.from(
    view.querySelectorAll<HTMLElement>("[data-math-start]"),
    (element) => ({
      bounds: element.getBoundingClientRect(),
      start: Number(element.dataset.mathStart),
      end: Number(element.dataset.mathEnd),
      element,
    }),
  ).filter(({ bounds }) => bounds.width > 0);
}

export function offsetAtPoint(
  view: HTMLElement,
  x: number,
  y: number,
  length: number,
): number {
  const content = view.querySelector<HTMLElement>(".math-content")!;
  const edges = content.getBoundingClientRect();
  if (x < edges.left) return 0;
  if (x >= edges.right) return length;

  let distance = Infinity;
  let offset = 0;
  for (const { bounds, start, end } of glyphs(content)) {
    const dx = Math.max(0, bounds.left - x, x - bounds.right);
    const dy = Math.max(0, bounds.top - y, y - bounds.bottom);
    const score = dx * dx + 4 * dy * dy;
    if (score < distance) {
      distance = score;
      offset = x < bounds.left + bounds.width / 2 ? start : end;
    }
  }
  return offset;
}

export function placeMathCaret(
  view: HTMLElement,
  offset: number,
  scroll: boolean,
) {
  const content = view.querySelector<HTMLElement>(".math-content")!;
  const caret = content.querySelector<HTMLElement>(".math-caret");
  const contentBounds = content.getBoundingClientRect();
  const all = glyphs(content);
  const preceding = [...all].reverse().find((glyph) => glyph.end === offset);
  const following = all.find((glyph) => glyph.start === offset);
  const inside = all.find(
    (glyph) => glyph.start < offset && glyph.end > offset,
  );
  const glyph =
    preceding?.element.hasAttribute("data-math-prefix") && following
      ? following
      : (preceding ?? following ?? inside);
  const bounds = glyph?.bounds ?? contentBounds;
  const x = glyph
    ? glyph.end === offset && glyph.start !== offset
      ? bounds.right
      : bounds.left
    : contentBounds.right;

  if (caret) {
    caret.style.left = `${x - contentBounds.left}px`;
    caret.style.top = `${bounds.top - contentBounds.top}px`;
    caret.style.height = `${bounds.height}px`;
  }

  if (!scroll) return;
  const visible = view.getBoundingClientRect();
  if (x < visible.left + 3) view.scrollLeft -= visible.left + 3 - x;
  if (x > visible.right - 3) view.scrollLeft += x - visible.right + 3;
}

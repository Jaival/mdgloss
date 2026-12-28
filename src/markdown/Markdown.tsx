import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { createContext, use, useMemo, useState, type ComponentProps } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import type { PlacedHighlight } from "../annotations/highlights";
import { applyHighlights } from "./highlights";
import { markdownToHast } from "./pipeline";

interface MarkdownProps {
  source: string;
  /** Highlights placed in `source`, rendered as <mark data-highlight="id">. */
  highlights?: PlacedHighlight[];
  /** Turns an image src from the markdown into a URL the webview can load. */
  resolveImageSrc: (src: string) => string;
  /** Called for every link click; the default navigation is always prevented. */
  onLinkClick: (href: string) => void;
}

const NO_HIGHLIGHTS: PlacedHighlight[] = [];

type Handlers = Pick<MarkdownProps, "resolveImageSrc" | "onLinkClick">;

const HandlersContext = createContext<Handlers>({
  resolveImageSrc: (src) => src,
  onLinkClick: () => {},
});

/**
 * Renders markdown as React elements (no innerHTML). Platform specifics such as
 * file URLs and opening links come in through props, and reach the elements
 * through a context: the document's DOM stays the same until its text or
 * highlights change, so a mark can keep the focus and be measured later.
 */
export function Markdown({
  source,
  highlights = NO_HIGHLIGHTS,
  resolveImageSrc,
  onLinkClick,
}: MarkdownProps) {
  const tree = useMemo(() => markdownToHast(source), [source]);
  // Kept apart so changing a highlight doesn't re-run the whole pipeline.
  const marked = useMemo(
    () => applyHighlights(tree, source, highlights),
    [tree, source, highlights],
  );

  const rendered = useMemo(
    () =>
      toJsxRuntime(marked, {
        Fragment,
        jsx,
        jsxs,
        components: COMPONENTS,
      }),
    [marked],
  );

  return <HandlersContext value={{ resolveImageSrc, onLinkClick }}>{rendered}</HandlersContext>;
}

// Kept outside the component: a new function here would be a new element type to
// React, which replaces every link and image and the marks inside them.
const COMPONENTS = {
  // key: a new src gets a fresh load instead of keeping the last one's failure.
  img: (props: ComponentProps<"img">) => <MarkdownImage key={String(props.src)} {...props} />,
  a: MarkdownLink,
};

function MarkdownLink({ href, ...props }: ComponentProps<"a">) {
  const { onLinkClick } = use(HandlersContext);
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        if (href) onLinkClick(href);
      }}
    />
  );
}

/** An image that turns into a visible placeholder when its file can't be loaded. */
function MarkdownImage({ src, ...props }: ComponentProps<"img">) {
  const { resolveImageSrc } = use(HandlersContext);
  const [failed, setFailed] = useState(false);
  if (typeof src !== "string" || failed) return <MissingImage {...props} src={src} />;
  return <img {...props} src={resolveImageSrc(src)} onError={() => setFailed(true)} />;
}

/**
 * Says which image is missing, using the src as written in the markdown. Keeps the
 * data-source attributes so the placeholder still maps back to the source.
 */
export function MissingImage({ src, alt, ...props }: ComponentProps<"img">) {
  const name = typeof src === "string" ? decodeSrc(src) : "";
  const dataAttributes = Object.fromEntries(
    Object.entries(props).filter(([key]) => key.startsWith("data-")),
  );
  return (
    <span
      {...dataAttributes}
      className="missing-image"
      role="img"
      aria-label={`Image not found: ${alt || name}`}
    >
      <span className="missing-image-label">Image not found</span>
      {alt && <span>{alt}</span>}
      <code>{name}</code>
    </span>
  );
}

/** The renderer URL-encodes srcs; show "process states.png", not "process%20states.png". */
function decodeSrc(src: string): string {
  try {
    return decodeURIComponent(src);
  } catch {
    return src;
  }
}

import { serializeAnnotations } from "../annotations/format";
import { sidecarPath } from "../annotations/sidecar";
import { SCHEMA_VERSION, type Highlight, type HighlightColor } from "../annotations/types";
import { baseName } from "../fs/path";
import { CONTEXT_LENGTH } from "../selection/sourceSelection";

/** The folder the web demo opens. */
export const DEMO_ROOT = "/mdgloss-demo";

/** A sample highlight: the first place `quote` occurs in its document. */
interface SampleNote {
  quote: string;
  color: HighlightColor;
  comment?: string;
}

const NOTES: Record<string, SampleNote[]> = {
  "welcome.md": [
    {
      quote: "your files stay exactly as they were",
      color: "yellow",
      comment: "The main idea: notes live next to the file, never inside it.",
    },
    { quote: "A note next to it is a reading.", color: "purple" },
  ],
  "markdown-tour.md": [
    { quote: "A highlight can start in plain text and end **inside bold", color: "green" },
    {
      quote: "Markdown is intended to be as easy-to-read and easy-to-write as is feasible.",
      color: "pink",
      comment: "From the original Markdown syntax page.",
    },
  ],
  "lectures/scheduling.md": [
    {
      quote: "This is called the convoy effect.",
      color: "pink",
      comment: "Exam question last year: explain with a CPU-bound and an I/O-bound job.",
    },
    {
      quote: "It gives the lowest average waiting time",
      color: "yellow",
    },
    {
      quote: "A large quantum turns round robin back into first come, first served.",
      color: "green",
      comment: "Rule of thumb: 80% of bursts should be shorter than the quantum.",
    },
    { quote: "Ageing fixes this", color: "purple" },
  ],
  "lectures/memory.md": [
    {
      quote: "The translation lookaside buffer caches recent translations",
      color: "yellow",
      comment: "TLB hit ratio drives the effective access time.",
    },
    { quote: "Least recently used comes close", color: "green" },
    {
      quote: "the system spends its time moving pages in and out instead of running them",
      color: "pink",
    },
  ],
};

const markdown = import.meta.glob<string>("./samples/**/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

const CREATED = "2026-12-01T09:00:00.000Z";

/** The sample documents and their sidecars, keyed by path under DEMO_ROOT. */
export function sampleFiles(): Record<string, string> {
  const files: Record<string, string> = {};
  for (const [source, content] of Object.entries(markdown)) {
    const name = source.slice("./samples/".length);
    const path = `${DEMO_ROOT}/${name}`;
    files[path] = content;
    const notes = NOTES[name] ?? [];
    files[sidecarPath(path)] = serializeAnnotations({
      schemaVersion: SCHEMA_VERSION,
      file: baseName(path),
      highlights: notes.map((note, i) => sampleHighlight(content, note, `h_sample${i}`)),
    });
  }
  return files;
}

function sampleHighlight(content: string, note: SampleNote, id: string): Highlight {
  const start = content.indexOf(note.quote);
  if (start === -1) throw new Error(`Sample quote not found: "${note.quote}"`);
  const end = start + note.quote.length;
  return {
    id,
    quote: note.quote,
    prefix: content.slice(Math.max(0, start - CONTEXT_LENGTH), start),
    suffix: content.slice(end, end + CONTEXT_LENGTH),
    offset: start,
    color: note.color,
    comment: note.comment ?? null,
    status: "anchored",
    created: CREATED,
    updated: CREATED,
  };
}

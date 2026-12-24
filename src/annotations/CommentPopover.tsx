import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { MOD_KEY } from "@/lib/keys";

/** Something on screen to sit next to: a highlight's <mark> or a selection's Range. */
export type Anchor = HTMLElement | Range;

interface CommentPopoverProps {
  /** Measured on every frame, so the popover follows its text while the reader scrolls. */
  anchor: Anchor;
  /** The saved comment, if there is one. */
  comment: string | null;
  /** The trimmed text, or null when it's empty. Called on Ctrl/Cmd+Enter, Save, and outside click. */
  onSave: (comment: string | null) => void;
  /** Called on Esc or Cancel: the draft is dropped. */
  onCancel: () => void;
  /** Called after it closed, unless a click elsewhere closed it: that click has the focus. */
  onReturnFocus: () => void;
}

/**
 * Edits one highlight's comment (docs/DESIGN.md section 8). The draft stays here
 * until the popover closes, so a comment is one save, not one per keystroke.
 */
export function CommentPopover({
  anchor,
  comment,
  onSave,
  onCancel,
  onReturnFocus,
}: CommentPopoverProps) {
  const [draft, setDraft] = useState(comment ?? "");
  const virtualRef = useRef(anchor);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const discard = useRef(false);
  const closed = useRef(false);
  const clickedElsewhere = useRef(false);

  function close() {
    if (closed.current) return;
    closed.current = true;
    if (discard.current) onCancel();
    else onSave(draft.trim() || null);
  }

  function handleCancel() {
    discard.current = true;
    close();
  }

  return (
    <Popover open onOpenChange={(open) => !open && close()}>
      <PopoverAnchor virtualRef={virtualRef} />
      <PopoverContent
        side="bottom"
        sideOffset={8}
        hideWhenDetached
        className="w-80 gap-2.5 rounded-md p-3"
        onOpenAutoFocus={(event) => {
          // Put the caret after an existing comment, not before it.
          event.preventDefault();
          const textarea = textareaRef.current;
          textarea?.focus();
          textarea?.setSelectionRange(textarea.value.length, textarea.value.length);
        }}
        onEscapeKeyDown={() => {
          discard.current = true;
        }}
        onInteractOutside={() => {
          clickedElsewhere.current = true;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!clickedElsewhere.current) onReturnFocus();
        }}
      >
        <label htmlFor="comment" className="text-xs font-medium text-foreground">
          Comment
        </label>
        <Textarea
          id="comment"
          ref={textareaRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              close();
            }
          }}
          placeholder="Why does this matter?"
          className="max-h-60 min-h-20"
        />
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <KbdGroup>
              <Kbd>{MOD_KEY}</Kbd>
              <Kbd>Enter</Kbd>
            </KbdGroup>
            <span>to save</span>
          </p>
          <div className="flex items-center gap-1.5">
            <Button type="button" variant="ghost" size="xs" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="button" size="xs" onClick={close}>
              Save
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Moves the keyboard to the reader's scroll area, so Page Down, Space and the
 * arrows scroll the document. The reader is where focus rests by default, so it
 * shows its focus ring only when reached with Tab, not when the app puts it there.
 */
export function focusReader(reader: HTMLElement | null) {
  if (!reader) return;
  reader.dataset.quietFocus = "";
  const onBlur = () => {
    // The whole window lost focus: the reader still has it when the window is back.
    if (document.activeElement === reader) return;
    delete reader.dataset.quietFocus;
    reader.removeEventListener("blur", onBlur);
  };
  reader.addEventListener("blur", onBlur);
  reader.focus({ preventScroll: true });
}

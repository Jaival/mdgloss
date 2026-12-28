import { expect, test, type Locator, type Page } from "@playwright/test";

/** Drags the mouse across `text`, the way a reader selects it. */
async function selectText(page: Page, block: Locator, text: string) {
  const box = await block.evaluate((element, text) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const start = node.textContent?.indexOf(text) ?? -1;
      if (start === -1) continue;
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + text.length);
      const rects = range.getClientRects();
      const first = rects[0];
      const last = rects[rects.length - 1];
      return {
        x1: first.left + 1,
        y1: first.top + first.height / 2,
        x2: last.right - 1,
        y2: last.top + last.height / 2,
      };
    }
    return null;
  }, text);
  if (!box) throw new Error(`Text not found: ${text}`);
  await page.mouse.move(box.x1, box.y1);
  await page.mouse.down();
  await page.mouse.move(box.x2, box.y2, { steps: 5 });
  await page.mouse.up();
}

const reader = (page: Page) => page.locator("article.markdown-body");
const marks = (page: Page) => reader(page).locator("mark[data-highlight]");

async function openSample(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  // The margin shows at a reader width of 56rem and more.
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/");
});

test("opens the sample folder with its pre-made highlights", async ({ page }) => {
  await expect(page.getByRole("button", { name: "welcome.md", exact: true })).toBeVisible();
  await expect(page.getByText("Nothing open.")).toBeHidden();

  await openSample(page, "welcome.md");
  await expect(reader(page).getByRole("heading", { name: "Welcome to mdgloss" })).toBeVisible();
  await expect(marks(page)).toHaveCount(2);
  await expect(marks(page).first()).toHaveText("your files stay exactly as they were");
  await expect(
    page.getByText("The main idea: notes live next to the file, never inside it."),
  ).toBeVisible();
});

test("opens a document in a subfolder", async ({ page }) => {
  await openSample(page, "scheduling.md");
  await expect(reader(page).getByRole("heading", { name: "CPU scheduling" })).toBeVisible();
  await expect(marks(page)).toHaveCount(4);
});

test("highlights a selection, and keeps it after a reload", async ({ page }) => {
  await openSample(page, "welcome.md");
  await expect(marks(page)).toHaveCount(2);

  const paragraph = reader(page).getByText("This is the web demo.");
  await selectText(page, paragraph, "a folder of sample documents");
  const toolbar = page.getByRole("toolbar", { name: "Highlight selection" });
  await expect(toolbar).toBeVisible();
  await toolbar.getByRole("button", { name: "Green" }).click();

  await expect(toolbar).toBeHidden();
  await expect(marks(page)).toHaveCount(3);
  const added = marks(page).filter({ hasText: "a folder of sample documents" });
  await expect(added).toHaveCount(1);

  await page.reload();
  // The last open file comes back, with the new highlight.
  await expect(reader(page).getByRole("heading", { name: "Welcome to mdgloss" })).toBeVisible();
  await expect(marks(page)).toHaveCount(3);
  await expect(marks(page).filter({ hasText: "a folder of sample documents" })).toHaveCount(1);
});

test("changes and deletes a highlight, and keeps that after a reload", async ({ page }) => {
  await openSample(page, "welcome.md");
  const premade = marks(page).filter({ hasText: "A note next to it is a reading." });
  await premade.click();
  const toolbar = page.getByRole("toolbar", { name: "Edit highlight" });
  await expect(toolbar.getByRole("button", { name: "Purple" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await toolbar.getByRole("button", { name: "Delete highlight" }).click();
  await expect(marks(page)).toHaveCount(1);

  await page.reload();
  await expect(reader(page).getByRole("heading", { name: "Welcome to mdgloss" })).toBeVisible();
  await expect(marks(page)).toHaveCount(1);
});

test("comments on a selection, and keeps the comment after a reload", async ({ page }) => {
  await openSample(page, "memory.md");
  await expect(marks(page)).toHaveCount(3);

  await selectText(page, reader(page).getByText("When a process touches"), "raises a page fault");
  await page
    .getByRole("toolbar", { name: "Highlight selection" })
    .getByRole("button", { name: "Comment" })
    .click();
  await page.getByLabel("Comment").fill("Minor fault vs major fault: is the page on disk?");
  await page.getByLabel("Comment").press("ControlOrMeta+Enter");
  await expect(marks(page)).toHaveCount(4);
  const margin = page.getByRole("complementary", { name: "Margin notes" });
  await expect(margin.getByText("Minor fault vs major fault: is the page on disk?")).toBeVisible();

  await page.reload();
  await expect(marks(page)).toHaveCount(4);
  await expect(margin.getByText("Minor fault vs major fault: is the page on disk?")).toBeVisible();
});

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
  await page
    .getByRole("textbox", { name: "Comment" })
    .fill("Minor fault vs major fault: is the page on disk?");
  await page.getByRole("textbox", { name: "Comment" }).press("ControlOrMeta+Enter");
  await expect(marks(page)).toHaveCount(4);
  const margin = page.getByRole("complementary", { name: "Comments" });
  await expect(margin.getByText("Minor fault vs major fault: is the page on disk?")).toBeVisible();

  await page.reload();
  await expect(marks(page)).toHaveCount(4);
  await expect(margin.getByText("Minor fault vs major fault: is the page on disk?")).toBeVisible();
});

test.describe("Gloss Rail", () => {
  const region = (page: Page) => page.getByRole("region", { name: "Document" });
  const scrollTop = (page: Page) => region(page).evaluate((el) => el.scrollTop);
  const rail = (page: Page) => page.getByRole("navigation", { name: "Primary rail" });

  test.beforeEach(async ({ page }) => {
    // Short enough that every sample scrolls.
    await page.setViewportSize({ width: 1400, height: 500 });
  });

  test("scrolls with the keyboard as soon as a file opens", async ({ page }) => {
    await openSample(page, "scheduling.md");
    await expect(marks(page)).toHaveCount(4);
    await expect(region(page)).toBeFocused();
    await page.keyboard.press("PageDown");
    await expect.poll(() => scrollTop(page)).toBeGreaterThan(100);
  });

  test("gives the keyboard to the document after a jump from the palette", async ({ page }) => {
    await openSample(page, "scheduling.md");
    await rail(page).getByRole("button", { name: "Jump to a heading, file or highlight" }).click();
    await page.getByRole("option").first().click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(region(page)).toBeFocused();
  });

  test("opens the highlights list with N outside focus mode", async ({ page }) => {
    await openSample(page, "scheduling.md");
    await expect(marks(page)).toHaveCount(4);
    await page.keyboard.press("n");
    await expect(page.getByRole("dialog", { name: "Highlights" })).toBeVisible();
  });

  test("clears a colour filter from the rail, and drops it in focus mode", async ({ page }) => {
    await openSample(page, "scheduling.md");
    const dimmed = reader(page).locator("mark[data-dimmed]");
    await page
      .getByRole("group", { name: "Filter highlights" })
      .getByRole("button", { name: /^Yellow/ })
      .click();
    await expect(dimmed).not.toHaveCount(0);

    await page.keyboard.press("ControlOrMeta+.");
    await expect(page.getByRole("button", { name: "Exit focus mode" })).toBeVisible();
    await expect(dimmed).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(dimmed).not.toHaveCount(0);

    await page.keyboard.press("End");
    await rail(page).getByRole("button", { name: "Clear filter: Yellow" }).click();
    await expect(dimmed).toHaveCount(0);
    await expect(region(page)).toBeFocused();
  });

  test("gives every spine tick a target that can be clicked", async ({ page }) => {
    await openSample(page, "scheduling.md");
    const targets = page
      .getByRole("group", { name: "Highlights in this document" })
      .getByRole("button");
    await expect(targets).not.toHaveCount(0);
    for (const target of await targets.all()) {
      const box = (await target.boundingBox())!;
      expect(Math.round(box.width)).toBeGreaterThanOrEqual(24);
      expect(Math.round(box.height)).toBeGreaterThanOrEqual(24);
      // Fails when another target covers this one's centre.
      await target.click({ trial: true });
    }
  });

  test("keeps the close button in view while the settings scroll", async ({ page }) => {
    await rail(page).getByRole("button", { name: "Settings" }).click();
    const dialog = page.getByRole("dialog", { name: "Settings" });
    await dialog.getByRole("radio").last().scrollIntoViewIfNeeded();
    await expect(dialog.getByRole("button", { name: "Close" })).toBeInViewport();
  });

  test("links a comment and its highlight, from either side", async ({ page }) => {
    await openSample(page, "scheduling.md");
    const mark = marks(page).filter({ hasText: "This is called the convoy effect." });
    const note = page
      .getByRole("complementary", { name: "Comments" })
      .getByRole("button", { name: /^Exam question last year/ });
    await mark.hover();
    await expect(mark).toHaveAttribute("data-linked", "");
    await note.hover();
    await expect(mark).toHaveAttribute("data-linked", "");
    await region(page).getByRole("heading", { name: "CPU scheduling" }).hover();
    await expect(mark).not.toHaveAttribute("data-linked");
  });

  test("reaches a highlight with Tab, and comes back to it from the toolbar", async ({ page }) => {
    await openSample(page, "scheduling.md");
    await expect(region(page)).toBeFocused();
    const mark = marks(page).first();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      if (await mark.evaluate((el) => el === document.activeElement)) break;
    }
    await expect(mark).toBeFocused();

    await page.keyboard.press("Enter");
    const toolbar = page.getByRole("toolbar", { name: "Edit highlight" });
    await expect(toolbar.locator("[aria-pressed=true]").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(toolbar).toBeHidden();
    await expect(mark).toBeFocused();

    await page.keyboard.press("Enter");
    await page.keyboard.press("3");
    await expect(mark).toHaveClass(/highlight-pink/);
    await expect(mark).toBeFocused();
  });

  test("keeps the text marked while a comment is written on it", async ({ page }) => {
    await openSample(page, "scheduling.md");
    const commenting = () =>
      page.evaluate(() =>
        [...(CSS.highlights.get("commenting") ?? [])].map((range) => (range as Range).toString()),
      );
    await selectText(page, reader(page).getByText("The scheduler decides"), "ready process");
    await page.keyboard.press("c");
    await expect(page.getByRole("textbox", { name: "Comment" })).toBeFocused();
    expect(await commenting()).toEqual(["ready process"]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("textbox", { name: "Comment" })).toBeHidden();
    expect(await commenting()).toEqual([]);
    await expect(region(page)).toBeFocused();
  });

  test("gives the keyboard back after a delete, and undoes it after the bar is gone", async ({
    page,
  }) => {
    await openSample(page, "scheduling.md");
    await expect(marks(page)).toHaveCount(4);
    await page.clock.install();
    await marks(page).first().click();
    await page.keyboard.press("Delete");
    await expect(marks(page)).toHaveCount(3);
    await expect(region(page)).toBeFocused();

    const undo = page.getByRole("button", { name: /^Undo/ });
    await expect(undo).toBeVisible();
    await page.clock.fastForward(9000);
    await expect(undo).toBeHidden();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(marks(page)).toHaveCount(4);
  });

  test("gives the keyboard back after a delete in the margin", async ({ page }) => {
    await openSample(page, "scheduling.md");
    await page
      .getByRole("complementary", { name: "Comments" })
      .getByRole("button", { name: "Highlight actions" })
      .first()
      .click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await expect(marks(page)).toHaveCount(3);
    await expect(region(page)).toBeFocused();
  });

  test("opens the sidebar over the text in a narrow window", async ({ page }) => {
    await openSample(page, "scheduling.md");
    const sidebar = page.getByRole("complementary", { name: "Files" });
    await expect(sidebar).toBeVisible();
    await page.setViewportSize({ width: 760, height: 500 });
    await expect(sidebar).toBeHidden();

    await rail(page).getByRole("button", { name: "Sections" }).click();
    const sheet = page.getByRole("dialog", { name: "Navigation" });
    await expect(sheet).toBeVisible();
    // The reader's keys wait until the sheet is closed.
    await page.keyboard.press("n");
    await page.keyboard.press("ControlOrMeta+.");
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await expect(sheet).toBeVisible();
    await sheet.getByRole("button", { name: /Priority scheduling/ }).click();
    await expect(sheet).toBeHidden();
    await expect.poll(() => scrollTop(page)).toBeGreaterThan(100);
    await expect(region(page)).toBeFocused();

    await page.setViewportSize({ width: 1400, height: 500 });
    await expect(page.getByRole("complementary", { name: "Sections" })).toBeVisible();
  });

  test("indents nested files, and keeps a folder closed when the pane changes", async ({
    page,
  }) => {
    const files = page.getByRole("complementary", { name: "Files" });
    const folder = files.getByRole("button", { name: "lectures", exact: true });
    const nested = files.getByRole("button", { name: "memory.md", exact: true });
    const textLeft = (row: Locator) =>
      row.locator("span").evaluate((el) => el.getBoundingClientRect().left);
    expect(await textLeft(nested)).toBeGreaterThan(await textLeft(folder));

    await folder.click();
    await expect(nested).toBeHidden();
    await rail(page).getByRole("button", { name: "Sections" }).click();
    await rail(page).getByRole("button", { name: "Files" }).click();
    await expect(folder).toBeVisible();
    await expect(nested).toBeHidden();
  });

  test("keeps the text clear of the pills in focus mode", async ({ page }) => {
    await openSample(page, "scheduling.md");
    await page.keyboard.press("ControlOrMeta+.");
    const pill = page.getByRole("button", { name: "scheduling.md: open the command palette" });
    const pillBox = (await pill.boundingBox())!;

    await page.keyboard.press("ControlOrMeta+k");
    await page.getByRole("option", { name: "Round robin", exact: true }).click();
    await expect.poll(() => scrollTop(page)).toBeGreaterThan(100);
    const heading = (await reader(page)
      .getByRole("heading", { name: "Round robin" })
      .boundingBox())!;
    expect(heading.y).toBeGreaterThanOrEqual(pillBox.y + pillBox.height);
  });

  test("comes back from focus mode to the start of the document", async ({ page }) => {
    await openSample(page, "scheduling.md");
    await page.keyboard.press("ControlOrMeta+.");
    await expect(page.getByRole("button", { name: "Exit focus mode" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(rail(page)).toBeVisible();
    expect(await scrollTop(page)).toBe(0);
  });

  test("changes the text size, keeps the reading place and remembers the size", async ({
    page,
  }) => {
    const paragraph = reader(page).locator("p").first();
    const heading = reader(page).getByRole("heading", { name: "Shortest job first" });
    const pick = async (query: string) => {
      await page.keyboard.press("ControlOrMeta+k");
      await page.keyboard.type(query);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog")).toBeHidden();
    };
    await openSample(page, "scheduling.md");
    await expect(paragraph).toHaveCSS("font-size", "17px");
    await pick("shortest job");
    await expect.poll(() => scrollTop(page)).toBeGreaterThan(100);
    const before = (await heading.boundingBox())!;

    await pick("text size large");
    await expect(paragraph).toHaveCSS("font-size", "19px");
    const after = (await heading.boundingBox())!;
    expect(Math.abs(after.y - before.y)).toBeLessThan(4);

    await rail(page).getByRole("button", { name: "Settings" }).click();
    const sizes = page.getByRole("dialog").getByRole("radiogroup", { name: "Text size" });
    await expect(sizes.getByRole("radio", { name: "Large" })).toBeChecked();
    await sizes.getByRole("radio", { name: "Small" }).click();
    await expect(paragraph).toHaveCSS("font-size", "15px");

    await page.reload();
    await openSample(page, "scheduling.md");
    await expect(paragraph).toHaveCSS("font-size", "15px");
  });

  test("goes to a highlight from its tick in focus mode", async ({ page }) => {
    await openSample(page, "scheduling.md");
    await expect(marks(page)).toHaveCount(4);
    await page.keyboard.press("ControlOrMeta+.");
    const ticks = page
      .getByRole("group", { name: "Highlights in this document" })
      .getByRole("button");
    await expect(ticks).not.toHaveCount(0);
    for (const tick of await ticks.all()) await tick.click({ trial: true });
    await ticks.last().click();
    await expect(marks(page).last()).toBeInViewport();
    await expect(region(page)).toBeFocused();
  });
});

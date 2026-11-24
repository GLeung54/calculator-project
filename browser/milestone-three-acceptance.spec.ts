import { expect, test, type Page } from "@playwright/test";

const entry = (page: Page) => page.getByRole("textbox", { name: "Expression" });
const answer = (page: Page) => page.getByRole("textbox", { name: "Result" });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const feedback = (page: Page) =>
  page.getByRole("alert").or(page.getByRole("status"));

function selection(page: Page) {
  return entry(page).evaluate((field: HTMLInputElement) => [
    field.selectionStart,
    field.selectionEnd,
  ]);
}

async function evaluate(page: Page, expression: string) {
  await page.keyboard.type(expression);
  await page.keyboard.press("Enter");
}

async function paste(page: Page, text: string) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate((value) => navigator.clipboard.writeText(value), text);
  await page.keyboard.press("ControlOrMeta+v");
}

async function store(page: Page, expression: string) {
  await evaluate(page, expression);
  await button(page, "Store").click();
  await button(page, "Clear").click();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

for (const [format, text] of [
  ["tab-separated cells", "12\t34"],
  ["numbers on separate lines", "12\n34"],
  ["a grouped number", "1,234"],
]) {
  test(`AC-59 rejects ${format} and retains the selection for correction`, async ({
    page,
  }) => {
    await page.keyboard.type("10+9");
    await page.keyboard.press("Shift+ArrowLeft");
    expect(await selection(page)).toEqual([3, 4]);
    await paste(page, text);
    expect.soft(await entry(page).inputValue()).toBe("10+9");
    expect.soft(await selection(page)).toEqual([3, 4]);
    await expect
      .soft(
        feedback(page).filter({
          hasText: /(?:plain|single|one).*(?:value|expression)/i,
        }),
      )
      .toBeVisible({ timeout: 1500 });
    await paste(page, "1234");
    await expect(entry(page)).toHaveValue("10+1234", { timeout: 1500 });
    await expect(page.getByRole("alert")).toBeEmpty();
    await page.keyboard.press("Enter");
    await expect(answer(page)).toHaveValue("1244");
  });
}

test("AC-59 accepts a plain replacement and preserves the comma in a root expression", async ({
  page,
}) => {
  await page.keyboard.type("10+9");
  await page.keyboard.press("Shift+ArrowLeft");
  await paste(page, "1234");
  await expect(entry(page)).toHaveValue("10+1234");
  await page.keyboard.press("Enter");
  await expect(answer(page)).toHaveValue("1244");
  await button(page, "Clear").click();
  await paste(page, "root(27, 3)");
  await expect(entry(page)).toHaveValue("root(27, 3)");
  await page.keyboard.press("Enter");
  await expect(answer(page)).toHaveValue("3");
});

test("AC-60 reports a denied clipboard write and preserves the calculation", async ({
  page,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate(async () => {
    await navigator.clipboard.writeText("before copy");
    navigator.clipboard.writeText = async () => {
      throw new DOMException("Clipboard write denied", "NotAllowedError");
    };
  });
  await evaluate(page, "2+3");
  await button(page, "Copy Answer").click();
  await expect(
    feedback(page).filter({
      hasText:
        /(?:could not|failed|denied|did not).*cop|cop.*(?:failed|denied|did not)/i,
    }),
  ).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "before copy",
  );
  await expect(answer(page)).toHaveValue("5");
  await expect(button(page, "Edit previous expression: 2+3")).toBeVisible();
  await answer(page).press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+c");
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("5");
});

test("AC-61 isolates memory between related tabs and resets a reloaded tab", async ({
  page,
}) => {
  await store(page, "6*7");
  const [duplicate] = await Promise.all([
    page.waitForEvent("popup"),
    page.evaluate(() => {
      window.open(location.href);
    }),
  ]);
  await duplicate.waitForLoadState();
  await button(duplicate, "Recall").click();
  await expect(entry(duplicate)).toHaveValue("");
  await store(duplicate, "3+4");
  await button(page, "Recall").click();
  await expect(entry(page)).toHaveValue("42");
  await button(duplicate, "Recall").click();
  await expect(entry(duplicate)).toHaveValue("7");
  await duplicate.reload();
  await button(duplicate, "Recall").click();
  await expect(entry(duplicate)).toHaveValue("");
  await button(page, "Clear").click();
  await button(page, "Recall").click();
  await expect(entry(page)).toHaveValue("42");
});

test.describe("touch viewport emulation", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 375, height: 667 },
  });

  test("AC-62 retains an editable error when switching to a landscape viewport", async ({
    page,
  }) => {
    for (const name of [
      "8",
      "Divide",
      "Open parenthesis",
      "3",
      "Subtract",
      "3",
      "Close parenthesis",
      "Equals",
    ]) {
      await button(page, name).tap();
    }
    const error = page.getByRole("alert");
    await expect(error).toContainText(/divide by zero/i);
    await page.setViewportSize({ width: 667, height: 375 });
    await expect(entry(page)).toHaveValue("8÷(3−3)");
    await expect(error).toContainText(/divide by zero/i);
    // Select the divisor digit without emulating the OS's touch-selection UI.
    await entry(page).evaluate((field: HTMLInputElement) =>
      field.setSelectionRange(5, 6),
    );
    await button(page, "1").tap();
    await expect(entry(page)).toHaveValue("8÷(3−1)");
    await button(page, "Equals").tap();
    await expect(answer(page)).toHaveValue("4");
    await expect(error).toBeEmpty();
  });
});

test("AC-63 Backspace edits the answer and browser Back follows history", async ({
  page,
}) => {
  await page.route("**/qa-previous-page", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Previous page</title>",
    }),
  );
  await page.goto("/qa-previous-page");
  await page.goto("/");
  const calculatorUrl = page.url();
  await evaluate(page, "1+2");
  await expect(answer(page)).toHaveValue("3");
  await page.goBack();
  await expect(page).toHaveTitle("Previous page");

  await page.goto("/");
  await evaluate(page, "1+2");
  await expect(answer(page)).toBeFocused();
  await page.keyboard.press("Backspace");
  await expect(entry(page)).toHaveValue("");
  await expect(page).toHaveURL(calculatorUrl);
});

test("AC-65 displays and copies zero without a minus sign", async ({
  page,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate(() => navigator.clipboard.writeText("before copy"));
  await evaluate(page, "-1e-99*0");
  await expect(answer(page)).toHaveValue("0");
  await answer(page).press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+c");
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("0");
});

test("AC-66 replaces a selected power base and clears memory without changing it", async ({
  page,
}) => {
  await store(page, "1-3");
  await page.keyboard.type("3+9^2");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+ArrowLeft");
  await button(page, "Recall").click();
  const recalled = await entry(page).inputValue();
  expect(recalled).toMatch(/^3\+\(?−2\)?\^2$/);
  await button(page, "Clear Memory").click();
  await expect(entry(page)).toHaveValue(recalled);
  await button(page, "Equals").click();
  await expect(answer(page)).toHaveValue("7");
  await button(page, "Clear").click();
  await button(page, "Recall").click();
  await expect(entry(page)).toHaveValue("");
});

test("AC-67 retains working precision in three recalled operands", async ({
  page,
}) => {
  await store(page, "1/3");
  for (let index = 0; index < 3; index++) {
    if (index > 0) await button(page, "Add").click();
    await button(page, "Recall").click();
  }
  await expect(entry(page)).toHaveValue("3.333333e−1+3.333333e−1+3.333333e−1");
  await button(page, "Clear Memory").click();
  await button(page, "Equals").click();
  await expect(answer(page)).toHaveValue("1");
  await button(page, "Store").click();
  await page.getByRole("button", { name: /Edit previous expression/ }).click();
  await button(page, "Equals").click();
  await expect(answer(page)).toHaveValue("1");
});

test("AC-68 copies a recalled working value into a fresh tab with empty memory", async ({
  page,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await store(page, "1/3");
  await button(page, "Recall").click();
  await evaluate(page, "*3");
  await expect(answer(page)).toHaveValue("1");
  await button(page, "Copy Expression").click();
  await button(page, "Clear Memory").click();
  await button(page, "Clear").click();

  const fresh = await page.context().newPage();
  await fresh.goto(page.url());
  await button(fresh, "Recall").click();
  await expect(entry(fresh)).toHaveValue("");
  await entry(fresh).focus();
  await fresh.keyboard.press("ControlOrMeta+v");
  await expect(entry(fresh)).toHaveValue(/.+×3\s*$/);
  await fresh.keyboard.press("Enter");
  await expect(answer(fresh)).toHaveValue("1");
});

for (const [caseId, expression, copied] of [
  ["AC-71", "1/3", "3.333333e-1"],
  ["AC-72", "9.999999999999999e99", "9.999999e99"],
]) {
  test(`${caseId} copies the visible numeric answer as reusable plain text`, async ({
    page,
  }) => {
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await evaluate(page, expression);
    await button(page, "Copy Answer").click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(copied);
    await button(page, "Clear").click();
    await page.keyboard.press("ControlOrMeta+v");
    await page.keyboard.press("Enter");
    await expect(answer(page)).toHaveValue(copied.replace(/-/g, "−"));
  });
}

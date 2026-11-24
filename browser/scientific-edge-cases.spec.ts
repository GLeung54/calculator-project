import { expect, test, type Page } from "@playwright/test";

const entry = (page: Page) => page.getByRole("textbox", { name: "Expression" });
const result = (page: Page) => page.getByRole("textbox", { name: "Result" });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function calculate(page: Page, expression: string) {
  await page.keyboard.type(expression);
  await page.keyboard.press("Enter");
}

async function pasteText(page: Page, text: string) {
  await page.evaluate((value) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", value);
    document.activeElement?.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData,
      }),
    );
  }, text);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("REQ-06 and REQ-11 continue from a negative scientific result as a power base", async ({
  page,
}) => {
  await calculate(page, "-2e20");
  await expect(result(page)).toHaveValue("−2e20");
  await button(page, "Power").click();
  await page.keyboard.type("2");
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveValue("4e40");
});

test("REQ-11 decimal editing targets the mantissa of a scientific answer", async ({
  page,
}) => {
  await calculate(page, "2e20");
  await expect(result(page)).toHaveValue("2e20");
  await button(page, "Decimal point").click();
  await expect(entry(page)).toHaveValue("2.e20");
  expect(
    await entry(page).evaluate(
      (field: HTMLInputElement) => field.selectionStart,
    ),
  ).toBe(2);
  await page.keyboard.type("5");
  await expect(entry(page)).toHaveValue("2.5e20");
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveValue("2.5e20");
});

test("AC-56 blocks a third power even when the edit also exceeds the operation limit", async ({
  page,
}) => {
  const allowed = "1+".repeat(18) + "2^2^2";
  await page.keyboard.type(allowed);
  await expect(entry(page)).toHaveValue(allowed);
  const selection = () =>
    entry(page).evaluate((field: HTMLInputElement) => [
      field.selectionStart,
      field.selectionEnd,
    ]);
  const before = await selection();
  await button(page, "Power").click();
  await expect(entry(page)).toHaveValue(allowed);
  expect(await selection()).toEqual(before);
  await page.keyboard.press("^");
  await expect(entry(page)).toHaveValue(allowed);
  expect(await selection()).toEqual(before);
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveValue("34");
});

test("AC-55 rejects an unsupported paste over a scientific exponent and preserves its selection", async ({
  page,
}) => {
  await page.keyboard.type("1.5e-20+2^3");
  for (let index = 0; index < 4; index++)
    await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("Shift+ArrowLeft");
  await pasteText(page, "abc");
  await expect(entry(page)).toHaveValue("1.5e−20+2^3");
  await pasteText(page, "02");
  await expect(entry(page)).toHaveValue("1.5e−02+2^3");
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveValue("8.015");
});

test("AC-55 replaces a selected operand with a powered scientific literal only in entry mode", async ({
  page,
}) => {
  await calculate(page, "2^3");
  await pasteText(page, "(-2.5e1)^2");
  await expect(result(page)).toHaveValue("8");
  await expect(button(page, "Edit previous expression: 2^3")).toBeVisible();

  await button(page, "Clear").click();
  await page.keyboard.type("10*9");
  await page.keyboard.press("Shift+ArrowLeft");
  await pasteText(page, "(-2.5e1)^2");
  await expect(entry(page)).toHaveValue("10×(−2.5e1)^2");
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveValue("6250");
});

for (const [id, calculation, displayed, plainText] of [
  ["AC-53", "1-3.5", "−2.5", "-2.5"],
  ["AC-54", "1e-99", "1e−99", "1e-99"],
  ["AC-53 and AC-54", "-1e-99", "−1e−99", "-1e-99"],
]) {
  test(`${id} exports ${calculation} using keyboard-compatible syntax`, async ({
    page,
  }) => {
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await calculate(page, calculation);
    await expect(result(page)).toHaveValue(displayed);
    await result(page).press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    await button(page, "Clear").click();
    await page.keyboard.press("ControlOrMeta+v");
    await expect(entry(page)).toHaveValue(displayed);
    await page.keyboard.press("Enter");
    await expect(result(page)).toHaveValue(displayed);
    test.fail(
      true,
      "Native copy currently exports the display's Unicode minus signs.",
    );
    expect(copied).toBe(plainText);
  });
}

test("AC-57 copies an editable expression with grouping, powers, roots, and scientific notation", async ({
  page,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.keyboard.type("((2^3)^2+root(81,2))*1e-2");
  await entry(page).press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+c");
  await button(page, "Clear").click();
  await page.keyboard.press("ControlOrMeta+v");
  await expect(entry(page)).toHaveValue("((2^3)^2+root(81,2))×1e−2");
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveValue("0.73");
});

// AC-46 currently describes deleting the last character of the display.
test.fixme("AC-46 editing a scientific answer with Backspace keeps its exponent", async ({
  page,
}) => {
  await calculate(page, "1.25e20");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("3");
  await expect(entry(page)).toHaveValue("1.23e20");
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveValue("1.23e20");
});

test.fixme("AC-57 copies the completed expression independently from its answer", async ({
  page,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await calculate(page, "(2^5+root(27,3))*1e-2");
  await expect(result(page)).toHaveValue("0.35");
  await button(page, "Copy Expression").click();
  await button(page, "Clear").click();
  await page.keyboard.press("ControlOrMeta+v");
  await expect(entry(page)).toHaveValue(/root\(27,\s*3\)/);
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveValue("0.35");
});

test.fixme("AC-58 copies a continuation with its original working precision", async ({
  page,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await calculate(page, "1/3");
  await calculate(page, "*3");
  await expect(result(page)).toHaveValue("1");
  await button(page, "Copy Expression").click();
  await button(page, "Clear").click();
  await page.keyboard.press("ControlOrMeta+v");
  await expect(entry(page)).toHaveValue(/.+×3\s*$/);
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveValue("1");
});

test.fixme("REQ-12 exports a negative scientific power base with its grouping intact", async ({
  page,
}) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await calculate(page, "-2e20");
  await calculate(page, "^2");
  await expect(result(page)).toHaveValue("4e40");
  await button(page, "Copy Expression").click();
  await button(page, "Clear").click();
  await page.keyboard.press("ControlOrMeta+v");
  await expect(entry(page)).toHaveValue(/\^2\s*$/);
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveValue("4e40");
});

test.fixme("REQ-12 explains when copying exact carried precision would exceed the operation limit", async ({
  page,
}) => {
  await calculate(page, "1/3");
  await calculate(page, "*3" + "+0".repeat(19));
  await expect(result(page)).toHaveValue("1");
  await button(page, "Copy Expression").click();
  await expect(page.getByRole("alert")).toContainText(
    /copy.*(?:precision|limit)|(?:precision|limit).*copy/i,
  );
  await expect(button(page, "Copy Answer")).toBeEnabled();
  await expect(result(page)).toHaveValue("1");
});

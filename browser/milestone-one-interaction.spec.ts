import { expect, test, type Page } from "@playwright/test";

async function paste(page: Page, text: string) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate((value) => navigator.clipboard.writeText(value), text);
  await page.keyboard.press("ControlOrMeta+v");
}

test("ignores letters while displaying typed operators as mathematical symbols", async ({
  page,
}) => {
  await page.goto("/");
  const entry = page.getByRole("textbox", { name: "Expression" });
  await page.keyboard.type("2a*6/3-1");
  await expect(entry).toHaveValue("2×6÷3−1");
  await entry.press("Shift+ArrowLeft");
  await page.keyboard.type("x");
  await expect(entry).toHaveValue("2×6÷3−1");
  await page.keyboard.type("2");
  await expect(entry).toHaveValue("2×6÷3−2");
  await entry.press("Enter");
  await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue("2");
  await expect(
    page.getByRole("button", { name: /Edit previous expression/ }),
  ).toHaveText("2×6÷3−2");
});

test("normalizes pasted operators and preserves the selection when rejecting invalid text", async ({
  page,
}) => {
  await page.goto("/");
  const entry = page.getByRole("textbox", { name: "Expression" });
  await page.keyboard.type("12+34");
  await entry.press("Shift+ArrowLeft");
  await entry.press("Shift+ArrowLeft");
  await paste(page, "1apple3");
  await expect(entry).toHaveValue("12+34");
  await paste(page, "6*3/2-1");
  await expect(entry).toHaveValue("12+6×3÷2−1");
  await page.keyboard.type("+1");
  await expect(entry).toHaveValue("12+6×3÷2−1+1");
  await entry.press("Enter");
  await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue("21");
});

test("AC-41 preserves the answer until an operator starts a new calculation", async ({
  page,
}) => {
  await page.goto("/");
  const entry = page.getByRole("textbox", { name: "Expression" });
  const result = page.getByRole("textbox", { name: "Result" });
  const previous = page.getByRole("button", {
    name: /Edit previous expression/,
  });
  await entry.pressSequentially("1+2");
  await entry.press("Enter");
  await page.getByRole("button", { name: "9", exact: true }).click();
  await page.keyboard.type("8");
  await paste(page, "99");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Equals" }).click();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Store" })).toBeFocused();
  await expect(previous).toHaveText("1+2");
  await expect(result).toHaveValue("3");

  await page.getByRole("button", { name: "Add" }).click();
  await page.keyboard.type("3");
  await page.getByRole("button", { name: "Equals" }).click();
  await expect(previous).toHaveText("3+3");
  await expect(result).toHaveValue("6");
  await page.keyboard.type("*2");
  await page.keyboard.press("Enter");
  await expect(previous).toHaveText("6×2");
  await expect(result).toHaveValue("12");
});

test("AC-40 accepts a 512-character paste and recovers from a 513-character paste", async ({
  page,
}) => {
  await page.goto("/");
  const entry = page.getByRole("textbox", { name: "Expression" });
  const result = page.getByRole("textbox", { name: "Result" });
  const allowed = "1" + " ".repeat(509) + "+2";
  const excess = "1" + " ".repeat(510) + "+2";
  await entry.focus();
  await paste(page, allowed);
  await expect(entry).toHaveValue(allowed);
  await page.keyboard.press("Enter");
  await expect(result).toHaveValue("3");

  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await paste(page, excess);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toHaveText(/512 characters/i);
  await expect(entry).toHaveValue(excess);
  await entry.press("ArrowLeft");
  await entry.press("ArrowLeft");
  await entry.press("Backspace");
  await expect(entry).toHaveValue(allowed);
  await entry.press("Enter");
  await expect(result).toHaveValue("3");
});

test("REQ-03 keyboard activation keeps focus on a tabbed keypad button", async ({
  page,
}) => {
  await page.goto("/");
  const entry = page.getByRole("textbox", { name: "Expression" });
  await expect(entry).toBeFocused();
  for (const name of ["Store", "Recall", "Clear Memory"]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name, exact: true })).toBeFocused();
  }
  await page.keyboard.press("Tab");
  const remove = page.getByRole("button", { name: "Delete" });
  await expect(remove).toBeFocused();
  await page.keyboard.press("Tab");
  const clear = page.getByRole("button", { name: "Clear", exact: true });
  await expect(clear).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Power" })).toBeFocused();
  await page.keyboard.press("Tab");
  const root = page.getByRole("button", { name: "Root" });
  await expect(root).toBeFocused();
  await page.keyboard.press("Tab");
  const open = page.getByRole("button", { name: "Open parenthesis" });
  await expect(open).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(open).toBeFocused();
  await expect(entry).toHaveValue("(");
  await page.keyboard.press("Space");
  await expect(entry).toHaveValue("((");
  await page.keyboard.press("Shift+Tab");
  await expect(root).toBeFocused();
});

test("the final layout includes memory controls and places Equals beside the two bottom rows", async ({
  page,
}) => {
  await page.goto("/");
  for (const name of ["Store", "Recall", "Clear Memory"]) {
    const button = page.getByRole("button", { name, exact: true });
    await expect(button).toBeVisible();
    await expect(button).toBeEnabled();
  }
  const bounds = async (name: string) =>
    (await page.getByRole("button", { name, exact: true }).boundingBox())!;
  const equals = await bounds("Equals");
  const three = await bounds("3");
  const point = await bounds("Decimal point");
  expect(equals.x).toBeGreaterThan(three.x + three.width);
  expect(equals.y).toBe(three.y);
  expect(equals.y + equals.height).toBe(point.y + point.height);
  expect(equals.y + equals.height).toBeLessThan(720);
});

test("AC-46 erases an answer and resumes typing without refocusing the field", async ({
  page,
}) => {
  await page.goto("/");
  const entry = page.getByRole("textbox", { name: "Expression" });
  const result = page.getByRole("textbox", { name: "Result" });
  await entry.pressSequentially("1+2");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(entry).toBeFocused();
  await expect(entry).toHaveValue("");
  await page.keyboard.type("40+2");
  await page.keyboard.press("Enter");
  await expect(result).toHaveValue("42");
  await page.keyboard.press("Backspace");
  await expect(entry).toHaveValue("4");
  await expect(page.getByRole("status")).toBeEmpty();
  await page.keyboard.type("9");
  await page.keyboard.press("Enter");
  await expect(result).toHaveValue("49");
});

test.describe("320 CSS pixel touchscreen layout", () => {
  test.use({
    viewport: { width: 320, height: 680 },
    isMobile: true,
    hasTouch: true,
  });

  test("taps the keypad and edits a long expression without page overflow", async ({
    page,
  }) => {
    await page.goto("/");
    const entry = page.getByRole("textbox", { name: "Expression" });
    for (const key of [
      "2",
      "4",
      "Divide",
      "Open parenthesis",
      "2",
      "Add",
      "4",
      "Close parenthesis",
      "Equals",
    ]) {
      await page.getByRole("button", { name: key, exact: true }).tap();
    }
    await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue(
      "4",
    );
    await page.getByRole("button", { name: "Clear", exact: true }).tap();
    const long = Array(21).fill("1").join("+");
    await entry.fill(long);
    await entry.press("End");
    await page.getByRole("button", { name: "Delete" }).tap();
    await page.getByRole("button", { name: "2", exact: true }).tap();
    await expect(entry).toHaveValue(long.slice(0, -1) + "2");
    await page.getByRole("button", { name: "Equals" }).tap();
    await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue(
      "22",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  });
});

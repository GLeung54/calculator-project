import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const entry = (page: Page) => page.getByRole("textbox", { name: "Expression" });
const answer = (page: Page) => page.getByRole("textbox", { name: "Result" });

async function pressKeys(page: Page, names: string[]) {
  for (const name of names) await button(page, name).click();
}

for (const method of ["keypad", "keyboard"] as const) {
  test(`AC-49 evaluates the combined expression using the ${method}`, async ({
    page,
  }) => {
    await page.goto("/");
    await expect(button(page, "Root")).toHaveText("ʸ√x");
    if (method === "keypad") {
      await pressKeys(page, [
        "2",
        "Power",
        "5",
        "Add",
        "Root",
        "Radicand",
        "2",
        "7",
      ]);
      await expect(entry(page)).toHaveValue("2^5+root(27, )");
      await pressKeys(page, ["Index", "3"]);
    } else {
      await page.keyboard.type("2^5+root(27, 3)");
    }
    await expect(entry(page)).toHaveValue("2^5+root(27, 3)");
    const notation = page.locator(".math-viewport");
    await expect(notation.locator("sup")).toHaveText("5");
    await expect(notation).toContainText("root(27, 3)");
    if (method === "keypad") await button(page, "Equals").click();
    else await page.keyboard.press("Enter");

    await expect(answer(page)).toHaveValue("35");
    const previous = button(page, "Edit previous expression: 2^5+root(27, 3)");
    await expect(previous).toBeVisible();
    await expect(previous.locator("sup")).toHaveText("5");
    await expect(previous).toContainText("root(27, 3)");
    await expect(previous).not.toContainText(/[\^√]/);
    const previousBox = (await previous.boundingBox())!;
    expect(previousBox.y + previousBox.height).toBeLessThanOrEqual(
      (await answer(page).boundingBox())!.y,
    );
  });
}

test("AC-17 corrects an invalid root by replacing its index", async ({
  page,
}) => {
  await page.goto("/");
  await pressKeys(page, ["Root", "1", "6"]);
  await page.keyboard.press("Tab");
  await expect(entry(page)).toBeFocused();
  await page.keyboard.type("1");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toContainText(
    /whole-number root index/i,
  );
  await expect(entry(page)).toHaveValue("root(16, 1)");
  await pressKeys(page, ["Index", "2", "Equals"]);
  await expect(answer(page)).toHaveValue("4");
  await expect(page.getByRole("alert")).toBeEmpty();
});

for (const method of ["keypad", "mixed", "keyboard"] as const) {
  test(`AC-50 enters the radicand first using ${method} controls`, async ({
    page,
  }) => {
    await page.goto("/");
    if (method === "keypad") await pressKeys(page, ["8", "Root"]);
    else {
      await page.keyboard.type("8");
      if (method === "mixed") await button(page, "Root").click();
      else await page.keyboard.type("r");
    }

    await expect(entry(page)).toBeFocused();
    await expect(entry(page)).toHaveValue("root(8, )");
    if (method === "keypad") await pressKeys(page, ["3", "Equals"]);
    else {
      await page.keyboard.type("3");
      await page.keyboard.press("Enter");
    }
    await expect(answer(page)).toHaveValue("2");
    await expect(
      button(page, "Edit previous expression: root(8, 3)"),
    ).toBeVisible();
  });
}

test("AC-51 roots a grouped operand and continues the longer expression", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.type("2+(40+24)");
  await pressKeys(page, ["Root", "3", "Close parenthesis", "Add", "1"]);
  await expect(entry(page)).toHaveValue("2+root((40+24), 3)+1");
  await button(page, "Equals").click();
  await expect(answer(page)).toHaveValue("7");
});

test("AC-52 roots the last answer and recovers from an invalid index", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.type("4+4");
  await page.keyboard.press("Enter");
  await pressKeys(page, ["Root", "1", "Equals"]);
  await expect(page.getByRole("alert")).toContainText(
    /whole-number root index/i,
  );
  await expect(entry(page)).toHaveValue("root(8, 1)");
  await pressKeys(page, ["Index", "3", "Equals"]);
  await expect(answer(page)).toHaveValue("2");
  await expect(page.getByRole("alert")).toBeEmpty();
});

test("AC-56 blocks a third nested power from the keyboard and keypad", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.type("((2^2)^2)");
  await page.keyboard.type("^");
  await expect(entry(page)).toHaveValue("((2^2)^2)");
  await button(page, "Clear").click();
  await page.keyboard.type("2^2^2");
  await page.keyboard.type("^");
  await expect(entry(page)).toHaveValue("2^2^2");
  await button(page, "Power").click();
  await expect(entry(page)).toHaveValue("2^2^2");
  await entry(page).evaluate((field: HTMLInputElement) => {
    field.select();
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", "2^(2^(2^2))");
    field.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData,
      }),
    );
  });
  await expect(entry(page)).toHaveValue("2^2^2");
  expect(
    await entry(page).evaluate((field: HTMLInputElement) => [
      field.selectionStart,
      field.selectionEnd,
    ]),
  ).toEqual([0, 5]);
  await page.keyboard.press("Enter");
  await expect(answer(page)).toHaveValue("16");
  await expect(page.getByRole("alert")).toBeEmpty();
});

test("edits an exponent by clicking the printed notation and restores a formatted answer", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.type("2^5+1");
  const notation = page.locator(".math-viewport");
  const exponent = (await notation.locator("sup").boundingBox())!;
  const base = (await notation.locator('[data-math-start="0"]').boundingBox())!;
  expect(exponent.y + exponent.height).toBeLessThan(base.y + base.height);
  await page.mouse.click(
    exponent.x + exponent.width * 0.8,
    exponent.y + exponent.height / 2,
  );
  await page.keyboard.press("Backspace");
  await page.keyboard.type("3");
  await expect(entry(page)).toHaveValue("2^3+1");
  await page.keyboard.press("Enter");
  await expect(answer(page)).toHaveValue("9");
  await button(page, "Edit previous expression: 2^3+1").click();
  await expect(entry(page)).toBeFocused();
  await expect(notation.locator("sup")).toHaveText("3");
});

test("edits root function arguments and preserves their display after evaluation", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.type("root(81, 2)");
  await expect(entry(page)).toHaveValue("root(81, 2)");
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
  await button(page, "Radicand").click();
  await page.keyboard.type("64");
  await expect(entry(page)).toHaveValue("root(64, 2)");
  await page.keyboard.press("Enter");
  await expect(answer(page)).toHaveValue("8");
  await expect(
    button(page, "Edit previous expression: root(64, 2)"),
  ).toHaveText("root(64, 2)");
});

test("AC-22 and AC-23 type scientific notation, recover from a range error, and keep the notation usable", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.type("1E100");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toContainText("Input is out of range");
  await expect(entry(page)).toHaveValue("1e100");
  await entry(page).press("ControlOrMeta+a");
  await page.keyboard.type("1e-99");
  await page.keyboard.press("Enter");
  await expect(answer(page)).toHaveValue("1e−99");
  await page.keyboard.type("*2");
  await page.keyboard.press("Enter");
  await expect(answer(page)).toHaveValue("2e−99");
});

test("AC-43 and AC-44 continue from a precise answer and a negative power base", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.type("1/3");
  await page.keyboard.press("Enter");
  await expect(answer(page)).toHaveValue("3.333333e−1");
  await expect(page.getByRole("status")).toContainText("approximately");
  await pressKeys(page, ["Multiply", "3", "Equals"]);
  await expect(answer(page)).toHaveValue("1");

  await button(page, "Clear").click();
  await page.keyboard.type("1-3");
  await page.keyboard.press("Enter");
  await expect(answer(page)).toHaveValue("−2");
  await pressKeys(page, ["Power", "2", "Equals"]);
  await expect(answer(page)).toHaveValue("4");
  await expect(button(page, "Edit previous expression: −2^2")).toHaveText(
    "(−2)2",
  );
});

test("AC-22 enters a signed scientific exponent using the keypad", async ({
  page,
}) => {
  await page.goto("/");
  const exponent = button(page, "Scientific exponent");
  await expect(exponent).toBeDisabled();
  await pressKeys(page, ["1", "Scientific exponent", "Subtract", "9", "9"]);
  await expect(entry(page)).toHaveValue("1e−99");
  await expect(exponent).toBeDisabled();
  await button(page, "Equals").click();
  await expect(answer(page)).toHaveValue("1e−99");
  await expect(page.locator(".math-viewport")).toContainText("1 × 10");
  await expect(page.locator(".math-viewport sup")).toHaveText("−99");
});

import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("AC-08 corrects division by zero with the keypad and retries with Enter", async ({
  page,
}) => {
  const entry = page.getByRole("textbox", { name: "Expression" });
  const error = page.getByRole("alert");
  await entry.pressSequentially("8/(3-3)");
  await entry.press("Enter");
  await expect(error).toContainText(/divide by zero|division by zero/i);
  await expect(entry).toHaveValue("8÷(3−3)");
  await expect(entry).toBeEditable();

  await entry.press("ArrowLeft");
  await entry.press("Shift+ArrowLeft");
  await page.getByRole("button", { name: "1", exact: true }).click();
  await expect(entry).toHaveValue("8÷(3−1)");
  await expect(entry).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue("4");
  await expect(error).toBeEmpty();
});

test("AC-48 resumes keyboard entry at the caret after keypad clicks", async ({
  page,
}) => {
  const entry = page.getByRole("textbox", { name: "Expression" });
  const result = page.getByRole("textbox", { name: "Result" });
  await entry.pressSequentially("2+");
  await page.getByRole("button", { name: "3", exact: true }).click();
  await expect(entry).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(result).toHaveValue("5");

  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await entry.pressSequentially("12+34");
  await entry.press("Shift+ArrowLeft");
  await entry.press("Shift+ArrowLeft");
  await page.getByRole("button", { name: "5", exact: true }).click();
  await expect(entry).toBeFocused();
  await page.keyboard.type("*2");
  await expect(entry).toHaveValue("12+5×2");
  await page.keyboard.press("Enter");
  await expect(result).toHaveValue("22");
});

test("AC-47 groups a result and restores a previous expression for editing", async ({
  page,
}) => {
  const entry = page.getByRole("textbox", { name: "Expression" });
  const result = page.getByRole("textbox", { name: "Result" });
  await entry.pressSequentially("40+2");
  await entry.press("Enter");
  await page.getByRole("button", { name: "Close parenthesis" }).click();
  await expect(result).toHaveValue("42");
  await expect(
    page.getByRole("button", { name: "Edit previous expression: 40+2" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open parenthesis" }).click();
  await expect(entry).toHaveValue("(42");
  await page.keyboard.type("+3)");
  await page.keyboard.press("Enter");
  await expect(result).toHaveValue("45");

  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await entry.pressSequentially("1+2");
  await entry.press("Enter");
  await page
    .getByRole("button", { name: "Edit previous expression: 1+2" })
    .click();
  await expect(entry).toHaveValue("1+2");
  await expect(entry).toBeFocused();
  await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.type("4");
  await expect(entry).toHaveValue("1+4");
  await page.keyboard.press("Enter");
  await expect(result).toHaveValue("5");
});

for (const [answer, editable, expected] of [
  ["42", "42.", "42.5"],
  ["4.2", "4.2", "4.25"],
]) {
  test(`AC-47 extends result ${answer} with the decimal point`, async ({
    page,
  }) => {
    const entry = page.getByRole("textbox", { name: "Expression" });
    await entry.pressSequentially(answer);
    await entry.press("Enter");
    await page.getByRole("button", { name: "Decimal point" }).click();
    await expect(entry).toHaveValue(editable);
    await page.keyboard.type("5");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue(
      expected,
    );
  });
}

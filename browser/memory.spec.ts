import { expect, test, type Page } from "@playwright/test";

const key = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const entry = (page: Page) => page.getByRole("textbox", { name: "Expression" });
const answer = (page: Page) => page.getByRole("textbox", { name: "Result" });
const memory = (page: Page) =>
  page.getByRole("group", { name: "Calculator memory" });

async function evaluate(page: Page, text: string) {
  await page.keyboard.type(text);
  await page.keyboard.press("Enter");
}

async function storeAndClear(page: Page, text: string) {
  await evaluate(page, text);
  await key(page, "Store").click();
  await key(page, "Clear").click();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("AC-25 stores an answer across Clear and recalls it into division", async ({
  page,
}) => {
  await storeAndClear(page, "6*7");
  await expect(
    memory(page).getByText("Memory set", { exact: true }),
  ).toBeVisible();
  await key(page, "Recall").click();
  await expect(entry(page)).toHaveValue("42");
  await evaluate(page, "/2");
  await expect(answer(page)).toHaveValue("21");
});

test("AC-26 recalls a negative value as a single power base", async ({
  page,
}) => {
  await storeAndClear(page, "1-3");
  await page.keyboard.type("3+");
  await key(page, "Recall").click();
  await evaluate(page, "^2");
  await expect(answer(page)).toHaveValue("7");
});

test("AC-27 overwrites memory with zero", async ({ page }) => {
  await storeAndClear(page, "42");
  await storeAndClear(page, "0");
  await expect(
    memory(page).getByText("Memory set", { exact: true }),
  ).toBeVisible();
  await key(page, "Recall").click();
  await expect(entry(page)).toHaveValue("0");
});

test("AC-28 keeps memory when Store is used after editing or after an error", async ({
  page,
}) => {
  await storeAndClear(page, "42");
  await evaluate(page, "6*7");
  await page.getByRole("button", { name: /Edit previous expression/ }).click();
  await page.keyboard.press("Backspace");
  await page.keyboard.type("3");
  await key(page, "Store").click();
  await expect(memory(page)).toContainText("Evaluate the current expression");
  await key(page, "Clear").click();
  await evaluate(page, "1/0");
  await key(page, "Store").click();
  await key(page, "Clear").click();
  await key(page, "Recall").click();
  await expect(entry(page)).toHaveValue("42");
});

test("AC-29 and AC-71 preserve working precision despite a compact answer", async ({
  page,
}) => {
  await evaluate(page, "1/3");
  await expect(answer(page)).toHaveValue("3.333333e−1");
  await key(page, "Store").click();
  await key(page, "Clear").click();
  await key(page, "Recall").click();
  await evaluate(page, "*3");
  await expect(answer(page)).toHaveValue("1");
});

test("AC-30 provides guidance for empty memory and invalid insertion points", async ({
  page,
}) => {
  await key(page, "Recall").click();
  await expect(memory(page)).toContainText("Memory is empty");
  await expect(entry(page)).toHaveValue("");
  await storeAndClear(page, "42");
  await page.keyboard.type("12");
  await key(page, "Recall").click();
  await expect(memory(page)).toContainText("where a value is expected");
  await expect(entry(page)).toHaveValue("12");
});

test("AC-31 clears memory explicitly and keeps it empty after reload", async ({
  page,
}) => {
  await storeAndClear(page, "42");
  await key(page, "Clear Memory").click();
  await expect(
    memory(page).getByText("Memory set", { exact: true }),
  ).toHaveCount(0);
  await key(page, "Recall").click();
  await expect(entry(page)).toHaveValue("");
  await storeAndClear(page, "7");
  await page.reload();
  await key(page, "Recall").click();
  await expect(memory(page)).toContainText("Memory is empty");
});

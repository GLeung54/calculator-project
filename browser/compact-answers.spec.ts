import { expect, test, type Page } from "@playwright/test";

async function evaluate(page: Page, text: string) {
  await page.keyboard.type(text);
  await page.keyboard.press("Enter");
}

const answer = (page: Page) => page.getByRole("textbox", { name: "Result" });
const notation = (page: Page) => page.locator(".answer-notation");

function fitBounds(page: Page) {
  return notation(page).evaluate((viewport) => {
    const view = viewport.getBoundingClientRect();
    const content = viewport
      .querySelector(".math-content")!
      .getBoundingClientRect();
    return {
      left: content.left - view.left,
      right: view.right - content.right,
    };
  });
}

for (const [calculation, visible, approximate] of [
  ["1.234567", "1.234567", false],
  ["1.2345678", "1.234568e0", true],
  ["1e-6", "0.000001", false],
  ["1e-7", "1e−7", false],
] as const) {
  test(`AC-69 formats ${calculation} at the six-place cutoff`, async ({
    page,
  }) => {
    await page.goto("/");
    await evaluate(page, calculation);
    await expect(answer(page)).toHaveValue(visible);
    if (approximate) {
      await expect(notation(page)).toContainText("≈");
      await expect(page.getByRole("status")).toContainText("approximately");
    } else {
      await expect(page.getByRole("status")).not.toContainText("approximately");
    }
  });
}

for (const [calculation, visible, exponent] of [
  ["1234567890123456", "1.234568e15", "15"],
  ["-9.87654321e-99", "−9.876543e−99", "−99"],
]) {
  test(`AC-70 keeps ${calculation} fully visible at 320 px and on resize`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto("/");
    await evaluate(page, calculation);
    await expect(answer(page)).toHaveValue(visible);
    await expect(notation(page).locator("sup")).toHaveText(exponent);
    await expect(notation(page)).toContainText(visible.split("e")[0]);
    await expect(page.getByRole("status")).toContainText(
      `approximately ${visible.split("e")[0]} times ten to the power of ${exponent}`,
    );

    for (const width of [320, 768, 320]) {
      await page.setViewportSize({ width, height: 680 });
      await expect
        .poll(async () => {
          const bounds = await fitBounds(page);
          return Math.min(bounds.left, bounds.right);
        })
        .toBeGreaterThanOrEqual(0);
      await expect(answer(page)).toHaveValue(visible);
    }
  });
}

test("AC-72 rounds the highest representable exponent inward", async ({
  page,
}) => {
  await page.goto("/");
  await evaluate(page, "9.999999999999999e99");
  await expect(answer(page)).toHaveValue("9.999999e99");
  await expect(notation(page).locator("sup")).toHaveText("99");
  await expect(page.getByRole("status")).toContainText(
    "approximately 9.999999",
  );
});

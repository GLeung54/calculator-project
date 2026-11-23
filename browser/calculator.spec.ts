import { expect, test } from "@playwright/test";

test("AC-01 keypad grouped division moves the expression above its result", async ({
  page,
}) => {
  await page.goto("/");
  const expression = page.getByRole("textbox", { name: "Expression" });
  for (const key of [
    "2",
    "4",
    "Divide",
    "Open parenthesis",
    "2",
    "Add",
    "4",
    "Close parenthesis",
  ]) {
    await page.getByRole("button", { name: key, exact: true }).click();
  }
  await expect(expression).toHaveValue("24÷(2+4)");
  await page.getByRole("button", { name: "Equals" }).click();
  const result = page.getByRole("textbox", { name: "Result" });
  const previous = page.getByRole("button", {
    name: /Edit previous expression/,
  });
  await expect(result).toHaveValue("4");
  await expect(previous).toHaveText("24÷(2+4)");
  const previousBounds = await previous.boundingBox();
  const resultBounds = await result.boundingBox();
  expect(previousBounds!.y + previousBounds!.height).toBeLessThanOrEqual(
    resultBounds!.y,
  );
});

for (const submitKey of ["Enter", "="]) {
  test(`AC-04 keyboard entry starts on page load and submits with ${submitKey}`, async ({
    page,
  }) => {
    await page.goto("/");
    const expression = page.getByRole("textbox", { name: "Expression" });
    await expect(expression).toBeVisible();
    await page.keyboard.type("24 / (2 + 4)");
    await expect(expression).toHaveValue("24 ÷ (2 + 4)");
    await page.keyboard.press(submitKey);
    await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue(
      "4",
    );
    await expect(
      page.getByRole("button", { name: /Edit previous expression/ }),
    ).toHaveText("24 ÷ (2 + 4)");
  });
}

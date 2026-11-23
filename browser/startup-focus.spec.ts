import { expect, test } from "@playwright/test";

for (const focusPolicy of ["allowed", "blocked on load", "always blocked"]) {
  test(`accepts keyboard entry without a click with focus ${focusPolicy}`, async ({
    page,
  }) => {
    if (focusPolicy !== "allowed") {
      await page.addInitScript((allowOnKeyDown) => {
        // Emulate previews that decline programmatic focus.
        const focus = HTMLElement.prototype.focus;
        let allowFocus = false;
        if (allowOnKeyDown) {
          document.addEventListener(
            "keydown",
            () => {
              allowFocus = true;
            },
            { capture: true },
          );
        }
        HTMLElement.prototype.focus = function (options) {
          if (allowFocus) focus.call(this, options);
        };
      }, focusPolicy === "blocked on load");
    }

    await page.goto("/");
    const entry = page.getByRole("textbox", { name: "Expression" });
    await expect(entry).toBeVisible();
    if (focusPolicy === "allowed") {
      await expect(entry).toBeFocused();
    } else {
      await expect(entry).not.toBeFocused();
    }

    await page.keyboard.type("24/(2+5");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("4)");
    if (focusPolicy === "always blocked") {
      await expect(entry).not.toBeFocused();
    } else {
      await expect(entry).toBeFocused();
    }
    await expect(entry).toHaveValue("24÷(2+4)");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Result" })).toHaveValue(
      "4",
    );
  });
}

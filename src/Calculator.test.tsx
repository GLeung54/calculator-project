// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { Calculator } from "./Calculator";

afterEach(cleanup);

const entry = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Expression" });
const answer = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Result" });
const key = (name: string) => screen.getByRole("button", { name });
const error = () => screen.getByRole("alert").textContent;

it.each(["(2+3", "2+", "1.2.3"])(
  "AC-09 preserves invalid entry %s with syntax feedback",
  async (text) => {
    render(<Calculator />);
    await userEvent.setup().type(entry(), text + "{Enter}");
    expect(entry().value).toBe(text);
    expect(entry().readOnly).toBe(false);
    expect(error()).toMatch(/invalid expression/i);
  },
);

it("AC-10 edits with Backspace and keypad Delete and recovers from a missing parenthesis", async () => {
  const user = userEvent.setup();
  render(<Calculator />);
  await user.type(entry(), "12+34{Backspace}{Enter}");
  expect(answer().value).toBe("15");
  await user.click(key("Clear"));
  await user.type(entry(), "2*");
  for (const name of [
    "Open parenthesis",
    "6",
    "Subtract",
    "3",
    "Decimal point",
    "5",
    "Close parenthesis",
    "Delete",
    "Equals",
  ]) {
    await user.click(key(name));
  }
  expect(entry().value).toBe("2×(6−3.5");
  expect(error()).toMatch(/invalid expression/i);
  await user.click(key("Close parenthesis"));
  expect(error()).toBe("");
  await user.click(key("Equals"));
  expect(answer().value).toBe("5");
});

it("AC-11 clears answers and errors, and ignores blank evaluation", async () => {
  const user = userEvent.setup();
  render(<Calculator />);
  for (const expression of ["1+2", "8/0"]) {
    await user.type(entry(), expression + "{Enter}");
    await user.click(key("Clear"));
    await user.click(key("Equals"));
    expect(entry().value).toBe("");
    expect(error()).toBe("");
    expect(
      screen.queryByRole("button", { name: /edit previous expression/i }),
    ).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("");
  }
});

it("AC-46 erases the displayed answer with Delete or Backspace before editing", async () => {
  const user = userEvent.setup();
  render(<Calculator />);
  await user.type(entry(), "1+2{Enter}");
  await user.click(key("Delete"));
  expect(entry().value).toBe("");
  await user.type(entry(), "40+2{Enter}");
  await user.type(answer(), "{Backspace}");
  expect(entry().value).toBe("4");
  expect(screen.getByRole("status").textContent).toBe("");
  await user.type(entry(), "9{Enter}");
  expect(answer().value).toBe("49");
  await user.click(key("Clear"));
  await user.type(entry(), "1-3{Enter}");
  await user.click(key("Delete"));
  expect(entry().value).toBe("−");
  await user.type(entry(), "{Backspace}");
  expect(entry().value).toBe("");
});

it.each([
  [
    "AC-38",
    "1" + "+1".repeat(21),
    "1" + "+1".repeat(20),
    /20 operations/,
    "21",
  ],
  [
    "AC-39",
    "(".repeat(11) + "1+2" + ")".repeat(11),
    "(".repeat(10) + "1+2" + ")".repeat(10),
    /10 levels/,
    "3",
  ],
])(
  "%s preserves an over-limit expression and accepts the corrected entry",
  async (_, excess, corrected, message, display) => {
    const user = userEvent.setup();
    render(<Calculator />);
    entry().focus();
    await user.paste(excess);
    await user.keyboard("{Enter}");
    expect(entry().value).toBe(excess);
    expect(error()).toMatch(message);
    entry().select();
    await user.paste(corrected);
    expect(error()).toBe("");
    await user.keyboard("{Enter}");
    expect(answer().value).toBe(display);
  },
);

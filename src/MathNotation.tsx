import { Fragment, type ReactNode } from "react";
import type { CarriedOperand } from "./engine";
import type { Selection } from "./state";

export function hasMathNotation(text: string): boolean {
  return /\^|[\d.]e/.test(text);
}

type NotationProps = {
  text: string;
  selection?: Selection;
  carried?: readonly CarriedOperand[];
};

// Format partial input as well as completed expressions. Source offsets remain
// available for placing the native input's cursor and selection.
class Notation {
  private position = 0;

  constructor(
    private readonly text: string,
    private readonly selection?: Selection,
    private readonly carried?: readonly CarriedOperand[],
    private readonly offset = 0,
  ) {}

  render() {
    return this.sequence("", 0);
  }

  private get next() {
    return this.text[this.position] ?? "";
  }

  private leaf(start: number, end: number, content?: string) {
    const selected =
      this.selection &&
      start < this.selection.end &&
      end > this.selection.start;
    return (
      <span
        key={start}
        data-math-start={start + this.offset}
        data-math-end={end + this.offset}
        data-math-prefix={content === " × 10" ? "" : undefined}
        className={selected ? "math-selected" : undefined}
      >
        {content ?? this.text.slice(start, end)}
      </span>
    );
  }

  private take(content?: string) {
    const start = this.position++;
    return this.leaf(start, this.position, content);
  }

  private sequence(stops: string, depth: number): ReactNode[] {
    const nodes: ReactNode[] = [];
    while (this.next && !stops.includes(this.next)) {
      if (depth >= 32) {
        nodes.push(this.take());
      } else if (this.next === "^") {
        nodes.push(this.power(depth + 1));
      } else {
        nodes.push(this.primary(depth));
      }
    }
    return nodes;
  }

  private primary(depth: number): ReactNode {
    const start = this.position;
    const carried = this.carried?.find((operand) => operand.start === start);
    if (
      carried?.start === start &&
      this.next === "−" &&
      /^\s*\^/.test(this.text.slice(carried.end))
    ) {
      const operand = this.text.slice(start, carried.end);
      this.position = carried.end;
      return (
        <span key={start}>
          (
          {
            <MathNotation
              text={operand}
              selection={
                this.selection && {
                  start: this.selection.start - start,
                  end: this.selection.end - start,
                }
              }
              offset={start}
            />
          }
          )
        </span>
      );
    }

    const remaining = this.text.slice(start);
    const opening = /^(?:root\s*)?\(/.exec(remaining)?.[0];
    if (opening) {
      const open = Array.from(opening, () => this.take());
      const body = this.sequence(")", depth + 1);
      const close = this.text[this.position] === ")" ? this.take() : null;
      return (
        <Fragment key={start}>
          {open}
          {body}
          {close}
        </Fragment>
      );
    }

    const number = /^(\d+(?:\.\d*)?|\.\d+)(e[+−-]?\d*)?/.exec(remaining);
    if (number) {
      const [, mantissa, exponent] = number;
      const digits = Array.from(mantissa, () => this.take());
      if (!exponent) return <Fragment key={start}>{digits}</Fragment>;
      const separator = this.take(" × 10");
      const raised = Array.from(exponent.slice(1), () => this.take());
      return (
        <Fragment key={start}>
          {digits}
          {separator}
          <sup className="math-power">
            {raised.length ? raised : this.placeholder()}
          </sup>
        </Fragment>
      );
    }

    return this.take();
  }

  private power(depth: number): ReactNode {
    const start = this.position;
    const marker = this.take("");
    const exponent: ReactNode[] = [];
    while (this.next && /[\s+−-]/.test(this.next)) exponent.push(this.take());
    if (!this.next || /[),×÷*/^]/.test(this.next) || depth >= 32) {
      exponent.push(this.placeholder());
    } else {
      exponent.push(this.primary(depth));
      const spacing = /^\s*(?=\^)/.exec(this.text.slice(this.position))?.[0];
      if (spacing !== undefined) {
        exponent.push(...Array.from(spacing, () => this.take()));
        exponent.push(this.power(depth + 1));
      }
    }
    return (
      <sup className="math-power" key={start}>
        {marker}
        {exponent}
      </sup>
    );
  }

  private placeholder() {
    return (
      <span className="math-placeholder" key={`empty-${this.position}`}>
        {this.leaf(this.position, this.position, "□")}
      </span>
    );
  }
}

export function MathNotation({
  text,
  selection,
  carried,
  offset = 0,
}: NotationProps & { offset?: number }) {
  return (
    <span className="math-notation">
      {new Notation(text, selection, carried, offset).render()}
    </span>
  );
}

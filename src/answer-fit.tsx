import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { answerFormats } from "./answer-format";
import { MathNotation } from "./MathNotation";

export function useAnswerFit(
  referenceText: string | undefined,
  container: RefObject<HTMLDivElement | null>,
) {
  const formats = useMemo(
    () => (referenceText === undefined ? null : answerFormats(referenceText)),
    [referenceText],
  );
  const ordinary = useRef<HTMLSpanElement>(null);
  const scientific = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState({ ordinary: true, scale: 1 });

  useLayoutEffect(() => {
    const box = container.current;
    const sample = scientific.current;
    if (!formats || !box || !sample) return;

    function measure() {
      if (!box || !sample) return;
      const width = box.getBoundingClientRect().width;
      const available = Math.max(
        1,
        width * (1 - 8 / Math.max(8, box.clientWidth)),
      );
      const ordinaryFits =
        ordinary.current !== null &&
        ordinary.current.getBoundingClientRect().width <= available;
      const scale = Math.min(
        1,
        available / Math.max(1, sample.getBoundingClientRect().width),
      );
      setFit((last) =>
        last.ordinary === ordinaryFits && last.scale === scale
          ? last
          : { ordinary: ordinaryFits, scale },
      );
    }
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(sample);
    if (ordinary.current) observer.observe(ordinary.current);
    return () => observer.disconnect();
  }, [container, formats]);

  if (!formats) return null;
  const selected =
    fit.ordinary && formats.ordinary ? formats.ordinary : formats.scientific;
  return {
    format: selected,
    scale: selected === formats.scientific ? fit.scale : 1,
    samples: (
      <div className="answer-measure" aria-hidden="true">
        {formats.ordinary && (
          <span ref={ordinary}>{formats.ordinary.text}</span>
        )}
        <span ref={scientific}>
          {formats.scientific.approximate && "≈"}
          <MathNotation text={formats.scientific.text} />
        </span>
      </div>
    ),
  };
}

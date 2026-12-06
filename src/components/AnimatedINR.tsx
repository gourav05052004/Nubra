import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { formatINR } from "@/lib/format";

function useCountUpOnce(target: number, durationMs = 420): number {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(target);
  const animatedRef = useRef(false);

  useEffect(() => {
    if (reduceMotion || animatedRef.current) {
      setDisplay(target);
      return;
    }
    animatedRef.current = true;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, reduceMotion]);

  return display;
}

export function AnimatedINR({ value }: { value: number }) {
  const display = useCountUpOnce(value);
  return <>{formatINR(display)}</>;
}

export function AnimatedINRRange({ low, high }: { low: number; high: number }) {
  const dLow = useCountUpOnce(low);
  const dHigh = useCountUpOnce(high);
  return (
    <>
      {formatINR(dLow)} – {formatINR(dHigh)}
    </>
  );
}

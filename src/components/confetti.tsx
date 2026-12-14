import { useMemo, type CSSProperties } from "react";

const COLORS = ["var(--color-pine)", "var(--color-copper)", "#f5c542", "#5b8def", "#e85d9c"];

/** A one-shot burst of paper confetti. Hidden when the reader prefers reduced motion. */
export function Confetti({ pieces = 48, seed = 1 }: { pieces?: number; seed?: number }) {
  const bits = useMemo(() => {
    let s = seed * 9301 + 49297;
    const rnd = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    return Array.from({ length: pieces }, (_, i) => ({
      left: rnd() * 100,
      delay: rnd() * 0.35,
      duration: 1.6 + rnd() * 1.2,
      drift: (rnd() - 0.5) * 160,
      spin: (rnd() - 0.5) * 1080,
      color: COLORS[i % COLORS.length]!,
      w: 6 + rnd() * 6,
      h: 8 + rnd() * 8,
    }));
  }, [pieces, seed]);
  return (
    <div className="confetti pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {bits.map((bit, i) => (
        <span
          key={i}
          className="confetti-bit absolute top-0 block rounded-[2px]"
          style={
            {
              left: `${bit.left}%`,
              width: bit.w,
              height: bit.h,
              background: bit.color,
              animationDelay: `${bit.delay}s`,
              animationDuration: `${bit.duration}s`,
              "--drift": `${bit.drift}px`,
              "--spin": `${bit.spin}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

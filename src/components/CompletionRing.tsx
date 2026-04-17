/*
  CompletionRing
  --------------
  Three arcs, one per intention slot. Each fills as its intention
  is completed. The whole thing pulses subtly when all three win.
*/
import { motion } from "motion/react";

type Props = {
  doneCount: number;
  totalCount: number;
  won: boolean;
  size?: number;
};

const GAP_DEG = 8;
const STROKE = 8;

export function CompletionRing({ doneCount, totalCount, won, size = 120 }: Props) {
  const radius = (size - STROKE) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;

  // Always render 3 arcs — even if total is less, we want the visual consistency
  const arcs = 3;
  const arcDeg = 360 / arcs - GAP_DEG;
  const arcLength = (circumference * arcDeg) / 360;

  return (
    <div className="relative inline-flex" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ transform: "rotate(-90deg)" }}
        aria-hidden="true"
      >
        {Array.from({ length: arcs }).map((_, i) => {
          const rotation = (360 / arcs) * i + GAP_DEG / 2;
          const hasSlot = i < totalCount;
          const isDone = i < doneCount;
          return (
            <g key={i} transform={`rotate(${rotation} ${cx} ${cy})`}>
              {/* track */}
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke="var(--rule)"
                strokeWidth={STROKE}
                strokeDasharray={`${arcLength} ${circumference}`}
                strokeLinecap="round"
                opacity={hasSlot ? 1 : 0.4}
              />
              {/* fill */}
              <motion.circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={won ? "var(--color-ember)" : "var(--fg)"}
                strokeWidth={STROKE}
                strokeLinecap="round"
                initial={{ strokeDasharray: `0 ${circumference}` }}
                animate={{
                  strokeDasharray: isDone
                    ? `${arcLength} ${circumference}`
                    : `0 ${circumference}`,
                }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              />
            </g>
          );
        })}
      </svg>

      <motion.div
        className="absolute inset-0 flex flex-col items-center justify-center"
        animate={won ? { scale: [1, 1.04, 1] } : { scale: 1 }}
        transition={{ duration: 0.8, ease: "easeInOut" }}
      >
        <div className="display text-4xl" style={{ color: "var(--fg)" }}>
          {doneCount}
          <span style={{ color: "var(--fg-muted)" }}>/3</span>
        </div>
      </motion.div>
    </div>
  );
}

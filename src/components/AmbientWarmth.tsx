"use client";

import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

interface AmbientWarmthProps {
  variant?: "paper" | "ground";
}

export function AmbientWarmth({ variant = "paper" }: AmbientWarmthProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const yTop = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [-32, 32]);
  const yBottom = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [28, -28]);

  const isGround = variant === "ground";

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <m.div
        style={{ y: yTop }}
        className="absolute -left-24 -top-24 h-80 w-80 rounded-full blur-3xl sm:h-[28rem] sm:w-[28rem]"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background: isGround
              ? "radial-gradient(circle, color-mix(in srgb, var(--color-brand) 22%, transparent) 0%, transparent 70%)"
              : "radial-gradient(circle, color-mix(in srgb, var(--color-accent) 18%, transparent) 0%, transparent 72%)",
          }}
        />
      </m.div>

      <m.div
        style={{ y: yBottom }}
        className="absolute -bottom-28 -right-24 h-80 w-80 rounded-full blur-3xl sm:h-[30rem] sm:w-[30rem]"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background: isGround
              ? "radial-gradient(circle, color-mix(in srgb, var(--color-accent) 16%, transparent) 0%, transparent 72%)"
              : "radial-gradient(circle, color-mix(in srgb, var(--color-brand) 12%, transparent) 0%, transparent 72%)",
          }}
        />
      </m.div>
    </div>
  );
}

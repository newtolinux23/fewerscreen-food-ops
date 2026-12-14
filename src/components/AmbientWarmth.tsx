"use client";

import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

interface AmbientWarmthProps {
  variant?: "cream" | "espresso";
}

export function AmbientWarmth({ variant = "cream" }: AmbientWarmthProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const yTop = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [-32, 32]);
  const yBottom = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [28, -28]);

  const isEspresso = variant === "espresso";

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
            background: isEspresso
              ? "radial-gradient(circle, rgba(200,75,49,0.22) 0%, rgba(200,75,49,0) 70%)"
              : "radial-gradient(circle, rgba(229,169,60,0.18) 0%, rgba(229,169,60,0) 72%)",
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
            background: isEspresso
              ? "radial-gradient(circle, rgba(229,169,60,0.16) 0%, rgba(229,169,60,0) 72%)"
              : "radial-gradient(circle, rgba(200,75,49,0.12) 0%, rgba(200,75,49,0) 72%)",
          }}
        />
      </m.div>
    </div>
  );
}

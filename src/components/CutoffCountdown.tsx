"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Clock, Flame } from "lucide-react";
import { useEffect, useState } from "react";
import type { Locale } from "@/data/storefront";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getNextFriday8PM(now: Date): Date {
  const target = new Date(now);
  const currentDay = now.getDay(); // 0=Sun ... 5=Fri, 6=Sat
  let daysUntilFriday = (5 - currentDay + 7) % 7;

  target.setDate(now.getDate() + daysUntilFriday);
  target.setHours(20, 0, 0, 0);

  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 7);
  }
  return target;
}

function computeTimeLeft(now: Date): TimeLeft {
  const target = getNextFriday8PM(now);
  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);

  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function AnimatedDigitCell({ value, label }: { value: string; label: string }) {
  const prefersReduced = useReducedMotion();

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-11 w-12 items-center justify-center overflow-hidden rounded-xl border border-[#FAF6F0]/15 bg-[#1C1917]/80 shadow-inner sm:h-12 sm:w-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#FAF6F0]/10"
        />
        <AnimatePresence mode="popLayout" initial={false}>
          <m.span
            key={value}
            initial={prefersReduced ? { opacity: 1 } : { y: -14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { y: 14, opacity: 0 }}
            transition={{
              duration: prefersReduced ? 0 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="font-mono text-lg font-semibold tabular-nums tracking-tight text-[#FAF6F0] sm:text-xl"
          >
            {value}
          </m.span>
        </AnimatePresence>
      </div>
      <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#FAF6F0]/65">
        {label}
      </span>
    </div>
  );
}

interface CutoffCountdownProps {
  locale: Locale;
  label: string;
  slotsNote: string;
}

export function CutoffCountdown({
  locale,
  label,
  slotsNote,
}: CutoffCountdownProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    const tick = () => setTimeLeft(computeTimeLeft(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const units =
    locale === "es"
      ? { d: "Días", h: "Hrs", m: "Min", s: "Seg" }
      : { d: "Days", h: "Hrs", m: "Min", s: "Sec" };

  return (
    <div
      aria-live="off"
      className="inline-flex w-full max-w-md flex-col gap-3 rounded-2xl border border-[#FAF6F0]/15 bg-[#1C1917]/70 p-4 backdrop-blur-md shadow-[0_18px_45px_rgba(0,0,0,0.35)]"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide text-[#E5A93C]">
          <Clock className="h-3.5 w-3.5" />
          {label}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C84B31]/25 px-2.5 py-0.5 text-[11px] font-medium text-[#FAF6F0]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C84B31] opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E5A93C]" />
          </span>
          LIVE
        </span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <AnimatedDigitCell
          value={timeLeft ? pad2(timeLeft.days) : "--"}
          label={units.d}
        />
        <span className="pb-4 font-mono text-lg text-[#E5A93C]/70">:</span>
        <AnimatedDigitCell
          value={timeLeft ? pad2(timeLeft.hours) : "--"}
          label={units.h}
        />
        <span className="pb-4 font-mono text-lg text-[#E5A93C]/70">:</span>
        <AnimatedDigitCell
          value={timeLeft ? pad2(timeLeft.minutes) : "--"}
          label={units.m}
        />
        <span className="pb-4 font-mono text-lg text-[#E5A93C]/70">:</span>
        <AnimatedDigitCell
          value={timeLeft ? pad2(timeLeft.seconds) : "--"}
          label={units.s}
        />
      </div>

      {/* Batch capacity indicator bar */}
      <div className="space-y-1.5 pt-0.5">
        <div className="flex items-center justify-between text-[11px] text-[#FAF6F0]/75">
          <span className="inline-flex items-center gap-1">
            <Flame className="h-3 w-3 text-[#C84B31]" />
            {slotsNote}
          </span>
          <span className="font-mono font-semibold text-[#E5A93C]">84%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#FAF6F0]/10">
          <div
            className="h-full w-[84%] rounded-full"
            style={{
              background:
                "linear-gradient(90deg, #C84B31 0%, #E5A93C 100%)",
            }}
          />
        </div>
      </div>
    </div>
  );
}

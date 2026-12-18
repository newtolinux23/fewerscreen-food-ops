"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Clock, Flame, MessageCircle } from "lucide-react";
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
      <div className="relative flex h-11 w-12 items-center justify-center overflow-hidden rounded-xl border border-paper/15 bg-ground/80 shadow-inner sm:h-12 sm:w-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-paper/10"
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
            className="font-mono text-lg font-semibold tabular-nums tracking-tight text-paper sm:text-xl"
          >
            {value}
          </m.span>
        </AnimatePresence>
      </div>{" "}
      <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-paper/65">
        {label}
      </span>
    </div>
  );
}

interface CutoffCountdownProps {
  locale: Locale;
  label: string;
  slotsNote: string;
  /** Short line under the timer, e.g. special orders / mid-week via WhatsApp. */
  note?: string;
  noteHref?: string;
}

export function CutoffCountdown({
  locale,
  label,
  slotsNote,
  note,
  noteHref,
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
      className="inline-flex w-full max-w-md flex-col gap-3 rounded-2xl border border-paper/15 bg-ground/70 p-4 backdrop-blur-md shadow-[0_18px_45px_rgba(0,0,0,0.35)]"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide text-accent">
          <Clock className="h-3.5 w-3.5" />
          {label}
        </span>{" "}
        <span className="inline-flex items-center gap-1.5 rounded-full bg-heat/30 px-2.5 py-0.5 text-[11px] font-medium text-paper">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-heat opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
          </span>
          LIVE
        </span>
      </div>{" "}

      <div className="flex items-center justify-between gap-2">
        <AnimatedDigitCell
          value={timeLeft ? pad2(timeLeft.days) : "--"}
          label={units.d}
        />
        <span className="pb-4 font-mono text-lg text-accent/70">:</span>{" "}
        <AnimatedDigitCell
          value={timeLeft ? pad2(timeLeft.hours) : "--"}
          label={units.h}
        />
        <span className="pb-4 font-mono text-lg text-accent/70">:</span>{" "}
        <AnimatedDigitCell
          value={timeLeft ? pad2(timeLeft.minutes) : "--"}
          label={units.m}
        />
        <span className="pb-4 font-mono text-lg text-accent/70">:</span>{" "}
        <AnimatedDigitCell
          value={timeLeft ? pad2(timeLeft.seconds) : "--"}
          label={units.s}
        />
      </div>{" "}

      <p className="inline-flex items-center gap-1 text-[11px] text-paper/75">
        <Flame className="h-3 w-3 shrink-0 text-heat" />
        {slotsNote}
      </p>{" "}
      {note && (
        <a
          href={noteHref}
          target="_blank"
          rel="noopener noreferrer"
          className="-mt-1 inline-flex items-start gap-1 text-[11px] text-paper/80 underline decoration-paper/30 underline-offset-2 transition hover:text-brand"
        >
          <MessageCircle className="mt-px h-3 w-3 shrink-0 text-accent" />
          {note}
        </a>
      )}
    </div>
  );
}

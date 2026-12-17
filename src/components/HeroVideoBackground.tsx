"use client";

import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface HeroVideoBackgroundProps {
  /** Only render and request /video/hero.mp4 when the clip is present/configured. */
  videoEnabled?: boolean;
  videoSrc?: string;
  motionLabelPause?: string;
  motionLabelPlay?: string;
}

export function HeroVideoBackground({
  videoEnabled = false,
  videoSrc = "/video/hero.mp4",
  motionLabelPause = "Pause background motion",
  motionLabelPlay = "Play background motion",
}: HeroVideoBackgroundProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const shouldRenderVideo = Boolean(videoEnabled && !videoFailed && !prefersReduced);
  const motionDisabled = Boolean(prefersReduced || userPaused);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  // Gentle GPU-accelerated parallax depth on scroll
  const mediaY = useTransform(
    scrollYProgress,
    [0, 1],
    motionDisabled ? ["0%", "0%"] : ["0%", "14%"]
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldRenderVideo) return;

    if (motionDisabled) {
      video.pause();
    } else if (videoReady) {
      video.play().catch(() => {
        // Mobile Low Power Mode may block autoplay; poster fallback remains crisp.
      });
    }
  }, [motionDisabled, videoReady, shouldRenderVideo]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden bg-ground"
    >
      {/* Parallax media container */}
      <m.div style={{ y: mediaY }} className="absolute -inset-6 will-change-transform">
        {/* Layer 1: Always-ready editorial poster with Ken Burns fallback animation */}
        <img
          src="/images/hero-poster.jpg"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          decoding="async"
          className={`h-full w-full object-cover object-center transition-opacity duration-700 ${
            motionDisabled ? "" : "animate-hero-ken-burns"
          } ${videoReady && shouldRenderVideo ? "opacity-0" : "opacity-100"}`}
        />

        {/* Layer 2: Ambient kitchen warmth & culinary steam shimmer fallback (active until hero.mp4 is added) */}
        {(!videoReady || !shouldRenderVideo) && !motionDisabled && (
          <div aria-hidden="true" className="absolute inset-0">
            <div
              className="animate-hearth-glow absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 65% 55% at 68% 42%, color-mix(in srgb, var(--color-accent) 28%, transparent) 0%, color-mix(in srgb, var(--color-brand) 22%, transparent) 38%, transparent 75%)",
              }}
            />
            <div
              className="animate-steam-wisp absolute left-[42%] top-[28%] h-56 w-56 rounded-full blur-3xl"
              style={{
                background:
                  "radial-gradient(circle, color-mix(in srgb, var(--color-paper) 22%, transparent) 0%, transparent 70%)",
              }}
            />
            <div
              className="animate-steam-wisp absolute left-[58%] top-[36%] h-64 w-64 rounded-full blur-3xl [animation-delay:3.2s]"
              style={{
                background:
                  "radial-gradient(circle, color-mix(in srgb, var(--color-accent) 18%, transparent) 0%, transparent 70%)",
              }}
            />
          </div>
        )}

        {/* Layer 3: Drop-in ambient cooking video (only requested once public/video/hero.mp4 exists) */}
        {shouldRenderVideo && (
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster="/images/hero-poster.jpg"
            aria-hidden="true"
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
              videoReady ? "opacity-100" : "opacity-0"
            }`}
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        )}
      </m.div>

      {/* Ink & brand gradient scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(110deg, color-mix(in srgb, var(--color-ground) 92%, transparent) 0%, color-mix(in srgb, var(--color-ground) 78%, transparent) 44%, color-mix(in srgb, var(--color-ground) 52%, transparent) 76%, color-mix(in srgb, var(--color-ground) 88%, transparent) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--color-ground) 55%, transparent) 0%, color-mix(in srgb, var(--color-ground) 12%, transparent) 35%, color-mix(in srgb, var(--color-ground) 86%, transparent) 100%)",
        }}
      />

      {/* Subtle warm radial grain texture */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-culinary-grain opacity-50"
      />

      {/* Accessible ambient motion control (bottom-right of hero) */}
      {!prefersReduced && (
        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          aria-label={userPaused ? motionLabelPlay : motionLabelPause}
          aria-pressed={userPaused}
          className="pointer-events-auto absolute bottom-5 right-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-paper/20 bg-ground/65 px-3 py-1.5 text-[11px] font-medium tracking-wide text-paper/80 backdrop-blur-md transition hover:border-accent/50 hover:text-paper"
        >
          {userPaused ? (
            <Play className="h-3 w-3 text-accent" />
          ) : (
            <Pause className="h-3 w-3 text-accent" />
          )}
          <span className="hidden sm:inline">
            {videoReady && shouldRenderVideo
              ? userPaused
                ? "Play clip"
                : "Kitchen clip"
              : userPaused
                ? "Resume motion"
                : "Kitchen ambient"}
          </span>
        </button>
      )}
    </div>
  );
}

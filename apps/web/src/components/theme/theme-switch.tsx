"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";

interface ThemeSwitchProps {
  size?: "sm" | "md";
  showLabel?: boolean;
  className?: string;
}

const emptySubscribe = () => () => {};

/**
 * Switch animasi modern Day Sky <-> Night Sky untuk berpindah Mode Terang & Mode Gelap.
 * Target sentuh minimal 44px agar nyaman dipakai satu tangan di HP kasir.
 */
export function ThemeSwitch({
  size = "md",
  showLabel = false,
  className = "",
}: ThemeSwitchProps) {
  const { theme, toggleTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isDark = mounted && theme === "dark";

  const trackSize = size === "sm" ? "h-8 w-[60px] p-1" : "h-9 w-[68px] p-1";
  const thumbSize = size === "sm" ? "size-6" : "size-7";
  const translateClass =
    size === "sm"
      ? isDark
        ? "translate-x-7"
        : "translate-x-0"
      : isDark
        ? "translate-x-8"
        : "translate-x-0";

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {showLabel ? (
        <span className="text-xs font-medium text-muted-foreground select-none">
          {isDark ? "Mode Gelap" : "Mode Terang"}
        </span>
      ) : null}

      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={isDark ? "Beralih ke mode terang" : "Beralih ke mode gelap"}
        onClick={toggleTheme}
        className="group inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span
          className={`relative flex items-center rounded-full border transition-all duration-300 ${trackSize} ${
            isDark
              ? "border-indigo-400/30 bg-linear-to-r from-slate-900 via-indigo-950 to-violet-950 shadow-[inset_0_1px_4px_rgba(2,6,23,0.75)]"
              : "border-amber-300/70 bg-linear-to-r from-sky-100 via-amber-50 to-orange-100 shadow-[inset_0_1px_3px_rgba(14,116,144,0.14)]"
          }`}
        >
          {/* Dekorasi bintang mikro saat Mode Gelap (sisi kiri track) */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute left-2.5 flex items-center gap-1 transition-all duration-300 ${
              isDark ? "opacity-100 scale-100" : "opacity-0 scale-50"
            }`}
          >
            <span className="size-1 rounded-full bg-indigo-200 shadow-[0_0_6px_rgba(199,210,254,0.9)]" />
            <span className="size-1.5 -translate-y-1 rounded-full bg-violet-200 shadow-[0_0_8px_rgba(221,214,254,0.9)]" />
            <span className="size-0.5 translate-y-1 rounded-full bg-sky-200" />
          </span>

          {/* Dekorasi awan mikro saat Mode Terang (sisi kanan track) */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute right-2 flex items-center gap-0.5 transition-all duration-300 ${
              isDark ? "opacity-0 scale-50" : "opacity-100 scale-100"
            }`}
          >
            <span className="h-1.5 w-3.5 rounded-full bg-white/90 shadow-2xs" />
            <span className="size-1.5 -translate-y-0.5 rounded-full bg-amber-300/80" />
          </span>

          {/* Sliding Thumb: Sun (Light) <-> Moon (Dark) */}
          <span
            className={`relative z-10 flex items-center justify-center rounded-full shadow-md transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${thumbSize} ${translateClass} ${
              isDark
                ? "bg-linear-to-br from-indigo-400 via-violet-500 to-purple-600 text-white shadow-[0_0_12px_rgba(139,92,246,0.65)]"
                : "bg-linear-to-br from-amber-300 via-amber-400 to-orange-500 text-white shadow-[0_2px_10px_rgba(245,158,11,0.55)]"
            }`}
          >
            <Sun
              className={`absolute size-3.5 stroke-[2.4] transition-all duration-300 ${
                isDark
                  ? "rotate-90 scale-0 opacity-0"
                  : "rotate-0 scale-100 opacity-100"
              }`}
            />
            <Moon
              className={`absolute size-3.5 stroke-[2.4] transition-all duration-300 ${
                isDark
                  ? "rotate-0 scale-100 opacity-100"
                  : "-rotate-90 scale-0 opacity-0"
              }`}
            />
          </span>
        </span>
      </button>
    </div>
  );
}

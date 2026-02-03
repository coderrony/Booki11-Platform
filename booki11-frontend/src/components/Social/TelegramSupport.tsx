"use client";
import Link from "next/link";
import { FC } from "react";

interface TelegramSupportProps {
  username?: string;           // Telegram username without @
  label?: string;              // Button text
  size?: "sm" | "md" | "lg";   // Control sizing
  className?: string;          // Extra classes
}

const TelegramIcon: FC<{ className?: string }> = ({ className }) => (
  // Official-looking Telegram paper-plane mark as inline SVG
  <svg
    viewBox="0 0 240 240"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="tg-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#2AABEE" />
        <stop offset="100%" stopColor="#229ED9" />
      </linearGradient>
    </defs>
    <circle cx="120" cy="120" r="120" fill="url(#tg-grad)" />
    <path
      fill="#fff"
      d="M179.1 74.5c3.6-1.4 7.3 1.9 6.5 5.7l-23.5 110.7c-.9 4.4-5.8 6.5-9.6 4.1l-41.9-26.6a7 7 0 0 1-3.2-5.2l-1.8-18.9a4 4 0 0 1 1.3-3.2l64.6-58.6c1.1-1 0-2.7-1.4-2l-79.8 42.1a4 4 0 0 1-3.7-.1l-26.6-15a4 4 0 0 1 .4-7l118.7-46z"
    />
  </svg>
);
const telegramURL = "https://t.me/booki11_support";
const sizeMap = {
  sm: {
    pad: "px-3 py-1.5",
    text: "text-sm",
    icon: "w-4 h-4",
    gap: "gap-2",
  },
  md: {
    pad: "px-4 py-2",
    text: "text-base",
    icon: "w-5 h-5",
    gap: "gap-2.5",
  },
  lg: {
    pad: "px-5 py-2.5",
    text: "text-lg",
    icon: "w-6 h-6",
    gap: "gap-3",
  },
};

const TelegramSupport: FC<TelegramSupportProps> = ({

  label = "Telegram",
  size = "md",
  className = "",
}) => {
  const s = sizeMap[size];


  return (
    <Link
      href={telegramURL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={[
        // layout & spacing
        "inline-flex items-center", s.gap, s.pad,
        // shape & bg
        "rounded-2xl shadow-sm",
        "bg-gradient-to-r from-sky-500 to-blue-500",
        // text
        "text-white font-medium", s.text,
        // borders & ring
        "ring-1 ring-white/10",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
        // hover/active
        "transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]",
        // extra
        "group",
        className,
      ].join(" ")}
    >
      <TelegramIcon className={`${s.icon} drop-shadow-sm`} />
      <span className="whitespace-nowrap">
        {label}
      </span>
      {/* subtle right arrow on hover */}
      <span
        aria-hidden="true"
        className="ml-0.5 translate-x-0 opacity-0 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all"
      >
        ↗
      </span>
    </Link>
  );
};

export default TelegramSupport;

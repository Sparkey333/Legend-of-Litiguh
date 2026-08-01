import { clsx } from "clsx";

export function StoneMark({
  className,
  variant = "matter",
}: {
  className?: string;
  variant?: "matter" | "water" | "fire" | "series";
}) {
  const fills = {
    matter: ["#3d3428", "#8b7355", "#e8c99a"],
    water: ["#0d3d4a", "#1f7a88", "#a8d8e0"],
    fire: ["#4a1e12", "#c45c3a", "#e8b86a"],
    series: ["#3d3428", "#1f7a88", "#d4923a"],
  }[variant];

  return (
    <svg
      viewBox="0 0 64 64"
      className={clsx("shrink-0", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id={`stone-${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={fills[0]} />
          <stop offset="55%" stopColor={fills[1]} />
          <stop offset="100%" stopColor={fills[2]} />
        </linearGradient>
      </defs>
      <path
        d="M32 4 L54 18 V42 L32 60 L10 42 V18 Z"
        fill={`url(#stone-${variant})`}
        stroke="#1a1712"
        strokeOpacity="0.25"
      />
      <path
        d="M32 14 L44 22 V38 L32 48 L20 38 V22 Z"
        fill="#faf7f1"
        fillOpacity="0.28"
      />
      <circle cx="32" cy="32" r="5.5" fill="#faf7f1" fillOpacity="0.9" />
    </svg>
  );
}

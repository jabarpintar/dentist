import { cn } from "@/lib/utils/cn";

interface RehaniLogoProps {
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}

export function RehaniLogo({
  variant = "dark",
  compact = false,
  className,
}: RehaniLogoProps) {
  const isLight = variant === "light";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={cn(
          "shrink-0",
          compact ? "h-8 w-8" : "h-10 w-10"
        )}
      >
        <defs>
          <linearGradient id="rehaniGoldGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E6CA86" />
            <stop offset="50%" stopColor="#C59D4E" />
            <stop offset="100%" stopColor="#9B7532" />
          </linearGradient>
        </defs>
        <rect
          width="64"
          height="64"
          rx="16"
          fill={isLight ? "rgba(255,255,255,0.08)" : "#1C1B19"}
          stroke={isLight ? "rgba(230,202,134,0.35)" : "rgba(197,157,78,0.28)"}
          strokeWidth="1.5"
        />
        <g
          transform="translate(32 32)"
          stroke="url(#rehaniGoldGrad)"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M0 -4 C-3 -10 -9 -14 -7 -19 C-5 -23 0 -20 0 -16 C0 -20 5 -23 7 -19 C9 -14 3 -10 0 -4 Z" />
          <path
            d="M0 -4 C-3 -10 -9 -14 -7 -19 C-5 -23 0 -20 0 -16 C0 -20 5 -23 7 -19 C9 -14 3 -10 0 -4 Z"
            transform="rotate(72)"
          />
          <path
            d="M0 -4 C-3 -10 -9 -14 -7 -19 C-5 -23 0 -20 0 -16 C0 -20 5 -23 7 -19 C9 -14 3 -10 0 -4 Z"
            transform="rotate(144)"
          />
          <path
            d="M0 -4 C-3 -10 -9 -14 -7 -19 C-5 -23 0 -20 0 -16 C0 -20 5 -23 7 -19 C9 -14 3 -10 0 -4 Z"
            transform="rotate(216)"
          />
          <path
            d="M0 -4 C-3 -10 -9 -14 -7 -19 C-5 -23 0 -20 0 -16 C0 -20 5 -23 7 -19 C9 -14 3 -10 0 -4 Z"
            transform="rotate(288)"
          />
          <circle cx="0" cy="0" r="2.2" fill="url(#rehaniGoldGrad)" stroke="none" />
        </g>
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif font-semibold tracking-[0.18em] uppercase",
            compact ? "text-sm" : "text-base",
            isLight ? "text-[#FAF7F2]" : "text-[#1C1B19]"
          )}
        >
          REHANI
        </span>
        <span
          className={cn(
            "mt-0.5 font-serif italic tracking-wide",
            compact ? "text-[11px]" : "text-xs",
            isLight ? "text-[#DFC180]" : "text-[#9B7532]"
          )}
        >
          Dental Boutique
        </span>
      </div>
    </div>
  );
}

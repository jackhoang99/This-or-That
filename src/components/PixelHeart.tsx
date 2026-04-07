"use client";

interface PixelHeartProps {
  percentage: number;
  animClass?: string;
}

export default function PixelHeart({ percentage, animClass = "" }: PixelHeartProps) {
  const clampedPct = Math.max(0, Math.min(100, percentage));

  return (
    <div className={`relative flex flex-col items-center ${animClass}`}>
      <svg
        viewBox="0 0 24 24"
        className="w-32 h-32 sm:w-40 sm:h-40"
        style={{ imageRendering: "pixelated" }}
      >
        <defs>
          <clipPath id="heartClip">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </clipPath>
        </defs>
        {/* Background heart (empty) */}
        <path
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          fill="#f0d0dc"
          stroke="#4a3548"
          strokeWidth="0.8"
        />
        {/* Filled portion */}
        <g clipPath="url(#heartClip)">
          <rect
            x="0"
            y={24 - (24 * clampedPct) / 100}
            width="24"
            height={(24 * clampedPct) / 100}
            fill="url(#heartGradient)"
            className="transition-all duration-700 ease-out"
          />
        </g>
        {/* Gradient */}
        <defs>
          <linearGradient id="heartGradient" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#ff6b9d" />
            <stop offset="50%" stopColor="#ff8ab5" />
            <stop offset="100%" stopColor="#ffacc7" />
          </linearGradient>
        </defs>
        {/* Shine effect */}
        <g clipPath="url(#heartClip)">
          <ellipse
            cx="8"
            cy="7"
            rx="2.5"
            ry="2"
            fill="rgba(255,255,255,0.4)"
            transform="rotate(-30 8 7)"
          />
        </g>
      </svg>
      {/* Percentage label */}
      <div className="mt-2 text-center">
        <span className="text-2xl sm:text-3xl font-bold" style={{ color: "var(--pink-dark)" }}>
          {Math.round(clampedPct)}%
        </span>
        <div className="text-[8px] sm:text-[10px] mt-1 text-pink-dark/70 uppercase tracking-wider">
          Love Trang
        </div>
      </div>
    </div>
  );
}

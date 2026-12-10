import React from 'react';

interface MiniArmillaryButtonProps {
  onClick: () => void;
  compact?: boolean;
}

/**
 * Miniature animated 3-layer Armillary Sphere launcher placed at the bottom-right
 * of the Starfield prologue. Clicking opens the dedicated full-screen Armillary Observatory.
 */
export const MiniArmillaryButton: React.FC<MiniArmillaryButtonProps> = ({
  onClick,
  compact = false,
}) => {
  return (
    <button
      type="button"
      data-ui-interactive="true"
      onClick={onClick}
      className="group relative flex items-center gap-3.5 rounded-full border border-[#F2C97D]/32 bg-[#070D1D]/78 py-2 pl-2.5 pr-5 text-left backdrop-blur-md transition-all duration-300 hover:border-[#F2C97D]/85 hover:bg-[#0D1935]/90 hover:shadow-[0_0_32px_rgba(242,201,125,0.28)]"
      aria-label="进入星穹浑仪观象台"
    >
      {/* Animated Miniature 3-Ring Armillary Emblem */}
      <div
        className={`relative grid place-items-center rounded-full border border-[#F2C97D]/22 bg-[radial-gradient(circle_at_35%_30%,rgba(42,114,148,0.45),rgba(6,10,22,0.92))] ${
          compact ? 'h-12 w-12' : 'h-16 w-16'
        }`}
      >
        <svg
          viewBox="0 0 100 100"
          className="h-[88%] w-[88%] overflow-visible"
          aria-hidden="true"
        >
          {/* Outer Stationary Liuhe Horizon/Meridian Ring */}
          <circle
            cx="50"
            cy="50"
            r="43"
            fill="none"
            stroke="#D8B46D"
            strokeWidth="1.6"
            strokeOpacity="0.72"
            strokeDasharray="3 3"
          />
          <circle
            cx="50"
            cy="50"
            r="38"
            fill="none"
            stroke="#59B8C2"
            strokeWidth="1.4"
            strokeOpacity="0.65"
          />

          {/* Polar Axis Line pointing to Polaris */}
          <line
            x1="28"
            y1="82"
            x2="72"
            y2="18"
            stroke="#F6D88C"
            strokeWidth="1.3"
            strokeOpacity="0.82"
          />
          <circle cx="72" cy="18" r="2.6" fill="#FFF4D1" />

          {/* Rotating Middle Sanchen Ecliptic Ellipse */}
          <g className="origin-center animate-[spin_14s_linear_infinite] group-hover:animate-[spin_4s_linear_infinite]">
            <ellipse
              cx="50"
              cy="50"
              rx="34"
              ry="14"
              transform="rotate(-24 50 50)"
              fill="none"
              stroke="#F2C97D"
              strokeWidth="2.1"
            />
            <ellipse
              cx="50"
              cy="50"
              rx="30"
              ry="11"
              transform="rotate(58 50 50)"
              fill="none"
              stroke="#76D4CD"
              strokeWidth="1.4"
              strokeOpacity="0.8"
            />
          </g>

          {/* Inner Counter-Rotating Siyou Ring & Sighting Core */}
          <g className="origin-center animate-[spin_9s_linear_infinite_reverse] group-hover:animate-[spin_3s_linear_infinite_reverse]">
            <ellipse
              cx="50"
              cy="50"
              rx="20"
              ry="8"
              transform="rotate(28 50 50)"
              fill="none"
              stroke="#F7DF9E"
              strokeWidth="1.5"
            />
          </g>

          {/* Center Golden Pivot Star */}
          <circle cx="50" cy="50" r="3.6" fill="#FFE6A8" />
        </svg>

        {/* Soft pulsing ring */}
        <span className="pointer-events-none absolute inset-0 rounded-full border border-[#F2C97D]/35 opacity-60 transition-transform duration-500 group-hover:scale-110 group-hover:opacity-100" />
      </div>

      {/* Label */}
      <div className="flex flex-col">
        <span className="font-mono-sc text-[10px] tracking-[0.24em] text-[#7BD2CC]">
          点击启仪 · OBSERVATORY
        </span>
        <span className="mt-0.5 text-sm font-medium tracking-[0.26em] text-[#F7EFE1] transition-colors group-hover:text-[#F5D692]">
          星穹浑仪
        </span>
        {!compact && (
          <span className="mt-0.5 text-[11px] tracking-[0.14em] text-[#F4EFE6]/58">
            进入三层浑仪观象台
          </span>
        )}
      </div>
    </button>
  );
};

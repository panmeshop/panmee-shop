/**
 * Independence Day waving tricolour flag.
 * Cloth ripple = SVG turbulence displacement (animated) + CSS sway.
 * No external libraries, GPU friendly, pointer-events disabled.
 */
export default function WavingFlag() {
  return (
    <div className="sweet-flag-wrap" aria-hidden="true">
      <svg
        className="sweet-flag-svg"
        viewBox="0 0 214 112"
        width="214"
        height="112"
        role="presentation"
      >
        <defs>
          <filter id="sweetWind" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.035" numOctaves="2" seed="7" result="noise">
              <animate
                attributeName="baseFrequency"
                dur="9s"
                values="0.012 0.030;0.018 0.045;0.012 0.030"
                repeatCount="indefinite"
              />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="10" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <linearGradient id="sweetShade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#000" stopOpacity="0.14" />
            <stop offset="18%" stopColor="#fff" stopOpacity="0.14" />
            <stop offset="42%" stopColor="#000" stopOpacity="0.12" />
            <stop offset="66%" stopColor="#fff" stopOpacity="0.12" />
            <stop offset="88%" stopColor="#000" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0.08" />
          </linearGradient>
        </defs>

        <g className="sweet-flag-cloth" filter="url(#sweetWind)">
          <rect x="0" y="0" width="214" height="112" fill="#FF9933" />
          <rect x="0" y="37.33" width="214" height="37.34" fill="#FFFFFF" />
          <rect x="0" y="74.67" width="214" height="37.33" fill="#138808" />
          {/* Ashoka Chakra */}
          <g transform="translate(107,56)">
            <circle r="15.5" fill="none" stroke="#000080" strokeWidth="1.8" />
            <circle r="2.6" fill="#000080" />
            {Array.from({ length: 24 }).map((_, i) => (
              <line
                key={i}
                x1="0"
                y1="0"
                x2="0"
                y2="-15.5"
                stroke="#000080"
                strokeWidth="0.85"
                transform={`rotate(${i * 15})`}
              />
            ))}
          </g>
          <rect x="0" y="0" width="214" height="112" fill="url(#sweetShade)" />
        </g>
      </svg>
    </div>
  );
}

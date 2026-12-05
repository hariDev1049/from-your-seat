import { memo } from 'react'

const HOLES = [0, 72, 144, 216, 288]

export const FilmReel = memo(function FilmReel({
  size = 240,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false"
    >
      <g className="reel-spin">
        <circle cx="100" cy="100" r="94" fill="var(--reel)" />
        <circle cx="100" cy="100" r="86" fill="none" stroke="var(--reel-rim)" strokeWidth="3" />
        {HOLES.map((angle) => {
          const rad = (angle * Math.PI) / 180
          return (
            <circle
              key={angle}
              cx={100 + Math.cos(rad) * 50}
              cy={100 + Math.sin(rad) * 50}
              r="23"
              fill="var(--reel-hole)"
            />
          )
        })}
        <circle cx="100" cy="100" r="14" fill="var(--reel-hole)" />
        <circle cx="100" cy="100" r="6" fill="var(--reel)" />
      </g>
    </svg>
  )
})
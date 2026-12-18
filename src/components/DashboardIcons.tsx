import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }

/** Complete, balanced running figure. Both arms and both feet remain inside the viewBox. */
export function RunningFencerIcon({ size = 24, strokeWidth = 2, ...props }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="20.5" cy="5.1" r="2.55" />
    <path d="m18.7 10.1-5.3 5.3 6.1 3.2 4.7 5.1 4.4.4M13.4 15.4l-3.1 5.4-5.5 4.8-2.6.1M16.4 11.6l-5.5-1.1-3.9 3.2M19.2 10.8l5.5 3.2 4.4-1.6" />
  </svg>
}

/** Two distinct signals instead of an ambiguous target/crosshair. */
export function GoNoGoIcon({ size = 24, strokeWidth = 1.8, ...props }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="9" y="2.8" width="14" height="26.4" rx="4" stroke="currentColor" opacity=".8" />
    <circle cx="16" cy="10.2" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="16" cy="22" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
}

/** Explicit STOP hand rather than a generic pause sign. */
export function StopHandIcon({ size = 24, strokeWidth = 1.8, ...props }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M8.2 16.4V7.5a2 2 0 0 1 4 0v5.3-7.5a2 2 0 0 1 4 0v7.5-6.3a2 2 0 0 1 4 0v7.5-4.1a2 2 0 0 1 4 0v10.3c0 5.4-3.6 8.3-8.8 8.3h-1.8c-3.1 0-5.5-1.2-7.1-3.7l-4.3-6.4a2.1 2.1 0 0 1 3.4-2.4l2.6 3.2" />
  </svg>
}

/** Readable chess knight: a tactical decision, not two indistinct crossed strokes. */
export function TacticsKnightIcon({ size = 24, strokeWidth = 1.8, ...props }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M7 25h19v4H5v-4h2Zm2.5 0c-.5-4.8 1.6-7.3 5.1-9.6l-2.5-4.5-3.4 1.8-3.4-3.1 4.8-3.3 2.1-4.1 5.4 1.4 4.4 7.7-2 4.3c3.4 2.2 4.3 5.1 4.3 9.4" />
    <circle cx="14.6" cy="8.5" r=".95" fill="currentColor" stroke="none" />
  </svg>
}

/** Arrow hitting a circular target — the approved training symbol, not a bullseye alone. */
export function TargetArrowIcon({ size = 24, strokeWidth = 2, ...props }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
    strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M26.1 15.9a11.7 11.7 0 1 1-10-10.1" />
    <path d="M21.3 17.1a6.7 6.7 0 1 1-6.1-6.3" />
    <path d="m14.7 17.4 12.5-12.5M21.8 4.8h5.5v5.5" />
    <circle cx="14.6" cy="17.4" r="1.1" fill="currentColor" stroke="none" />
  </svg>
}

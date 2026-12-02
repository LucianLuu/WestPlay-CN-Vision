import type { CSSProperties } from 'react'
import type { LaneDirection, RouteLane } from '../../shared/host'

/** Shafts and tips share their stem when there is more than one direction in a lane. */
const arrows: Record<LaneDirection, [shaft: string, tip: string]> = {
  left: ['M18 31V22q0-7-7-7H7', 'M4 15l8-6v12z'],
  straight: ['M18 31V8', 'M18 3l-6 8h12z'],
  right: ['M18 31V22q0-7 7-7h4', 'M32 15l-8-6v12z'],
  'keep-left': ['M18 31V23Q18 17 13 12L8 7', 'M4 3l10 2-8 8z'],
  'keep-right': ['M18 31V23Q18 17 23 12L28 7', 'M32 3l-10 2 8 8z'],
  'u-turn': ['M18 31V25a5.5 5.5 0 0 0-11 0v1', 'M7 33l-5-7h10z'],
}
const uTurn = ['M25 31V15a8 8 0 0 0-16 0v7', 'M9 29l-6-8h12z']

/** One icon per recorded lane, in the order the driver sees them. */
export function LaneStrip({ lanes, mini = false }: { lanes: readonly RouteLane[]; mini?: boolean }) {
  return (
    <div
      className={`lane-strip${mini ? ' lane-strip-mini' : ''}`}
      style={{ '--lane-count': lanes.length } as CSSProperties}
      aria-hidden
    >
      {lanes.map(([directions, recommended], index) => (
        <div key={index} className={`lane-strip-lane${recommended ? ' recommended' : ''}`}>
          <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth={3.9} strokeLinecap="round">
            {[...new Set(directions)].map((direction) => {
              const [shaft, tip] = direction === 'u-turn' && directions.length === 1 ? uTurn : arrows[direction]
              return (
                <g key={direction}>
                  <path d={shaft} />
                  <path d={tip} fill="currentColor" stroke="none" />
                </g>
              )
            })}
          </svg>
        </div>
      ))}
    </div>
  )
}

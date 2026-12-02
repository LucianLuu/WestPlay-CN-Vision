/**
 * Turn-by-turn: the route's next turn and how far it is. The host works out the turns at the route's
 * junctions from the game's own lanes (crates/mapdata junctions.rs: only where there's a choice, in the
 * terms of the game's voice navigation), and each route node carries the game's own distance left from it
 * to the destination; the SDK's distance left, less the node's, is how far the truck is from the turn, as
 * the game counts distances (its map's scale, so the same figures as its own GPS).
 *
 * The game's scale is about 3 to 1 in cities and 15-19 to 1 between them, so at a steady speed the
 * distance counts down several times faster out of town. That's deliberate: the
 * figures stay the game's own, matching its GPS, its jobs and the trip pill, rather than metres driven.
 */

import type { RouteLane } from '../../shared/host'
import { routeSection, type CoachAnchor, type Point, type RouteNode } from './route'

export type TurnKind =
  | 'straight'
  | 'slight-left'
  | 'left'
  | 'sharp-left'
  | 'slight-right'
  | 'right'
  | 'sharp-right'
  | 'u-turn'
  | 'keep-left'
  | 'keep-right'
  | 'exit-left'
  | 'exit-right'
  | 'roundabout'

/** A turn of the route, at the junction entered at its node `node`: how far it turns (degrees, right
 * positive), and a roundabout's exit. */
export interface Maneuver {
  node: number
  turn: TurnKind
  angle: number
  exit: number | null
  lanes?: readonly RouteLane[]
}

/** What to do next: a turn, or arrive. */
export type Step = { kind: 'turn'; maneuver: Maneuver } | { kind: 'arrive' }

export interface Guidance {
  step: Step
  /** How far to it, metres (as the game counts them). */
  distance: number
  /** What comes right after it, when it's that close behind (the game's "…and then"). */
  then: Step | null
}

/** A second step this close behind the first (metres, as the game counts them) is shown with it. */
export const THEN_WITHIN = 400

/** Use the same proximity as a city route (3:1) when a ramp connects two maneuvers. */
const RAMP_WITHIN = THEN_WITHIN / 3

interface GuidanceGeometry {
  nodes: readonly RouteNode[]
  paths: ReadonlyMap<number, Point[]>
  shifts: ReadonlyMap<number, number>
  activeEnd?: number | null
  coachAnchors?: ReadonlyMap<number, CoachAnchor>
}

function closeOnRamp(first: Maneuver, second: Maneuver, geometry?: GuidanceGeometry): boolean {
  const isFork = (turn: TurnKind) => turn.startsWith('keep-') || turn.startsWith('exit-')
  if (!geometry || (!isFork(first.turn) && !isFork(second.turn))) return false
  if (!geometry.nodes[first.node] || !geometry.nodes[second.node] || first.node >= second.node) return false
  const stop = geometry.activeEnd
  if (stop != null && second.node >= (geometry.coachAnchors?.get(stop)?.span ?? stop)) return false

  let length = 0
  for (const span of routeSection(geometry.nodes, geometry.paths, geometry.shifts, first.node, second.node)) {
    if (span.length < 2) return false
    for (let i = 1; i < span.length; i++) {
      length += Math.hypot(span[i][0] - span[i - 1][0], span[i][1] - span[i - 1][1])
    }
    if (!(length <= RAMP_WITHIN)) return false
  }
  return true
}

const ARRIVE: Step = { kind: 'arrive' }

/**
 * The guidance along a route (`distances`: each node's distance left to the destination; `maneuvers` in
 * route order) for a truck before its node `next`, with `distanceLeft` to go; `null` without a route. A
 * turn stays next until the truck is through its junction (it's "now" while inside).
 */
export function guidanceOf(
  distances: readonly number[],
  maneuvers: readonly Maneuver[],
  next: number,
  distanceLeft: number,
  geometry?: GuidanceGeometry,
): Guidance | null {
  if (distanceLeft <= 0 || distances.length === 0) return null
  const ahead = maneuvers.filter((maneuver) => maneuver.node >= next - 1)
  const to = (maneuver: Maneuver) => Math.max(0, distanceLeft - (distances[maneuver.node] ?? 0))
  const [first, second] = ahead
  if (!first) return { step: ARRIVE, distance: distanceLeft, then: null }
  const distance = to(first)
  const after: [Step, number] = second ? [{ kind: 'turn', maneuver: second }, to(second)] : [ARRIVE, distanceLeft]
  return {
    step: { kind: 'turn', maneuver: first },
    distance,
    then: after[1] - distance <= THEN_WITHIN || (second && closeOnRamp(first, second, geometry)) ? after[0] : null,
  }
}

/** Within this, metres, a step is "now". */
export const NOW_WITHIN = 30

/**
 * The guidance along `route` as a line for the log: the turn taken as the next, at which node and that node's own
 * distance left, the node ahead (`next`), the game's distance left (`distanceLeft`), and what's shown.
 */
export function guidanceLine(
  route: { id: number; distances: readonly number[]; maneuvers: readonly Maneuver[] },
  next: number,
  distanceLeft: number,
): string {
  const guidance = guidanceOf(route.distances, route.maneuvers, next, distanceLeft)
  const count = `route ${route.id}: ${route.distances.length} nodes, ${route.maneuvers.length} turns`
  const at = `node ahead ${next}, distance left ${Math.round(distanceLeft)} m (the game's telemetry)`
  if (!guidance) return `${count}; ${at}; no guidance shown`
  const step = guidance.step
  const own = (node: number) => Math.round(route.distances[node] ?? -1)
  const turn =
    step.kind === 'turn'
      ? `${step.maneuver.turn} at node ${step.maneuver.node} (its own distance left ${own(step.maneuver.node)} m)`
      : 'arriving'
  const shown = guidance.distance < NOW_WITHIN ? 'now' : `${Math.round(guidance.distance)} m`
  return `${count}; ${at}; next: ${turn}; shown: ${shown}`
}

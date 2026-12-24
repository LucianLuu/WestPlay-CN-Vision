import { describe, expect, it } from 'vitest'
import { guidanceOf, type Maneuver } from './guidance'

// A route of 6 nodes, 1000 m apart (as the game counts them): 5000 m from the first to the destination.
const distances = [5000, 4000, 3000, 2000, 1000, 0]
const turn = (node: number, kind: Maneuver['turn'] = 'right'): Maneuver => ({ node, turn: kind, angle: 90, exit: null })

describe('guidanceOf', () => {
  it('gives the next turn and how far it is', () => {
    const guidance = guidanceOf(distances, [turn(2), turn(4, 'left')], 1, 4600)
    expect(guidance?.step).toEqual({ kind: 'turn', maneuver: turn(2) })
    expect(guidance?.distance).toBe(1600)
    expect(guidance?.then).toBeNull()
  })

  it('keeps a turn next while the truck is in its junction, as now', () => {
    const guidance = guidanceOf(distances, [turn(2), turn(4)], 3, 2950)
    expect(guidance?.step).toEqual({ kind: 'turn', maneuver: turn(2) })
    expect(guidance?.distance).toBe(0)
  })

  it('moves on once the truck is through it', () => {
    const guidance = guidanceOf(distances, [turn(2), turn(4, 'left')], 4, 1900)
    expect(guidance?.step).toEqual({ kind: 'turn', maneuver: turn(4, 'left') })
  })

  it('shows what comes right after a turn with it', () => {
    const close = [5000, 4000, 3000, 2800, 1000, 0]
    expect(guidanceOf(close, [turn(2), turn(3, 'left')], 1, 4000)?.then).toEqual({
      kind: 'turn',
      maneuver: turn(3, 'left'),
    })
    // The destination right after the last turn.
    expect(guidanceOf([5000, 4000, 3000, 2000, 300, 0], [turn(4)], 3, 1500)?.then).toEqual({ kind: 'arrive' })
  })

  it('advances the upcoming lane row with its maneuver', () => {
    const close = [5000, 4000, 3000, 2800, 1000, 0]
    const first: Maneuver = { ...turn(2), lanes: [[['right'], true]] }
    const second: Maneuver = { ...turn(3, 'left'), lanes: [[['left'], true], [['left', 'straight'], true]] }
    const before = guidanceOf(close, [first, second], 3, 3050)
    expect(before?.step).toEqual({ kind: 'turn', maneuver: first })
    expect(before?.then).toEqual({ kind: 'turn', maneuver: second })
    const after = guidanceOf(close, [first, second], 4, 2900)
    expect(after?.step).toEqual({ kind: 'turn', maneuver: second })
    expect(after?.then).toBeNull()
  })

  it('shows the next ramp fork when nearby on the drawn route despite its scaled GPS distance', () => {
    const first = turn(0, 'keep-right')
    const second: Maneuver = { ...turn(2, 'keep-left'), lanes: [[['left'], true], [['right'], false]] }
    const gps = [1078748, 1077569, 1076932, 0]
    const geometry = {
      nodes: [0, 63, 96, 180].map((x) => ({ position: [x, 0] as [number, number], forward: [1, 0] as [number, number] })),
      paths: new Map<number, [number, number][]>(),
      shifts: new Map<number, number>(),
    }
    const before = guidanceOf(gps, [first, second], 0, 1079032, geometry)
    expect(before?.distance).toBe(284)
    expect(before?.then).toEqual({ kind: 'turn', maneuver: second })
    expect(guidanceOf(gps, [first, second], 2, 1077289, geometry)?.step).toEqual({ kind: 'turn', maneuver: second })
    expect(guidanceOf(gps, [first, second], 0, 1079032, { ...geometry, activeEnd: 1 })?.then).toBeNull()

    // Geographically close forks can still have a long loop between them.
    geometry.paths.set(0, [[0, 0], [0, 150], [63, 0]])
    expect(guidanceOf(gps, [first, second], 0, 1079032, geometry)?.then).toBeNull()
  })

  it('leads to the destination after the last turn, and nothing without a route', () => {
    expect(guidanceOf(distances, [turn(2)], 4, 1500)).toEqual({ step: { kind: 'arrive' }, distance: 1500, then: null })
    expect(guidanceOf(distances, [], 0, 0)).toBeNull()
  })

  it('keeps the distance inside the leg the truck is on, across a ferry', () => {
    // 上渡轮前游戏报的 distance left 跟着航程跳了一截，与节点上的值不是一个基准：减法会得到 ~90 km，
    // 而车到下一个转弯点只在这一段（1000 m）里。
    const jumped = guidanceOf(distances, [turn(2), turn(4, 'left')], 1, 91_600)
    expect(jumped?.distance).toBe(2000)
    // 正常行驶时夹不到：4600 - 3000。
    expect(guidanceOf(distances, [turn(2)], 1, 4600)?.distance).toBe(1600)
  })
})

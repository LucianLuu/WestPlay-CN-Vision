import { describe, expect, it } from 'vitest'
import { DEFAULT_ICON_SIZE, ICON_PERCENTAGES, iconScale, toIconSize } from './iconSize'

describe('the cabin icon size', () => {
  it('uses the nine screen-relative steps with the vehicle default in the middle', () => {
    expect(ICON_PERCENTAGES).toEqual([65, 75, 85, 95, 100, 110, 125, 140, 155])
    expect(iconScale(DEFAULT_ICON_SIZE)).toBe(1)
    expect(1.2 * iconScale(0)).toBeCloseTo(0.78)
    expect(iconScale(8)).toBe(1.55)
  })

  it('only restores a valid integer step', () => {
    for (const value of [-1, 9, 1.5, Infinity, NaN, '7', null, undefined]) {
      expect(toIconSize(value)).toBe(DEFAULT_ICON_SIZE)
    }
    expect(toIconSize(0)).toBe(0)
  })
})

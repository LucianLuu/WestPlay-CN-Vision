/** Icon sizes relative to the current screen's own tuning, in slider order. */
export const ICON_PERCENTAGES = [65, 75, 85, 95, 100, 110, 125, 140, 155] as const
export const DEFAULT_ICON_SIZE = 4

/** Only integer steps can be restored from a saved preference. */
export function toIconSize(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < ICON_PERCENTAGES.length
    ? value
    : DEFAULT_ICON_SIZE
}

export function iconScale(step: number): number {
  return ICON_PERCENTAGES[toIconSize(step)] / 100
}

import { describe, expect, it, vi } from 'vitest'
import { drawPlaceIcon, parsePlaceIcon, placeBadgeCentre, placeIconName, towards, wrapName } from './placeIcons'

describe('place icons', () => {
  it('anchors bare and named images at the same badge, and scales the space for text independently', () => {
    // The layout is also returned when a browser has no 2D context. No font or raster backend is needed here.
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) })
    try {
      const image = (name: string | null, text: number, icons: number) =>
        drawPlaceIcon('dealer', name, 'dark', 2, 'sans-serif', text, icons)
      for (const scale of [0.65, 1, 1.55]) {
        const bare = image(null, 1, scale)
        const named = image('WestPlay', 1, scale)
        expect(bare.width).toBe(2 * Math.ceil(2 * placeBadgeCentre(scale)))
        expect(bare.height).toBe(bare.width)
        expect(Math.abs((named.width - bare.width) - (image('WestPlay', 1, 1).width - image(null, 1, 1).width))).toBeLessThanOrEqual(2)
        expect(image(null, 2, scale).width).toBe(bare.width)
        expect(image('WestPlay', 2, scale).width).toBeGreaterThan(named.width)
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('names images for a kind, and a name, and reads them back', () => {
    expect(placeIconName('fuel')).toBe('place-fuel')
    expect(placeIconName('dealer', 'Mercedes-Benz')).toBe('place-dealer|Mercedes-Benz')
    expect(parsePlaceIcon('place-dealer|Mercedes-Benz')).toEqual({ kind: 'dealer', name: 'Mercedes-Benz' })
    expect(parsePlaceIcon('place-garage')).toEqual({ kind: 'garage', name: null })
    expect(parsePlaceIcon('place-ferry|Calais')).toEqual({ kind: 'ferry', name: 'Calais' })
    expect(parsePlaceIcon('place-hotel')).toEqual({ kind: 'hotel', name: null })
    expect(parsePlaceIcon('place-casino')).toBeNull()
    expect(parsePlaceIcon('road-arrow')).toBeNull()
  })

  it('wraps names at whole words, within the lines allowed', () => {
    const measure = (text: string) => text.length * 10
    expect(wrapName('Vilniaus Popieriaus Fabrikas', measure, 200, 3)).toEqual(['Vilniaus Popieriaus', 'Fabrikas'])
    expect(wrapName('ACC', measure, 200, 3)).toEqual(['ACC'])
    expect(wrapName('a b c d', measure, 10, 2)).toEqual(['a', 'b c d'])
  })

  it('moves a colour towards white or black', () => {
    expect(towards('#000000', 255, 0.5)).toBe('rgb(128 128 128)')
    expect(towards('#ffffff', 0, 0.5)).toBe('rgb(128 128 128)')
    expect(towards('#3478f6', 255, 0)).toBe('rgb(52 120 246)')
  })
})

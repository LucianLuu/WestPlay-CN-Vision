/**
 * KuGou's spatial audio: the truck's own speakers, the same graph Apple Music's sound goes through.
 *
 * KuGou plays through an `Audio` element in this page, so the host's `cab_sound.js` never sees it: it played
 * plain stereo while every music page came from the cab's speakers. This hands the element to
 * `apps/cabSound.ts`, which keeps that graph here and takes every app's element into it — speakers, driver's
 * head, walls and tone, as the host tells them (`store.ts`'s `cab` message).
 *
 * Off is not "left alone": an element taken in by `createMediaElementSource` can never play on its own again,
 * so off is the graph's dry path open and its speakers silent — sample for sample what the element gives.
 */

import { attachCabSound } from '../cabSound'

export type { CabSwitch as SpatialSwitch } from '../cabSound'

/** Listens to `audio` through the truck's own speakers, once it really plays. */
export function attachSpatial(audio: HTMLAudioElement) {
  return attachCabSound(audio)
}

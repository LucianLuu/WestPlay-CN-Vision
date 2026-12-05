/**
 * NetEase Cloud Music's sound, placed in the truck's cab like the music services' is.
 *
 * The host places every music page's sound through the truck's own speakers (`cab_sound.js`, a graph in the
 * browser's own 3D sound). NetEase Cloud Music is not a page the host runs — it is the cab page's own app, playing
 * through its own `Audio` element — so it played plain stereo while the other players came from the truck's
 * speakers. The host sends the same cab it sends the music pages to this page (`{"type":"cab", …}`: the speakers,
 * the driver's head, the camera and the tone), and this hands the app's element to that graph, so its sound comes
 * from the speakers too (owner 2026-11-20).
 *
 * The graph itself is `apps/cabSound.ts`'s — the same one KuGou's app uses, `cab_sound.js` kept in TypeScript to
 * the same numbers. It had its own copy here, switched off since 2026-11-20 on the finding that an element taken in
 * by `createMediaElementSource` never reached the speakers in WebView2. That finding did not hold on this WebView2
 * (measured 2026-12-05: a 440 Hz tone through the graph read 0.81 peak on the default device, the element playing
 * through nothing else), so the copy is gone and the shared graph — which builds nothing it can't finish and never
 * silences an element it could not take in — is used instead.
 *
 * Off is not "left alone": an element taken in can never play on its own again, so off is the graph's dry path
 * open and its speakers silent — sample for sample what the element gives.
 */

import { attachCabSound, receiveCab as receiveCabSound, type Cab, type CabSwitch } from '../cabSound'

/** The switch of the app's own element, once it has one. */
let held: CabSwitch | null = null
/** The element the sound comes from: the app's own `Audio`, kept by it for as long as the app lives. */
let sourceElement: HTMLAudioElement | null = null

/** The cab the host told this page: `receiveCab` is the page's one way in. */
export function receiveCab(message: Cab): void {
  receiveCabSound(message)
}

/**
 * The element the sound comes from: the app's own `Audio`. It's taken into the graph when both it and a cab are
 * there, and left alone otherwise (so a page without a cab plays as it always did).
 */
export function setSource(element: HTMLAudioElement | null): void {
  sourceElement = element
  if (!element) {
    // The element is kept in the graph (it can never play outside it again); off is its own sound through the dry
    // path, as the app played before there was a graph.
    held?.set(false)
    return
  }
  // Attached once: an element can be taken into an audio context only once, ever.
  if (!held) held = attachCabSound(element)
  held.set(true)
  held.wake()
}

/**
 * Wakes the sound graph. A context made outside a user gesture starts `suspended` by the browser's autoplay rule:
 * the element plays, its time runs, and nothing is heard. Called as the graph is made and again whenever a song
 * starts, since `resume()` only takes effect after one gesture (the player pressing play).
 */
export function wake(): void {
  held?.wake()
}

/** Whether the app's sound is going through the cab's speakers now (nothing taken in, or no cab: not). */
export function throughCab(): boolean {
  return held?.on ?? false
}

/** The element this module holds the graph for, where a caller needs it back (`audio.ts` owns it). */
export function heldElement(): HTMLAudioElement | null {
  return sourceElement
}

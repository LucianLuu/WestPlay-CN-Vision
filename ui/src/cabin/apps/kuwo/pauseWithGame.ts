import { type MusicPlayer, pauseMusicWithGame } from '../musicWithGame'
import {
  pauseHere,
  pendingHere,
  playingHere,
  resumeHere,
  setFade,
  setVolume,
  skipTrack,
  subscribePlaying,
  useKuwo,
  volumeNow,
} from './kuwo'

/**
 * Kuwo Music as one of the cab's players (musicWithGame.ts, oneAtATime.ts, keybinds, the Dashboard's Now
 * Playing).
 *
 * The sound is this page's own `Audio` element, so its level is set here rather than asked of a site's page: a
 * fade scales what the sound gets, never the volume the player chose (`kuwo.ts`'s `volume` stays theirs).
 */
export const kuwoPlayer: MusicPlayer = {
  name: 'kuwo',
  playingHere,
  pendingHere,
  pauseHere,
  resumeHere,
  volume: volumeNow,
  sendVolume: (share) => {
    const chosen = volumeNow()
    setFade(chosen > 0 ? Math.min(1, share / chosen) : 1)
  },
  setVolume,
  skip: skipTrack,
  subscribe: subscribePlaying,
}

/** The truck's electrics are off: what Kuwo plays stops, and plays on again as they come back. */
export function pauseKuwoWithGame(): () => void {
  return pauseMusicWithGame(kuwoPlayer)
}

/** Kuwo's own pause and play, as its bar does (the Dashboard's card presses it). */
export function playOrPause(): void {
  useKuwo.getState().toggle()
}

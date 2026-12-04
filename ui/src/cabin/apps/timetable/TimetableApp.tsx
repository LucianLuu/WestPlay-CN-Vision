import { cabClock } from '../../../shared/host'
import { formatGameTime, formatTripDistance, formatTripTime } from '../../../shared/format'
import { formatDeadline } from '../../dashboard/destination'
import { useLive } from '../../state/store'
import { useText } from '../../state/text'
import './timetable.css'

/**
 * The passenger timetable: where the coach is on a passenger job, how far the leg has left, when it's due and
 * whether the drive is on time, late or early. The SDK's `bus_job` has only the legs' count and the one being
 * driven, so the stops and the leg's due time come from the player's save (state/store.ts `schedule`, read by
 * the host from `player_bus_job_stage`): `departure_time` plus `planned_stage_time`, which is the moment the
 * game's own route advisor counts down to. The distance left is the leg's `planned_distance` less what the save
 * counts driven, and the time it needs that distance at the leg's planned pace. With no passenger job it says
 * there is no timetable (owner 2026-12-04).
 */
export function TimetableApp() {
  const text = useText()
  const words = text.timetable
  const telemetry = useLive((state) => state.telemetry)
  const job = useLive((state) => state.job)
  const coach = useLive((state) => state.coach)
  const schedule = useLive((state) => state.schedule)
  const shift = useLive((state) => state.clockShift)
  const mph = useLive((state) => state.mph)

  if (!coach || !telemetry) {
    return (
      <section className="app-panel tt-app tt-empty" aria-label={text.apps.timetable}>
        <ClockMark />
        <h2 className="tt-empty-title">{words.noJob}</h2>
        <p className="tt-empty-note">{words.noJobDetail}</p>
      </section>
    )
  }

  const leg = schedule ? (schedule.stages[schedule.stage] ?? schedule.stages[schedule.stages.length - 1]) : undefined
  // The leg's own numbers when the save has them; the route's, otherwise.
  const leftKm = leg ? Math.max(0, leg.distance - leg.travelled / 1000) : telemetry.navigationDistance / 1000
  const pace = leg && leg.distance > 0 ? Math.min(1, leftKm / leg.distance) : 1
  const left = leg ? leg.stageTime * pace : telemetry.navigationTime / 60
  // On time or not by the game's own clock (the leg's due time is in it); shown by the cab's clock, which a
  // Convoy session and the profile's time zone shift (shared/host.ts `cabClock`).
  const now = telemetry.gameTime
  const etaGame = now + left
  const due = leg?.due ?? (job && job.deliveryTime > 0 ? job.deliveryTime : null)
  const diff = due !== null ? Math.round(etaGame) - due : null
  const remaining = formatTripDistance(leftKm * 1000, text.decimal, mph)
  const eta = formatGameTime(Math.round(cabClock(telemetry, shift) + left))
  const arriveBy = due !== null ? formatDeadline(due, now, text.days) : '—'
  const target = leg
    ? leg.targetName || stopName(leg.target)
    : job
      ? job.destinationCompany || job.destinationCity
      : ''
  const from = leg ? [leg.sourceName || stopName(leg.source), leg.targetName || stopName(leg.target)] : []

  return (
    <section className="app-panel tt-app" aria-label={text.apps.timetable}>
      <header className="tt-head">
        <p className="tt-kicker">{words.stage(coach.currentStage + 1, coach.stageCount)}</p>
        <h2 className="tt-title">{target || text.apps.timetable}</h2>
        {from[0] && from[1] ? (
          <p className="tt-route">
            {from[0]} <span aria-hidden>→</span> {from[1]}
          </p>
        ) : null}
      </header>

      <div className="tt-grid">
        <div className="tt-card">
          <p className="tt-label">{words.remaining}</p>
          <p className="tt-value">{remaining}</p>
          <p className="tt-sub">{formatTripTime(left, text)}</p>
        </div>
        <div className="tt-card">
          <p className="tt-label">{words.eta}</p>
          <p className="tt-value">{eta}</p>
          <p className="tt-sub">{words.nextStop}</p>
        </div>
        <div className="tt-card">
          <p className="tt-label">{words.arriveBy}</p>
          <p className="tt-value">{arriveBy}</p>
          <p className="tt-sub">{words.stopTimes(coach.stageCount)}</p>
        </div>
      </div>

      <p className={`tt-status ${diff === null ? 'unknown' : diff > 0 ? 'late' : diff < 0 ? 'early' : 'good'}`}>
        {diff === null
          ? words.noDeadline
          : diff > 0
            ? words.late(diff)
            : diff < 0
              ? words.early(-diff)
              : words.onTime}
      </p>

      {/* The itinerary's legs: those behind in green, this one lit, the rest to come. */}
      <div className="tt-legs" aria-hidden>
        {Array.from({ length: coach.stageCount }, (_, index) => (
          <span
            key={index}
            className={`tt-leg ${index < coach.currentStage ? 'done' : index === coach.currentStage ? 'current' : ''}`}
          >
            {index + 1}
          </span>
        ))}
      </div>
    </section>
  )
}

/** A stop as the game names it (`bus_stop.city.marseille`): its last part, as words. */
function stopName(stop: string): string {
  const name = stop.split('.').filter(Boolean).pop() ?? ''
  return name
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/** A clock, in the page's own greys: the empty timetable's mark. */
function ClockMark() {
  return (
    <svg className="tt-mark" viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M32 20v12l9 6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

import { lagosDateString, shortDateLabel, weekdayLabel } from '@/lib/format'
import type { DailyViews } from '@/lib/types'
import { cn } from '@/lib/utils'

/**
 * One simple bar chart, rendered on the server with no chart library.
 * Bars are pixel-height scaled (max 116px) so the layout is the same on every phone.
 * The sr-only table gives screen readers the exact numbers behind the picture.
 */
export function ViewsChart({ days }: { days: DailyViews[] }) {
  const peak = Math.max(1, ...days.map((day) => day.views))
  const total = days.reduce((sum, day) => sum + day.views, 0)
  const today = lagosDateString()

  const summary = days
    .map((day) => `${weekdayLabel(day.date)}, ${shortDateLabel(day.date)}: ${day.views} ${day.views === 1 ? 'view' : 'views'}`)
    .join('. ')

  return (
    <section
      aria-labelledby="views-chart-title"
      className="brand-dark-surface flex h-full flex-col rounded-[28px] bg-ink p-5 text-cream sm:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="views-chart-title" className="text-base font-semibold tracking-[-0.015em] text-cream">
            Shop views
          </h2>
          <p className="mt-1 text-sm text-cream/55">
            {total === 0
              ? 'No views in the last 7 days yet.'
              : `${total} ${total === 1 ? 'view' : 'views'} in the last 7 days.`}
          </p>
        </div>
        <span className="pill bg-cream/10 text-cream/75">Last 7 days</span>
      </div>

      <figure className="mt-7 flex-1">
        <div
          role="img"
          aria-label={`Views per day for the last 7 days. ${summary}`}
          className="flex h-40 items-end gap-2 sm:gap-4"
        >
          {days.map((day) => {
            const isToday = day.date === today
            const height = day.views === 0 ? 4 : Math.max(16, Math.round((day.views / peak) * 116))
            return (
              <div
                key={day.date}
                title={`${weekdayLabel(day.date)} ${shortDateLabel(day.date)}: ${day.views} ${day.views === 1 ? 'view' : 'views'}`}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
              >
                {day.views > 0 ? (
                  <span
                    className={cn(
                      'text-[11px] font-semibold tabular-nums',
                      isToday ? 'text-lime' : 'text-cream/65',
                    )}
                  >
                    {day.views}
                  </span>
                ) : null}
                <div
                  className={cn(
                    'w-full max-w-[42px] rounded-t-[10px] rounded-b-[3px]',
                    day.views === 0 ? 'bg-cream/10' : isToday ? 'bg-lime' : 'bg-lime/55',
                  )}
                  style={{ height: `${height}px` }}
                />
              </div>
            )
          })}
        </div>

        <figcaption className="mt-2.5 grid grid-cols-7 gap-2 sm:gap-4" aria-hidden="true">
          {days.map((day) => {
            const isToday = day.date === today
            return (
              <span
                key={day.date}
                className={cn(
                  'text-center text-[11px] font-semibold',
                  isToday ? 'text-cream' : 'text-cream/45',
                )}
              >
                {weekdayLabel(day.date)}
              </span>
            )
          })}
        </figcaption>
      </figure>

      {total === 0 ? (
        <p className="mt-5 border-t border-cream/10 pt-4 text-xs leading-relaxed text-cream/50">
          Share your link on WhatsApp Status to get your first views. This chart updates as visitors open your page.
        </p>
      ) : null}

      <table className="sr-only">
        <caption>Views per day for the last 7 days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Views</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <th scope="row">
                {weekdayLabel(day.date)} {shortDateLabel(day.date)}
              </th>
              <td>{day.views}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

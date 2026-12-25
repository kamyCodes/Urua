import { SUPABASE_ENV_NAMES } from '@/features/auth/components/setup'

/** Friendly setup screen shown when Supabase keys are missing. Keeps the app from crashing. */
export function SetupNotice() {
  return (
    <div>
      <p className="eyebrow text-muted">One step left</p>
      <h1 className="display mt-4 text-[2.35rem] sm:text-[2.75rem]">Connect your database.</h1>
      <p className="mt-4 text-base leading-relaxed text-muted">
        The code is ready. Add your free Supabase project keys to{' '}
        <code className="rounded-md bg-paper px-1.5 py-0.5 text-[0.9em] font-medium text-ink">.env.local</code>, then
        restart the dev server.
      </p>

      <div className="card mt-7 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <p className="text-sm font-semibold">1. Run the SQL migrations</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Paste each file in <span className="font-medium text-ink">supabase/migrations</span> into the Supabase SQL
            Editor, in order.
          </p>
        </div>
        <div className="border-b border-line px-5 py-4">
          <p className="text-sm font-semibold">2. Add these keys</p>
          <code className="mt-2 block rounded-xl bg-ink px-3.5 py-3 text-[12px] leading-relaxed text-cream">
            {SUPABASE_ENV_NAMES.map((name) => (
              <span key={name} className="block">
                {name}=…
              </span>
            ))}
          </code>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm font-semibold">3. Add the redirect URL</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            In Supabase, open <span className="font-medium text-ink">Authentication → URL Configuration</span> and add{' '}
            <code className="rounded-md bg-paper px-1.5 py-0.5 text-[0.85em] font-medium text-ink">
              http://localhost:3000/auth/callback
            </code>
            .
          </p>
        </div>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-muted">
        The README walks through every step, from creating the project to deploying on Vercel.
      </p>
    </div>
  )
}

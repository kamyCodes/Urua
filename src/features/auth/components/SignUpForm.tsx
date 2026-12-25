'use client'

import { CircleAlert, Eye, EyeOff } from 'lucide-react'
import Link from 'next/link'
import { useState, useTransition, type FormEvent } from 'react'
import { Spinner } from '@/components/Spinner'
import { signUpAction } from '@/features/auth/actions'
import { FormField } from '@/features/auth/components/FormField'
import type { AuthFieldErrors, AuthState } from '@/features/auth/types'
import { firstError } from '@/lib/utils'
import { signUpSchema } from '@/lib/validation/auth'

export function SignUpForm({ intent = 'vendor', next = '' }: { intent?: 'vendor' | 'customer'; next?: string }) {
  const [state, setState] = useState<AuthState>({})
  const [clientErrors, setClientErrors] = useState<AuthFieldErrors>({})
  const [showPassword, setShowPassword] = useState(false)
  const [pending, startTransition] = useTransition()

  function clearFieldError(field: keyof AuthFieldErrors) {
    setClientErrors((previous) => (previous[field] ? { ...previous, [field]: undefined } : previous))
    setState((previous) =>
      previous.fieldErrors?.[field]
        ? { ...previous, fieldErrors: { ...previous.fieldErrors, [field]: undefined } }
        : previous,
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const parsed = signUpSchema.safeParse({
      email: formData.get('email'),
      password: formData.get('password'),
      confirmPassword: formData.get('confirmPassword'),
    })

    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors
      setClientErrors({
        email: firstError(errors.email),
        password: firstError(errors.password),
        confirmPassword: firstError(errors.confirmPassword),
      })
      return
    }

    setClientErrors({})
    setState({})
    startTransition(async () => {
      const result = await signUpAction(formData)
      if (result && (result.error || result.fieldErrors)) setState(result)
    })
  }

  const emailError = clientErrors.email ?? state.fieldErrors?.email
  const passwordError = clientErrors.password ?? state.fieldErrors?.password
  const confirmError = clientErrors.confirmPassword ?? state.fieldErrors?.confirmPassword

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
      <input type="hidden" name="intent" value={intent} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-danger/15 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0" />
          <p>{state.error}</p>
        </div>
      ) : null}

      <FormField
        id="signup-email"
        name="email"
        type="email"
        label="Email address"
        placeholder="you@example.com"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        error={emailError}
        onChange={() => clearFieldError('email')}
      />

      <FormField
        id="signup-password"
        name="password"
        type={showPassword ? 'text' : 'password'}
        label="Password"
        placeholder="At least 8 characters"
        autoComplete="new-password"
        required
        hint="Use 8 characters or more."
        error={passwordError}
        onChange={() => clearFieldError('password')}
        trailing={
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="flex h-12 w-12 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
          >
            {showPassword ? <EyeOff aria-hidden="true" size={19} /> : <Eye aria-hidden="true" size={19} />}
          </button>
        }
      />

      <FormField
        id="signup-confirm-password"
        name="confirmPassword"
        type="password"
        label="Confirm password"
        placeholder="Type it once more"
        autoComplete="new-password"
        required
        error={confirmError}
        onChange={() => clearFieldError('confirmPassword')}
      />

      <button type="submit" disabled={pending} className="btn btn-primary mt-2 w-full">
        {pending ? (
          <>
            <Spinner />
            Creating your account…
          </>
        ) : (
          'Create my free account'
        )}
      </button>

      <p className="pt-1 text-center text-sm leading-relaxed text-muted">
        Already have an account?{' '}
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'}
          className="font-semibold text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink"
        >
          Log in
        </Link>
      </p>
    </form>
  )
}

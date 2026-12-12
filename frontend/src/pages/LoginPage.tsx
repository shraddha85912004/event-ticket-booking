import { FormEvent, useState } from 'react';
import { AlertCircle, ArrowRight, Loader2, LockKeyhole, Mail } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { getErrorMessage } from '../api/errors';
import { getRedirectTarget } from '../auth/redirect';
import { useAuth } from '../auth/useAuth';
import { LoginErrors, validateLogin } from '../auth/validation';
import { AuthCard } from '../components/AuthCard';
import { FormField } from '../components/FormField';

const ICON_STYLE = 'pointer-events-none absolute left-3.5 top-[42px] z-10 text-violet-400';

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={getRedirectTarget(location.state)} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const fieldErrors = validateLogin({ email, password });
    setErrors(fieldErrors);
    setSubmitError(null);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Could not log you in. Please try again.'));
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Log in"
      subtitle="Welcome back. Find your next event."
      footer={
        <>
          New to Eventora?{' '}
          <Link
            to="/register"
            className="font-bold text-violet-600 underline-offset-4 transition-colors hover:text-violet-800 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <div className="relative [&_input]:pl-11">
          <Mail size={18} aria-hidden="true" className={ICON_STYLE} />
          <FormField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
          />
        </div>

        <div className="relative [&_input]:pl-11">
          <LockKeyhole size={18} aria-hidden="true" className={ICON_STYLE} />
          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
          />
        </div>

        {submitError && (
          <p
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-700"
          >
            <AlertCircle size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="group flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition-all duration-200 hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
        >
          {submitting && <Loader2 size={18} aria-hidden="true" className="animate-spin" />}
          {submitting ? 'Logging in…' : 'Log in'}
          {!submitting && (
            <ArrowRight
              size={18}
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          )}
        </button>
      </form>
    </AuthCard>
  );
}

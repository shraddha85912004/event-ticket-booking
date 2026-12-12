import { FormEvent, useState } from 'react';
import { AlertCircle, ArrowRight, Loader2, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { getErrorMessage } from '../api/errors';
import { useAuth } from '../auth/useAuth';
import { RegistrationErrors, validateRegistration } from '../auth/validation';
import { AuthCard } from '../components/AuthCard';
import { FormField } from '../components/FormField';

const ICON_STYLE = 'pointer-events-none absolute left-3.5 top-[42px] z-10 text-violet-400';

export function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const fieldErrors = validateRegistration({ name, email, password });
    setErrors(fieldErrors);
    setSubmitError(null);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Could not create your account. Please try again.'));
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Book tickets to concerts, conferences, sports and theatre."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-bold text-violet-600 underline-offset-4 transition-colors hover:text-violet-800 hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <div className="relative [&_input]:pl-11">
          <UserRound size={18} aria-hidden="true" className={ICON_STYLE} />
          <FormField
            id="name"
            label="Name"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
          />
        </div>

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
            autoComplete="new-password"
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
          {submitting ? 'Creating account…' : 'Create account'}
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

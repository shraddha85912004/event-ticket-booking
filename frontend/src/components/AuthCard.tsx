import type { ReactNode } from 'react';
import { Ticket } from 'lucide-react';

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center px-4 py-6">
      <section className="w-full max-w-[390px] rounded-2xl border border-violet-100 bg-white p-6 shadow-[0_10px_35px_rgba(76,29,149,0.07)] sm:p-7">
        {/* Eventora Branding */}
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-sm">
            <Ticket
              size={18}
              strokeWidth={2}
              className="-rotate-45 text-white"
              aria-hidden="true"
            />
          </div>

          <div className="text-xl font-extrabold tracking-tight text-slate-900">
            Event<span className="text-violet-600">ora</span>
          </div>
        </div>

        {/* Heading */}
        <div className="mb-5">
          <h1 className="text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
            {title}
          </h1>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            {subtitle}
          </p>
        </div>

        {/* Form */}
        <div
          className="
            [&_label]:mb-1.5
            [&_label]:block
            [&_label]:text-xs
            [&_label]:font-semibold
            [&_label]:text-slate-800
            [&_input]:h-10
            [&_input]:w-full
            [&_input]:rounded-lg
            [&_input]:bg-white
            [&_input]:px-3.5
            [&_input]:text-xs
            [&_input]:text-slate-900
            [&_input]:transition-all
            [&_input]:placeholder:text-slate-400
            [&_input:not([aria-invalid=true])]:border-slate-300
            [&_input:not([aria-invalid=true]):focus]:border-violet-500
            [&_input:not([aria-invalid=true]):focus]:ring-3
            [&_input:not([aria-invalid=true]):focus]:ring-violet-100
          "
        >
          {children}
        </div>

        {/* Account Navigation */}
        <p className="mt-5 text-center text-xs leading-relaxed text-slate-600">
          {footer}
        </p>

        {/* Bottom Tagline */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="text-center text-[11px] text-slate-400">
            Discover. Book. Experience.
          </p>
        </div>
      </section>
    </div>
  );
}

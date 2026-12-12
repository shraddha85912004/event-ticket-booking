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
    <div className="flex min-h-[calc(100dvh-100px)] w-full items-center justify-center px-4 py-10 sm:px-6 sm:py-12">
      <section className="w-full max-w-[500px] rounded-[24px] border border-violet-100 bg-white p-6 shadow-[0_12px_45px_rgba(76,29,149,0.07)] sm:p-9 md:p-10">
        {/* Eventora Branding */}
        <div className="mb-10 flex items-center gap-3 sm:mb-12">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-sm">
            <Ticket
              size={30}
              strokeWidth={1.8}
              className="-rotate-45 text-white"
              aria-hidden="true"
            />
          </div>

          <div className="text-[28px] font-extrabold tracking-tight text-slate-900 sm:text-[32px]">
            Event<span className="text-violet-600">ora</span>
          </div>
        </div>

        {/* Heading */}
        <div className="mb-8">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[34px]">
            {title}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-slate-500 sm:text-[15px]">
            {subtitle}
          </p>
        </div>

        {/* Form */}
        <div
          className="
            [&_label]:mb-2
            [&_label]:block
            [&_label]:text-sm
            [&_label]:font-semibold
            [&_label]:text-slate-800
            [&_input]:h-[52px]
            [&_input]:w-full
            [&_input]:rounded-xl
            [&_input]:bg-white
            [&_input]:px-4
            [&_input]:text-sm
            [&_input]:text-slate-900
            [&_input]:transition-all
            [&_input]:placeholder:text-slate-400
            [&_input:not([aria-invalid=true])]:border-slate-300
            [&_input:not([aria-invalid=true]):focus]:border-violet-500
            [&_input:not([aria-invalid=true]):focus]:ring-4
            [&_input:not([aria-invalid=true]):focus]:ring-violet-100
          "
        >
          {children}
        </div>

        {/* Account Navigation */}
        <p className="mt-7 text-center text-sm leading-relaxed text-slate-600">
          {footer}
        </p>

        {/* Bottom Tagline */}
        <div className="mt-7 border-t border-slate-200 pt-6">
          <p className="text-center text-sm text-slate-400">
            Discover. Book. Experience.
          </p>
        </div>
      </section>
    </div>
  );
}

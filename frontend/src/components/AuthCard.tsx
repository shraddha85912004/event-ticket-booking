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
    <div className="relative isolate flex min-h-[calc(100dvh-140px)] w-full items-center justify-center px-4 py-8 sm:py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute left-[10%] top-[5%] h-[350px] w-[350px] rounded-full bg-violet-300/30 blur-[110px]" />
        <div className="absolute bottom-[5%] right-[10%] h-[350px] w-[350px] rounded-full bg-indigo-300/25 blur-[110px]" />
        <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-200/40" />
        <div className="absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-200/20" />
      </div>

      <section className="relative mx-auto w-full max-w-[460px] overflow-hidden rounded-[28px] border border-white bg-white/90 shadow-[0_12px_60px_rgba(79,46,160,0.12)] backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="h-1.5 w-full bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500"
        />

        <div className="px-6 py-8 sm:px-9 sm:py-10">
          <div className="mb-7 flex justify-center">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-2xl bg-violet-400/40 blur-xl"
              />
              <div className="relative flex h-16 w-16 -rotate-6 items-center justify-center rounded-[20px] bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-200 transition-transform duration-300 hover:rotate-0">
                <Ticket size={32} strokeWidth={1.8} aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h1>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
              {subtitle}
            </p>
          </div>

          <div
            className="
              mt-8
              [&_label]:mb-2
              [&_label]:text-sm
              [&_label]:font-semibold
              [&_label]:text-slate-700
              [&_input]:h-12
              [&_input]:rounded-xl
              [&_input]:bg-violet-50/40
              [&_input]:text-sm
              [&_input]:text-slate-900
              [&_input]:shadow-none
              [&_input]:transition-all
              [&_input]:duration-200
              [&_input:not([aria-invalid=true])]:border-violet-200
              [&_input:not([aria-invalid=true]):focus]:border-violet-500
              [&_input:not([aria-invalid=true]):focus]:ring-2
              [&_input:not([aria-invalid=true]):focus]:ring-violet-100
              [&_input:focus]:bg-white
            "
          >
            {children}
          </div>

          <div className="mt-7 border-t border-violet-100 pt-6">
            <p className="text-center text-sm leading-relaxed text-slate-500">{footer}</p>
          </div>
        </div>
      </section>
    </div>
  );
}

import { Music2, Ticket, Trophy } from 'lucide-react';
import './Loader.css';

interface LoaderProps {
  fullScreen?: boolean;
  message?: string;
}

export function Loader({ fullScreen = false, message = 'Loading...' }: LoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`eventora-loader ${
        fullScreen ? 'eventora-loader-fullscreen' : 'eventora-loader-section'
      }`}
    >
      <div className="eventora-loader-content">
        <div className="eventora-ticket-stack" aria-hidden="true">
          <div className="eventora-ticket ticket-music">
            <Music2 size={34} strokeWidth={1.6} />
            <div className="ticket-perforation" />
          </div>

          <div className="eventora-ticket ticket-sports">
            <Trophy size={34} strokeWidth={1.6} />
            <div className="ticket-perforation" />
          </div>

          <div className="eventora-ticket ticket-main">
            <Ticket size={36} strokeWidth={1.6} />
            <div className="ticket-perforation" />
          </div>
        </div>

        <div className="eventora-loader-brand" aria-hidden="true">
          Eventora<span>.</span>
          <div className="eventora-brand-reveal">
            Eventora<span>.</span>
          </div>
        </div>

        <p className="eventora-loader-tagline" aria-hidden="true">
          Discover. Book. Experience.
        </p>

        <div className="eventora-loader-track" aria-hidden="true">
          <div className="eventora-loader-progress" />
        </div>

        <span className="sr-only">{message}</span>
      </div>
    </div>
  );
}

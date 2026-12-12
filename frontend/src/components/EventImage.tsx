import { ReactNode, useState } from 'react';
import { resolveImageUrl } from '../events/imageUrl';

interface EventImageProps {
  name: string;
  category: string;
  imageUrl?: string | null;
  /** Size and shape classes applied identically to the image and placeholder. */
  className?: string;
}

/** Category colours and Feather-style outline icon shapes. */
function visualFor(category: string): { style: string; icon: ReactNode } {
  switch (category.toLowerCase()) {
    case 'concert':
      return {
        style: 'bg-linear-to-br from-violet-100 to-fuchsia-100 text-violet-500',
        icon: (
          <>
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </>
        ),
      };
    case 'conference':
      return {
        style: 'bg-linear-to-br from-sky-100 to-indigo-100 text-sky-500',
        icon: (
          <>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </>
        ),
      };
    case 'sports':
      return {
        style: 'bg-linear-to-br from-emerald-100 to-teal-100 text-emerald-500',
        icon: (
          <>
            <circle cx="12" cy="8" r="7" />
            <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
          </>
        ),
      };
    case 'theatre':
      return {
        style: 'bg-linear-to-br from-rose-100 to-amber-100 text-rose-500',
        icon: (
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        ),
      };
    default:
      return {
        style: 'bg-linear-to-br from-slate-100 to-slate-200 text-slate-400',
        icon: (
          <>
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </>
        ),
      };
  }
}

/** Text-free stand-in so it never collides with text queries on the page. */
function Placeholder({ category, className }: { category: string; className: string }) {
  const { style, icon } = visualFor(category);
  const label = category ? `${category.charAt(0).toUpperCase()}${category.slice(1)} event` : 'Event';

  return (
    <div
      role="img"
      aria-label={label}
      className={`flex items-center justify-center ${style} ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-1/2 max-h-16 w-1/2 max-w-16"
      >
        {icon}
      </svg>
    </div>
  );
}

/** Displays the event's resolved image or falls back to a category placeholder on missing/unsafe/broken URLs. */
export function EventImage({ name, category, imageUrl, className = '' }: EventImageProps) {
  const src = resolveImageUrl(imageUrl);
  // Track which resolved URL failed so changing imageUrl retries automatically.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && src !== failedSrc) {
    return (
      <img
        src={src}
        alt={`Image for ${name}`}
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={`object-cover ${className}`}
      />
    );
  }
  return <Placeholder category={category} className={className} />;
}

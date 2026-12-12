import { fireEvent, render, screen } from '@testing-library/react';
import { BookingCard } from '../../components/BookingCard';
import { resolveImageUrl } from '../../events/imageUrl';
import type { EventSummary } from '../../types/api';
import { makeBookingWithEvent } from '../helpers/eventFixtures';

const renderCard = ({ event }: { event?: Partial<EventSummary> } = {}) =>
  render(<BookingCard booking={makeBookingWithEvent({ event })} onCancel={vi.fn()} />);

describe('BookingCard - image', () => {
  it('shows the event image', () => {
    renderCard({ event: { imageUrl: '/uploads/poster.png' } });

    expect(screen.getByRole('img', { name: 'Image for Rock Night Live' })).toHaveAttribute(
      'src',
      resolveImageUrl('/uploads/poster.png')!,
    );
  });

  it('shows a category placeholder when the event has no image', () => {
    renderCard({ event: { imageUrl: null, category: 'conference' } });

    expect(screen.getByRole('img', { name: 'Conference event' })).toBeInTheDocument();
  });

  it('falls back to the placeholder when the image cannot be loaded', () => {
    renderCard({ event: { imageUrl: 'https://example.com/broken.png' } });

    fireEvent.error(screen.getByRole('img', { name: 'Image for Rock Night Live' }));

    expect(screen.getByRole('img', { name: 'Concert event' })).toBeInTheDocument();
  });

  it('adds nothing else that text queries or headings could trip over', () => {
    renderCard({ event: { imageUrl: null } });

    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getAllByText('Confirmed')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Cancel booking for Rock Night Live' })).toBeEnabled();
  });
});

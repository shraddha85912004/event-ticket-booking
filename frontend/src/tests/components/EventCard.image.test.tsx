import { fireEvent, render, screen } from '@testing-library/react';
import { EventCard } from '../../components/EventCard';
import { resolveImageUrl } from '../../events/imageUrl';
import type { EventItem } from '../../types/api';
import { makeEvent } from '../helpers/eventFixtures';

function renderCard(overrides: Partial<EventItem> = {}) {
  render(
    <EventCard
      event={makeEvent(overrides)}
      now={new Date('2027-02-01T00:00:00.000Z')}
      onBook={vi.fn()}
    />,
  );
}

describe('EventCard - image', () => {
  it('shows the event image', () => {
    renderCard({ imageUrl: '/uploads/poster.png' });

    expect(screen.getByRole('img', { name: 'Image for Rock Night Live' })).toHaveAttribute(
      'src',
      resolveImageUrl('/uploads/poster.png')!,
    );
  });

  it('shows a category placeholder when there is no image', () => {
    renderCard({ imageUrl: null, category: 'sports' });

    expect(screen.getByRole('img', { name: 'Sports event' })).toBeInTheDocument();
  });

  it('falls back to the placeholder when the image cannot be loaded', () => {
    renderCard({ imageUrl: 'https://example.com/broken.png' });

    fireEvent.error(screen.getByRole('img', { name: 'Image for Rock Night Live' }));

    expect(screen.getByRole('img', { name: 'Concert event' })).toBeInTheDocument();
  });

  it('adds nothing else that text queries or headings could trip over', () => {
    renderCard({ imageUrl: null });

    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getAllByText('concert')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Book Rock Night Live' })).toBeEnabled();
  });
});

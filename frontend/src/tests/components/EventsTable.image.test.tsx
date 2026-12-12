import { fireEvent, render, screen, within } from '@testing-library/react';
import { EventsTable } from '../../components/EventsTable';
import { resolveImageUrl } from '../../events/imageUrl';
import { makeEvent } from '../helpers/eventFixtures';

const withImage = makeEvent({
  id: 'event-a',
  code: 'A-1',
  name: 'Rock Night Live',
  imageUrl: '/uploads/poster.png',
});
const withoutImage = makeEvent({
  id: 'event-b',
  code: 'B-1',
  name: 'Curtain Call',
  category: 'theatre',
  imageUrl: null,
});

function renderTable() {
  render(
    <EventsTable
      events={[withImage, withoutImage]}
      onEdit={vi.fn()}
      onAddSeats={vi.fn()}
      onDelete={vi.fn()}
    />,
  );
}

const rowOf = (eventName: string) =>
  within(screen.getByText(eventName).closest('tr') as HTMLElement);

describe('EventsTable - thumbnails', () => {
  it('shows a thumbnail for an event with an image', () => {
    renderTable();

    expect(
      rowOf('Rock Night Live').getByRole('img', { name: 'Image for Rock Night Live' }),
    ).toHaveAttribute('src', resolveImageUrl('/uploads/poster.png')!);
  });

  it('shows a category placeholder for an event without one', () => {
    renderTable();

    expect(rowOf('Curtain Call').getByRole('img', { name: 'Theatre event' })).toBeInTheDocument();
  });

  it('falls back to the placeholder when a thumbnail cannot be loaded', () => {
    renderTable();

    fireEvent.error(
      rowOf('Rock Night Live').getByRole('img', { name: 'Image for Rock Night Live' }),
    );

    expect(rowOf('Rock Night Live').getByRole('img', { name: 'Concert event' })).toBeInTheDocument();
  });

  it('keeps the name cell text, the cell count and the action buttons as they were', () => {
    renderTable();

    const cells = rowOf('Rock Night Live').getAllByRole('cell');
    expect(cells).toHaveLength(8);
    expect(cells[1].textContent).toBe('Rock Night Live');
    expect(screen.getByRole('button', { name: 'Edit Rock Night Live' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Add seats to Rock Night Live' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete Rock Night Live' })).toBeInTheDocument();
  });
});

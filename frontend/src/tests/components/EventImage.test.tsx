import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { EventImage } from '../../components/EventImage';
import { resolveImageUrl } from '../../events/imageUrl';

type Props = ComponentProps<typeof EventImage>;

const element = (props: Partial<Props> = {}) => (
  <EventImage
    name="Rock Night Live"
    category="concert"
    imageUrl="/uploads/poster.png"
    className="h-40 w-full"
    {...props}
  />
);
const renderImage = (props: Partial<Props> = {}) => render(element(props));

const image = () => screen.getByRole('img', { name: 'Image for Rock Night Live' });
const placeholder = (name = 'Concert event') => screen.getByRole('img', { name });

describe('EventImage - with an image', () => {
  it('shows it with a descriptive alt text, loaded lazily from the resolved address', () => {
    renderImage();

    expect(image()).toHaveAttribute('src', resolveImageUrl('/uploads/poster.png')!);
    expect(image()).toHaveAttribute('loading', 'lazy');
    expect(screen.queryByRole('img', { name: 'Concert event' })).not.toBeInTheDocument();
  });

  it('keeps an external URL as it is', () => {
    renderImage({ imageUrl: 'https://cdn.example.com/p.png' });

    expect(image()).toHaveAttribute('src', 'https://cdn.example.com/p.png');
  });

  it('applies the given class names', () => {
    renderImage();

    expect(image()).toHaveClass('h-40', 'w-full');
  });
});

describe('EventImage - category placeholder', () => {
  it.each([[null], [undefined], ['']])('is shown instead when the image is %p', (imageUrl) => {
    renderImage({ imageUrl });

    expect(placeholder()).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Image for Rock Night Live' })).not.toBeInTheDocument();
  });

  it('is shown for an unsafe address, which is never rendered', () => {
    renderImage({ imageUrl: 'javascript:alert(1)' });

    expect(placeholder()).toBeInTheDocument();
  });

  it('names any category, including unusual ones', () => {
    renderImage({ imageUrl: null, category: 'workshop' });

    expect(placeholder('Workshop event')).toBeInTheDocument();
  });

  it('contains no text, so it cannot clash with text queries on the page', () => {
    renderImage({ imageUrl: null });

    expect(placeholder().textContent).toBe('');
  });

  it('applies the given class names', () => {
    renderImage({ imageUrl: null });

    expect(placeholder()).toHaveClass('h-40', 'w-full');
  });
});

describe('EventImage - when the image cannot be loaded', () => {
  it('falls back to the placeholder', () => {
    renderImage();

    fireEvent.error(image());

    expect(placeholder()).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Image for Rock Night Live' })).not.toBeInTheDocument();
  });

  it('stays on the placeholder when re-rendered with the same address', () => {
    const { rerender } = renderImage();
    fireEvent.error(image());

    rerender(element());

    expect(placeholder()).toBeInTheDocument();
  });

  it('tries again when the address changes', () => {
    const { rerender } = renderImage();
    fireEvent.error(image());

    rerender(element({ imageUrl: '/uploads/other.png' }));

    expect(image()).toHaveAttribute('src', resolveImageUrl('/uploads/other.png')!);
  });
});

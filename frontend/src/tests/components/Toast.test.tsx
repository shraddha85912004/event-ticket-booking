import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { Toast } from '../../components/Toast';

const MESSAGE = 'Deleted "Rock Night Live".';

function renderToast(props: Partial<ComponentProps<typeof Toast>> = {}) {
  const onDismiss = vi.fn();
  const view = render(<Toast message={MESSAGE} onDismiss={onDismiss} {...props} />);
  return { onDismiss, ...view };
}

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

const dismissButton = () => screen.getByRole('button', { name: 'Dismiss notification' });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Toast - content', () => {
  it('shows the message as a polite status', () => {
    renderToast();

    expect(screen.getByRole('status')).toHaveTextContent(MESSAGE);
  });

  it('sits in the top-right corner of the screen', () => {
    renderToast();

    expect(screen.getByRole('status')).toHaveClass('fixed', 'top-4', 'right-4');
  });

  it('contains nothing but the message as text, so text queries stay exact', () => {
    renderToast();

    expect(screen.getByRole('status').textContent).toBe(MESSAGE);
  });

  it('can be dismissed at once with its button', () => {
    const { onDismiss } = renderToast();

    fireEvent.click(dismissButton());

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe('Toast - disappearing on its own', () => {
  it('dismisses itself after six seconds, once', () => {
    const { onDismiss } = renderToast();

    advance(5_999);
    expect(onDismiss).not.toHaveBeenCalled();
    advance(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    advance(60_000);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('uses a custom duration when one is given', () => {
    const { onDismiss } = renderToast({ duration: 1_000 });

    advance(999);
    expect(onDismiss).not.toHaveBeenCalled();
    advance(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('waits while the pointer is over it, then counts the full time again', () => {
    const { onDismiss } = renderToast({ duration: 1_000 });
    const toast = screen.getByRole('status');

    fireEvent.mouseEnter(toast);
    advance(30_000);
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.mouseLeave(toast);
    advance(999);
    expect(onDismiss).not.toHaveBeenCalled();
    advance(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('waits while keyboard focus is inside it, then counts the full time again', () => {
    const { onDismiss } = renderToast({ duration: 1_000 });

    act(() => dismissButton().focus());
    advance(30_000);
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => dismissButton().blur());
    advance(1_000);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('does not restart its countdown when the parent re-renders with a new callback', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Toast message={MESSAGE} onDismiss={first} duration={1_000} />);

    advance(600);
    rerender(<Toast message={MESSAGE} onDismiss={second} duration={1_000} />);
    advance(400);

    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it('starts over when it is replaced by a new toast (a different key)', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(
      <Toast key="1" message={MESSAGE} onDismiss={onDismiss} duration={1_000} />,
    );

    advance(600);
    rerender(<Toast key="2" message={MESSAGE} onDismiss={onDismiss} duration={1_000} />);
    advance(600);
    expect(onDismiss).not.toHaveBeenCalled();
    advance(400);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('never fires after it has been removed', () => {
    const { onDismiss, unmount } = renderToast({ duration: 1_000 });

    unmount();
    advance(10_000);

    expect(onDismiss).not.toHaveBeenCalled();
  });
});

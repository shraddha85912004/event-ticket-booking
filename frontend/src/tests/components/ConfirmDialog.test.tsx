import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { deferred } from '../helpers/eventFixtures';
import { apiError } from '../helpers/fixtures';

function renderDialog(onConfirm = vi.fn().mockResolvedValue(undefined)) {
  const onClose = vi.fn();
  render(
    <ConfirmDialog
      title="Cancel this booking?"
      message="Your 2 tickets will go back on sale."
      confirmLabel="Yes, cancel"
      pendingLabel="Cancelling…"
      cancelLabel="Keep it"
      errorFallback="Could not cancel. Please try again."
      onConfirm={onConfirm}
      onClose={onClose}
    />,
  );
  return { onConfirm, onClose, user: userEvent.setup() };
}

const confirmButton = () => screen.getByRole('button', { name: 'Yes, cancel' });

describe('ConfirmDialog - content', () => {
  it('is an alert dialog named by its title and described by its message', () => {
    renderDialog();

    const dialog = screen.getByRole('alertdialog', { name: 'Cancel this booking?' });
    expect(dialog).toHaveAccessibleDescription('Your 2 tickets will go back on sale.');
    expect(confirmButton()).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Keep it' })).toBeEnabled();
  });

  it('focuses the safe button, so Enter cannot confirm by accident', () => {
    renderDialog();

    expect(screen.getByRole('button', { name: 'Keep it' })).toHaveFocus();
  });
});

describe('ConfirmDialog - closing without confirming', () => {
  it('closes with the safe button and never confirms', async () => {
    const { user, onConfirm, onClose } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Keep it' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('closes with the Escape key', async () => {
    const { user, onConfirm, onClose } = renderDialog();

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('ConfirmDialog - confirming', () => {
  it('runs the action once and closes when it succeeds', async () => {
    const { user, onConfirm, onClose } = renderDialog();

    await user.click(confirmButton());

    expect(onConfirm).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('disables both buttons while working and ignores Escape and extra clicks', async () => {
    const pending = deferred<void>();
    const { user, onConfirm, onClose } = renderDialog(vi.fn().mockReturnValue(pending.promise));

    await user.click(confirmButton());
    await user.click(screen.getByRole('button', { name: 'Cancelling…' }));
    await user.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: 'Cancelling…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Keep it' })).toBeDisabled();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    pending.resolve();
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});

describe('ConfirmDialog - failures', () => {
  it("shows the server's message, stays open and can be retried", async () => {
    const { user, onClose } = renderDialog(
      vi.fn().mockRejectedValue(apiError(409, 'This booking is already cancelled')),
    );

    await user.click(confirmButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('This booking is already cancelled');
    expect(onClose).not.toHaveBeenCalled();
    expect(confirmButton()).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Keep it' })).toBeEnabled();
  });

  it('shows the fallback message for an unexpected error, never its raw text', async () => {
    const { user } = renderDialog(vi.fn().mockRejectedValue(new Error('TypeError: x is undefined')));

    await user.click(confirmButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not cancel. Please try again.');
    expect(screen.queryByText(/TypeError/)).not.toBeInTheDocument();
  });

  it('clears the old error when the user tries again', async () => {
    const retry = deferred<void>();
    const { user } = renderDialog(
      vi
        .fn()
        .mockRejectedValueOnce(apiError(409, 'This booking is already cancelled'))
        .mockReturnValueOnce(retry.promise),
    );
    await user.click(confirmButton());
    await screen.findByRole('alert');

    await user.click(confirmButton());

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    retry.resolve();
  });
});

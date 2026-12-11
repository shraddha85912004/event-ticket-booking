import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { loadSession } from '../../auth/authStorage';
import { Navbar } from '../../components/Navbar';
import { adminSession, userSession } from '../helpers/fixtures';
import { renderWithProviders } from '../helpers/render';

const renderNavbar = (session?: typeof userSession) => renderWithProviders(<Navbar />, { session });

describe('Navbar - visitor', () => {
  it('shows the brand with login and register links only', () => {
    renderNavbar();

    expect(screen.getByRole('link', { name: 'Eventora' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register');
    expect(screen.queryByRole('link', { name: 'My Bookings' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Log out' })).not.toBeInTheDocument();
  });
});

describe('Navbar - logged-in user', () => {
  it('shows the user links, their name and a logout button', () => {
    renderNavbar(userSession);

    expect(screen.getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'My Bookings' })).toHaveAttribute('href', '/bookings');
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Register' })).not.toBeInTheDocument();
  });

  it('does not show the admin link to a regular user', () => {
    renderNavbar(userSession);

    expect(screen.queryByRole('link', { name: 'Manage events' })).not.toBeInTheDocument();
  });

  it('logs out and goes back to the visitor links', async () => {
    renderNavbar(userSession);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Log out' }));

    expect(loadSession()).toBeNull();
    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Log out' })).not.toBeInTheDocument();
  });
});

describe('Navbar - admin', () => {
  it('also shows the event management link', () => {
    renderNavbar(adminSession);

    expect(screen.getByRole('link', { name: 'Manage events' })).toHaveAttribute('href', '/admin/events');
    expect(screen.getByRole('link', { name: 'My Bookings' })).toBeInTheDocument();
  });
});

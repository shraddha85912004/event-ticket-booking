import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getMyBookings } from '../../api/bookings';
import { listUpcoming } from '../../api/events';
import { AppRoutes } from '../../routes/AppRoutes';
import { adminSession, userSession } from '../helpers/fixtures';
import { renderWithProviders } from '../helpers/render';

vi.mock('../../api/events');
vi.mock('../../api/bookings');

beforeEach(() => {
  vi.mocked(listUpcoming).mockResolvedValue([]);
  vi.mocked(getMyBookings).mockResolvedValue([]);
});

const renderApp = (route: string, session?: typeof userSession) =>
  renderWithProviders(<AppRoutes />, { route, session });

const heading = (name: string) => screen.getByRole('heading', { name });

describe('AppRoutes - visitors', () => {
  it.each(['/', '/bookings', '/admin/events'])('sends a visitor from %s to the login page', (route) => {
    renderApp(route);

    expect(heading('Log in')).toBeInTheDocument();
  });

  it('lets a visitor open the registration page', () => {
    renderApp('/register');

    expect(heading('Create your account')).toBeInTheDocument();
  });
});

describe('AppRoutes - logged-in users', () => {
  it('shows the events page at the root', () => {
    renderApp('/', userSession);

    expect(heading('Upcoming events')).toBeInTheDocument();
  });

  it('shows their bookings', () => {
    renderApp('/bookings', userSession);

    expect(heading('My bookings')).toBeInTheDocument();
  });

  it('denies access to the admin area', () => {
    renderApp('/admin/events', userSession);

    expect(heading('Access denied')).toBeInTheDocument();
  });

  it('moves them away from the login page', () => {
    renderApp('/login', userSession);

    expect(heading('Upcoming events')).toBeInTheDocument();
  });

  it('logs out to the login page', async () => {
    renderApp('/bookings', userSession);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Log out' }));

    expect(heading('Log in')).toBeInTheDocument();
  });
});

describe('AppRoutes - admins', () => {
  it('shows the event management page', () => {
    renderApp('/admin/events', adminSession);

    expect(heading('Manage events')).toBeInTheDocument();
  });
});

describe('AppRoutes - layout and unknown pages', () => {
  it('shows the navbar on protected pages', () => {
    renderApp('/', userSession);

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('omits the navbar on authentication pages', () => {
    renderApp('/register');

    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
  });

  it('shows a not-found page with a way back', () => {
    renderApp('/no/such/page', userSession);

    expect(heading('Page not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to events/i })).toHaveAttribute('href', '/');
  });
});

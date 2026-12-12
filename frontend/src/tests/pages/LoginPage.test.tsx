import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouterProps, Route, Routes } from 'react-router-dom';
import { loginRequest } from '../../api/auth';
import { loadSession } from '../../auth/authStorage';
import { LoginPage } from '../../pages/LoginPage';
import type { AuthResponse } from '../../types/api';
import { apiError, userSession } from '../helpers/fixtures';
import { renderWithProviders } from '../helpers/render';

vi.mock('../../api/auth');

type RouterEntry = NonNullable<MemoryRouterProps['initialEntries']>[number];

function renderLogin(route: RouterEntry = '/login', session?: AuthResponse) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<p>Events page</p>} />
      <Route path="/bookings" element={<p>Bookings page</p>} />
    </Routes>,
    { route, session },
  );
}

async function submitLogin(email: string, password: string) {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Log in' }));
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('LoginPage', () => {
  it('shows the form with a link to registration', () => {
    renderLogin();

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute('href', '/register');
  });

  it('logs in with the trimmed email and goes to the events page', async () => {
    vi.mocked(loginRequest).mockResolvedValue(userSession);
    renderLogin();

    await submitLogin('  alice@example.com ', 'Password123');

    expect(await screen.findByText('Events page')).toBeInTheDocument();
    expect(loginRequest).toHaveBeenCalledWith({ email: 'alice@example.com', password: 'Password123' });
    expect(loadSession()).toEqual(userSession);
  });

  it('returns the user to the page they were trying to open', async () => {
    vi.mocked(loginRequest).mockResolvedValue(userSession);
    renderLogin({ pathname: '/login', state: { from: { pathname: '/bookings' } } });

    await submitLogin('alice@example.com', 'Password123');

    expect(await screen.findByText('Bookings page')).toBeInTheDocument();
  });

  it("shows the server's message when the login is rejected", async () => {
    vi.mocked(loginRequest).mockRejectedValue(apiError(401, 'Invalid email or password'));
    renderLogin();

    await submitLogin('alice@example.com', 'WrongPassword1');

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('alice@example.com');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
    expect(loadSession()).toBeNull();
  });

  it('asks for both fields without calling the API', async () => {
    renderLogin();

    await submitLogin('', '');

    expect(screen.getByText('Enter your email address')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInvalid();
    expect(screen.getByLabelText('Password')).toBeInvalid();
    expect(loginRequest).not.toHaveBeenCalled();
  });

  it('rejects a malformed email without calling the API', async () => {
    renderLogin();

    await submitLogin('not-an-email', 'Password123');

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(loginRequest).not.toHaveBeenCalled();
  });

  it('disables the button while logging in and sends the request only once', async () => {
    let finishLogin!: (value: AuthResponse) => void;
    vi.mocked(loginRequest).mockReturnValue(new Promise((resolve) => (finishLogin = resolve)));
    renderLogin();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123');

    await user.click(screen.getByRole('button', { name: 'Log in' }));
    await user.click(screen.getByRole('button', { name: /logging in/i }));

    expect(screen.getByRole('button', { name: /logging in/i })).toBeDisabled();
    expect(loginRequest).toHaveBeenCalledTimes(1);

    finishLogin(userSession);
    expect(await screen.findByText('Events page')).toBeInTheDocument();
  });

  it('sends a user who is already logged in away from the form', () => {
    renderLogin('/login', userSession);

    expect(screen.getByText('Events page')).toBeInTheDocument();
  });
});

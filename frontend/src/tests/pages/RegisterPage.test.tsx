import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { registerRequest } from '../../api/auth';
import { loadSession } from '../../auth/authStorage';
import { RegisterPage } from '../../pages/RegisterPage';
import type { AuthResponse } from '../../types/api';
import { apiError, userSession } from '../helpers/fixtures';
import { renderWithProviders } from '../helpers/render';

vi.mock('../../api/auth');

function renderRegister(session?: AuthResponse) {
  return renderWithProviders(
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<p>Events page</p>} />
    </Routes>,
    { route: '/register', session },
  );
}

async function submitRegistration(name: string, email: string, password: string) {
  const user = userEvent.setup();
  if (name) await user.type(screen.getByLabelText('Name'), name);
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('RegisterPage', () => {
  it('shows the form with a link to login', () => {
    renderRegister();

    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  });

  it('registers with trimmed name and email, logs in and goes to the events page', async () => {
    vi.mocked(registerRequest).mockResolvedValue(userSession);
    renderRegister();

    await submitRegistration(' Alice ', ' alice@example.com ', 'Password123');

    expect(await screen.findByText('Events page')).toBeInTheDocument();
    expect(registerRequest).toHaveBeenCalledWith({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123',
    });
    expect(loadSession()).toEqual(userSession);
  });

  it("shows the server's message when registration is rejected", async () => {
    vi.mocked(registerRequest).mockRejectedValue(apiError(409, 'This email is already registered'));
    renderRegister();

    await submitRegistration('Alice', 'alice@example.com', 'Password123');

    expect(await screen.findByRole('alert')).toHaveTextContent('This email is already registered');
    expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled();
    expect(loadSession()).toBeNull();
  });

  it('asks for every field without calling the API', async () => {
    renderRegister();

    await submitRegistration('', '', '');

    expect(screen.getByText('Enter your name')).toBeInTheDocument();
    expect(screen.getByText('Enter your email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(registerRequest).not.toHaveBeenCalled();
  });

  it('rejects a malformed email', async () => {
    renderRegister();

    await submitRegistration('Alice', 'alice@', 'Password123');

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(registerRequest).not.toHaveBeenCalled();
  });

  it('rejects a password shorter than 8 characters', async () => {
    renderRegister();

    await submitRegistration('Alice', 'alice@example.com', 'short1');

    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(registerRequest).not.toHaveBeenCalled();
  });

  it('disables the button while registering and sends the request only once', async () => {
    let finishRegistration!: (value: AuthResponse) => void;
    vi.mocked(registerRequest).mockReturnValue(new Promise((resolve) => (finishRegistration = resolve)));
    renderRegister();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Name'), 'Alice');
    await user.type(screen.getByLabelText('Email'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123');

    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await user.click(screen.getByRole('button', { name: /creating account/i }));

    expect(screen.getByRole('button', { name: /creating account/i })).toBeDisabled();
    expect(registerRequest).toHaveBeenCalledTimes(1);

    finishRegistration(userSession);
    expect(await screen.findByText('Events page')).toBeInTheDocument();
  });

  it('sends a user who is already logged in away from the form', () => {
    renderRegister(userSession);

    expect(screen.getByText('Events page')).toBeInTheDocument();
  });
});

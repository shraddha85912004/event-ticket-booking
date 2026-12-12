import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../../routes/ProtectedRoute';
import { adminSession, userSession } from '../helpers/fixtures';
import { LoginProbe } from '../helpers/LoginProbe';
import { renderWithProviders } from '../helpers/render';

const renderGuarded = (route: string, session?: typeof userSession) =>
  renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginProbe />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/bookings" element={<p>Secret bookings</p>} />
      </Route>
    </Routes>,
    { route, session },
  );

describe('ProtectedRoute', () => {
  it('sends a visitor to the login page and remembers where they were going', () => {
    renderGuarded('/bookings');

    expect(screen.getByText('Login page (from: /bookings)')).toBeInTheDocument();
    expect(screen.queryByText('Secret bookings')).not.toBeInTheDocument();
  });

  it('shows the page to a logged-in user', () => {
    renderGuarded('/bookings', userSession);

    expect(screen.getByText('Secret bookings')).toBeInTheDocument();
  });

  it('shows the page to an admin too', () => {
    renderGuarded('/bookings', adminSession);

    expect(screen.getByText('Secret bookings')).toBeInTheDocument();
  });
});

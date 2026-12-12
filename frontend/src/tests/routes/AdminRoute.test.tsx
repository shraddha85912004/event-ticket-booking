import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { AdminRoute } from '../../routes/AdminRoute';
import { adminSession, userSession } from '../helpers/fixtures';
import { LoginProbe } from '../helpers/LoginProbe';
import { renderWithProviders } from '../helpers/render';

const renderGuarded = (route: string, session?: typeof userSession) =>
  renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginProbe />} />
      <Route element={<AdminRoute />}>
        <Route path="/admin/events" element={<p>Admin dashboard</p>} />
      </Route>
    </Routes>,
    { route, session },
  );

describe('AdminRoute', () => {
  it('sends a visitor to the login page and remembers where they were going', () => {
    renderGuarded('/admin/events');

    expect(screen.getByText('Login page (from: /admin/events)')).toBeInTheDocument();
    expect(screen.queryByText('Admin dashboard')).not.toBeInTheDocument();
  });

  it('tells a regular user they have no access instead of showing the page', () => {
    renderGuarded('/admin/events', userSession);

    expect(screen.getByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.getByText(/admin access required/i)).toBeInTheDocument();
    expect(screen.queryByText('Admin dashboard')).not.toBeInTheDocument();
  });

  it('shows the page to an admin', () => {
    renderGuarded('/admin/events', adminSession);

    expect(screen.getByText('Admin dashboard')).toBeInTheDocument();
  });
});

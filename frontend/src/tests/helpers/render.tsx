import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, MemoryRouterProps } from 'react-router-dom';
import { AuthProvider } from '../../auth/AuthProvider';
import { saveSession, Session } from '../../auth/authStorage';

type Route = NonNullable<MemoryRouterProps['initialEntries']>[number];

interface RenderOptions {
  route?: Route;
  session?: Session;
}

/** Renders inside AuthProvider and MemoryRouter, optionally pre-seeded with a session. */
export function renderWithProviders(ui: ReactElement, { route = '/', session }: RenderOptions = {}) {
  if (session) saveSession(session);

  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </AuthProvider>,
  );
}

import { render, screen } from '@testing-library/react';
import App from '../App';

describe('App', () => {
  it('shows the login page to a visitor', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });
});

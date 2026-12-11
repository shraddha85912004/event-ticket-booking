import { render, screen } from '@testing-library/react';
import App from '../App';

describe('App', () => {
  it('renders the Eventora brand heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /eventora/i })).toBeInTheDocument();
  });
});

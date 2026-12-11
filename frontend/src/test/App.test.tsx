import { render, screen } from '@testing-library/react';
import { App } from '../App';

describe('App', () => {
  it('renders application foundation heading', () => {
    render(<App />);
    expect(screen.getByText(/StagePass Event Ticket Booking/i)).toBeInTheDocument();
  });
});

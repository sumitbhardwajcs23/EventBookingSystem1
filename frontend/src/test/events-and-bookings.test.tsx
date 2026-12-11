import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { App } from '../App';
import { mockDb, mockRegularUser, server } from './mswServer';

function signInAsRegularUser() {
  localStorage.setItem(
    'stagepass_auth',
    JSON.stringify({ token: 'mock-user-jwt', user: mockRegularUser }),
  );
}

describe('Event discovery, filters, booking modal, and My Bookings', () => {
  it('renders event cards with urgency cue, disabled sold-out and started buttons, and handles empty/error states', async () => {
    signInAsRegularUser();
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(await screen.findByText('Indie Rock Night')).toBeInTheDocument();
    expect(screen.getByText(/only 5 left/i)).toBeInTheDocument();

    const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
    expect(soldOutBtn).toBeDisabled();

    const startedBtn = screen.getByRole('button', { name: /started/i });
    expect(startedBtn).toBeDisabled();

    // Error state on API failure
    server.use(
      http.get('http://localhost:4000/api/events', () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL_ERROR', message: 'Server error' } },
          { status: 500 },
        ),
      ),
    );
    const user = userEvent.setup();
    window.history.pushState({}, '', '/?page=2');
    render(<App />);
    expect(await screen.findByText(/unable to load events/i)).toBeInTheDocument();
    void user;
  });

  it('synchronizes search and filters with URL query params and renders empty state', async () => {
    signInAsRegularUser();
    window.history.pushState({}, '', '/');
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Indie Rock Night');

    await user.type(screen.getByPlaceholderText(/search events or venues/i), 'Sufi');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');

    await waitFor(() => {
      expect(window.location.search).toContain('q=Sufi');
      expect(window.location.search).toContain('category=concert');
    });
    expect(await screen.findByText('Sufi Evening')).toBeInTheDocument();
    expect(screen.queryByText('Indie Rock Night')).not.toBeInTheDocument();

    await user.clear(screen.getByPlaceholderText(/search events or venues/i));
    await user.type(screen.getByPlaceholderText(/search events or venues/i), 'NonExistentShow');
    expect(await screen.findByText(/no events match your filters/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(await screen.findByText('Indie Rock Night')).toBeInTheDocument();
  });

  it('enforces stepper min/max, live total, books tickets, and shows API errors', async () => {
    signInAsRegularUser();
    window.history.pushState({}, '', '/');
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Sufi Evening');
    const sufiCard = screen.getByText('Sufi Evening').closest('article')!;
    await user.click(within(sufiCard).getByRole('button', { name: /book tickets/i }));

    const dialog = await screen.findByRole('dialog');
    const decBtn = within(dialog).getByRole('button', { name: /decrease tickets/i });
    const incBtn = within(dialog).getByRole('button', { name: /increase tickets/i });

    expect(decBtn).toBeDisabled();
    expect(within(dialog).getByText('₹999')).toBeInTheDocument();

    // Increase up to max (5)
    for (let i = 0; i < 4; i++) {
      await user.click(incBtn);
    }
    expect(incBtn).toBeDisabled();
    expect(within(dialog).getByText('₹4,995')).toBeInTheDocument();

    // Reset back to 2 tickets and test error handling first
    for (let i = 0; i < 3; i++) {
      await user.click(decBtn);
    }
    server.use(
      http.post(
        'http://localhost:4000/api/events/e2222222-2222-4222-8222-222222222222/book',
        () =>
          HttpResponse.json(
            { error: { code: 'INSUFFICIENT_SEATS', message: 'Not enough seats' } },
            { status: 409 },
          ),
        { once: true },
      ),
    );
    await user.click(within(dialog).getByRole('button', { name: /confirm booking/i }));
    expect(
      await within(dialog).findByText(/someone just booked the last seats/i),
    ).toBeInTheDocument();

    // Now succeed
    await user.click(within(dialog).getByRole('button', { name: /confirm booking/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText(/only 3 left/i)).toBeInTheDocument();
  });

  it('displays My Bookings, shows Cancel only when canCancel is true, and confirms cancellation', async () => {
    signInAsRegularUser();
    mockDb.bookings.push({
      id: 'b2222222-2222-4222-8222-222222222222',
      eventId: 'e4444444-4444-4444-8444-444444444444',
      event: {
        name: 'Already Started Gala',
        venue: 'Prithvi Theatre, Mumbai',
        eventDate: new Date(Date.now() - 3600_000).toISOString(),
        eventCode: 'PAST-001',
      },
      tickets: 1,
      unitPrice: 800,
      totalPrice: 800,
      bookedAt: new Date(Date.now() - 86400_000).toISOString(),
      status: 'confirmed',
      cancelledAt: null,
      canCancel: false,
    });

    window.history.pushState({}, '', '/my-bookings');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Indie Rock Night')).toBeInTheDocument();
    expect(screen.getByText('Already Started Gala')).toBeInTheDocument();

    // Only one Cancel button should be rendered (the one with canCancel: true)
    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]!);
    const confirmDialog = await screen.findByRole('dialog');
    expect(within(confirmDialog).getByText(/cancel this booking/i)).toBeInTheDocument();

    await user.click(within(confirmDialog).getByRole('button', { name: /yes, cancel booking/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText(/cancelled/i)).toBeInTheDocument();
  });
});

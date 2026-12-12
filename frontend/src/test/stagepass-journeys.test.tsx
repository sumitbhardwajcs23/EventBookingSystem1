import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { mockAdminUser, mockRegularUser } from './mswServer';

describe('StagePass End-to-End User Journeys', () => {
  it('renders StagePass landing page sections for guests without authentication', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /discover events\. book tickets\. make memories\./i }),
    ).toBeInTheDocument();

    // 8 categories
    const catSection = screen.getByLabelText(/browse by category/i);
    for (const label of [
      'Music & Concerts',
      'Sports',
      'Theatre',
      'Comedy',
      'Conferences',
      'Festivals',
      'Workshops',
      'Arts & Culture',
    ]) {
      expect(within(catSection).getByRole('button', { name: label })).toBeInTheDocument();
    }

    // Popular / Featured Events fetched from backend
    expect((await screen.findAllByText('Indie Rock Night')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sufi Evening').length).toBeGreaterThan(0);

    // Why Choose StagePass + Nav
    expect(screen.getByText('Secure Ticket Booking')).toBeInTheDocument();
    expect(screen.getByText('Real-Time Availability')).toBeInTheDocument();
    expect(screen.getByText('Reliable Customer Support')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: /primary navigation/i });
    expect(within(nav).getByRole('link', { name: /explore events/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /login/i })).toBeInTheDocument();
  });

  it('allows guests to search from Hero and filter events by city on /events', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    expect((await screen.findAllByText('Indie Rock Night')).length).toBeGreaterThan(0);

    const searchForm = screen.getByRole('form', { name: /search events/i });
    const citySelect = within(searchForm).getByLabelText('All Cities');
    await waitFor(() => {
      expect(within(citySelect).getByRole('option', { name: 'Mumbai' })).toBeInTheDocument();
    });

    await user.selectOptions(citySelect, 'Mumbai');
    await user.click(within(searchForm).getByRole('button', { name: /search events/i }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/events');
      expect(window.location.search).toContain('city=Mumbai');
    });

    expect(await screen.findByText('Midnight Jazz Session')).toBeInTheDocument();
    expect(screen.queryByText('Indie Rock Night')).not.toBeInTheDocument();
  });

  it('redirects guest clicking Login to Book Now, preserves selected event & quantity, and completes booking after sign in', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/events/e1111111-1111-4111-8111-111111111111');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Indie Rock Night' })).toBeInTheDocument();
    expect(screen.getByText(/bhishma pitamah marg/i)).toBeInTheDocument();

    const incBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(incBtn);
    await user.click(incBtn);
    expect(screen.getByTestId('selected-tickets-count')).toHaveTextContent('3');

    await user.click(screen.getByRole('button', { name: /login to book tickets/i }));

    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(window.location.search).toContain('redirect=');
    expect(window.location.search).toContain('tickets=3');

    await user.type(screen.getByLabelText(/^email$/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password1');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    // Returns to event details with 3 tickets still selected
    expect(await screen.findByRole('heading', { name: 'Indie Rock Night' })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('selected-tickets-count')).toHaveTextContent('3');
    });

    await user.click(screen.getByRole('button', { name: /^book tickets$/i }));
    expect(await screen.findByText(/booking confirmed!/i)).toBeInTheDocument();
    expect(screen.getByText(/tickets: 3/i)).toBeInTheDocument();
  });

  it('renders user profile page via /auth/me and logs out cleanly', async () => {
    localStorage.setItem(
      'stagepass_auth',
      JSON.stringify({ token: 'mock-user-jwt', user: mockRegularUser }),
    );
    const user = userEvent.setup();
    window.history.pushState({}, '', '/profile');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Asha Rao' })).toBeInTheDocument();
    expect(screen.getByText('asha@example.com')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /logout/i }));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
      expect(localStorage.getItem('stagepass_auth')).toBeNull();
    });
  });

  it('provides Admin stats, All Bookings view, Categories management, and /admin/events/new', async () => {
    localStorage.setItem(
      'stagepass_auth',
      JSON.stringify({ token: 'mock-admin-jwt', user: mockAdminUser }),
    );
    const user = userEvent.setup();
    window.history.pushState({}, '', '/admin');
    render(<App />);

    expect(await screen.findByText(/confirmed revenue/i)).toBeInTheDocument();
    expect(
      within(screen.getByLabelText(/platform statistics/i)).getByText('₹2,998'),
    ).toBeInTheDocument();

    // Switch to All Bookings tab
    await user.click(screen.getByRole('tab', { name: /all bookings/i }));
    expect(await screen.findByText('asha@example.com')).toBeInTheDocument();
    expect(screen.getByText('CON-001 • JLN Stadium, Delhi')).toBeInTheDocument();

    // Switch to Categories tab & add a new category
    await user.click(screen.getByRole('tab', { name: /categories/i }));
    expect(await screen.findByText('Music & Concerts')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/slug/i), 'classical');
    await user.type(screen.getByLabelText(/display name/i), 'Classical Concerts');
    await user.click(screen.getByRole('button', { name: /add category/i }));

    expect(await screen.findByText('Classical Concerts')).toBeInTheDocument();

    // Navigate to standalone /admin/events/new page
    await user.click(screen.getByRole('link', { name: /create event/i }));
    expect(await screen.findByRole('heading', { name: /create new event/i })).toBeInTheDocument();
  });

  it('toggles responsive mobile menu navigation', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/about');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /about stagepass/i }),
    ).toBeInTheDocument();

    const menuBtn = screen.getByRole('button', { name: /toggle navigation menu/i });
    await user.click(menuBtn);
    expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
  });
});

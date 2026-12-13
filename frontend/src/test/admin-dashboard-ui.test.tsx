import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { App } from '../App';
import { mockAdminUser, mockRegularUser, server } from './mswServer';

function signInAsAdmin() {
  localStorage.setItem(
    'stagepass_auth',
    JSON.stringify({ token: 'mock-admin-jwt', user: mockAdminUser }),
  );
}

function signInAsUser() {
  localStorage.setItem(
    'stagepass_auth',
    JSON.stringify({ token: 'mock-user-jwt', user: mockRegularUser }),
  );
}

describe('StagePass Admin Dashboard UI', () => {
  it('blocks non-admin users from new admin routes', async () => {
    signInAsUser();
    window.history.pushState({}, '', '/admin/users');
    render(<App />);

    expect(await screen.findByText(/Book Tickets\./i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /users management/i })).not.toBeInTheDocument();
  });

  it('renders admin sidebar navigation, top utilities, notifications, and logs out', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText(/Welcome back, Raj!/i)).toBeInTheDocument();

    const sidebar = screen.getByRole('navigation', { name: /admin sidebar/i });
    expect(within(sidebar).getByRole('link', { name: /^dashboard$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: /^events$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: /^bookings$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: /^users$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: /offers & promotions/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: /^reports$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: /^settings$/i })).toBeInTheDocument();

    // Notifications popover opens
    await user.click(screen.getByRole('button', { name: /notifications/i }));
    expect(await screen.findByText(/recent activity & alerts/i)).toBeInTheDocument();

    // Logout button works
    await user.click(screen.getByRole('button', { name: /^logout$/i }));
    await waitFor(() => {
      expect(localStorage.getItem('stagepass_auth')).toBeNull();
    });
  });

  it('displays overview KPI cards, Revenue Analytics SVG chart with range toggles, Top Events, Ticket Inventory, and Quick Actions', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText(/total revenue/i)).toBeInTheDocument();
    expect(screen.getByText(/registered users/i)).toBeInTheDocument();
    expect(screen.getByTestId('revenue-chart-svg')).toBeInTheDocument();
    expect(screen.getByText(/top events/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /ticket inventory/i })).toBeInTheDocument();
    expect(screen.getByText(/quick actions/i)).toBeInTheDocument();
    expect(screen.getByText(/system online/i)).toBeInTheDocument();

    // Switch Revenue Analytics range
    await user.click(screen.getByRole('button', { name: /^7 days$/i }));
    expect(screen.getByRole('button', { name: /^7 days$/i })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /^90 days$/i }));
    expect(screen.getByRole('button', { name: /^90 days$/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('supports Events filtering and publish/unpublish toggle on /admin/events', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/events');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Indie Rock Night')).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search events');
    await user.type(searchInput, 'Sufi');
    await waitFor(() => {
      expect(screen.getByText('Sufi Evening')).toBeInTheDocument();
      expect(screen.queryByText('Indie Rock Night')).not.toBeInTheDocument();
    });

    await user.clear(searchInput);
    expect(await screen.findByText('Indie Rock Night')).toBeInTheDocument();

    const row = screen.getByText('Sufi Evening').closest('tr')!;
    await user.click(within(row).getByRole('button', { name: /unpublish/i }));
    await waitFor(() => {
      expect(within(row).getByRole('button', { name: /^publish$/i })).toBeInTheDocument();
    });
  });

  it('supports Bookings filtering and details modal on /admin/bookings', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/bookings');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('heading', { name: /bookings management/i })).toBeInTheDocument();
    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /view details/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('asha@example.com')).toBeInTheDocument();
    expect(within(dialog).getByText('Indie Rock Night')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /close/i }));

    await user.type(screen.getByPlaceholderText(/search bookings/i), 'zzzz-no-match');
    expect(await screen.findByText(/no bookings found/i)).toBeInTheDocument();
  });

  it('supports Users search, active status toggle, and role change on /admin/users', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/users');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('heading', { name: /users management/i })).toBeInTheDocument();
    expect(await screen.findByText('Priya Sharma')).toBeInTheDocument();

    const row = screen.getByText('Priya Sharma').closest('tr')!;
    await user.click(within(row).getByRole('button', { name: /deactivate/i }));
    await waitFor(() => {
      expect(within(row).getByText(/inactive/i)).toBeInTheDocument();
    });

    await user.selectOptions(within(row).getByLabelText(/role for priya sharma/i), 'ADMIN');
    await waitFor(() => {
      expect(within(row).getByLabelText(/role for priya sharma/i)).toHaveValue('ADMIN');
    });
  });

  it('supports Offers CRUD on /admin/offers', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/offers');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('heading', { name: /offers & promotions/i })).toBeInTheDocument();
    expect(await screen.findByText('EARLYBIRD15')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create offer/i }));
    const dialog = await screen.findByRole('dialog');

    await user.type(within(dialog).getByLabelText(/promo code/i), 'MONSOON25');
    await user.type(within(dialog).getByLabelText(/^title$/i), 'Monsoon Fest Offer');
    await user.type(within(dialog).getByLabelText(/description/i), 'Flat 25% discount promo.');
    await user.type(within(dialog).getByLabelText(/badge text/i), 'MONSOON');
    await user.type(within(dialog).getByLabelText(/discount label/i), '25% OFF');
    await user.click(within(dialog).getByRole('button', { name: /save offer/i }));

    expect(await screen.findByText('MONSOON25')).toBeInTheDocument();

    const createdCard =
      screen.getByText('MONSOON25').closest('tr') ??
      screen.getByText('MONSOON25').closest('[data-testid="promo-card"]')!;
    await user.click(within(createdCard as HTMLElement).getByRole('button', { name: /delete/i }));
    const confirmDialog = await screen.findByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: /delete offer/i }));
    await waitFor(() => {
      expect(screen.queryByText('MONSOON25')).not.toBeInTheDocument();
    });
  });

  it('renders Reports metrics with CSV export and Settings password change', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/reports');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('heading', { name: /reports & analytics/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export csv/i })).toBeInTheDocument();

    const sidebar = screen.getByRole('navigation', { name: /admin sidebar/i });
    await user.click(within(sidebar).getByRole('link', { name: /^settings$/i }));

    expect(await screen.findByRole('heading', { name: /admin settings/i })).toBeInTheDocument();
    await user.type(screen.getByLabelText(/current password/i), 'AdminPass1');
    await user.type(screen.getByLabelText(/^new password$/i), 'AdminPass2');
    await user.type(screen.getByLabelText(/confirm new password/i), 'AdminPass2');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(await screen.findByText(/password updated successfully/i)).toBeInTheDocument();
  });

  it('renders /admin cleanly with real backend stats shape (availableSeats, soldSeats, empty topEvents)', async () => {
    signInAsAdmin();
    server.use(
      http.get('http://localhost:4000/api/admin/stats', () =>
        HttpResponse.json({
          totalEvents: 45,
          upcomingEvents: 44,
          totalBookings: 0,
          confirmedBookings: 0,
          totalTicketsSold: 0,
          totalRevenue: 0,
          registeredUsers: 1,
          activeUsers: 1,
          range: '30d',
          periodRevenue: 0,
          previousRevenue: 0,
          categoryBreakdown: [{ category: 'sports', eventCount: 8 }],
          revenueSeries: [{ date: '2026-12-10', label: 'Dec 10', revenue: 0, bookings: 0 }],
          topEvents: [],
          inventorySummary: [
            {
              category: 'sports',
              avgPrice: 830.25,
              totalSeats: 4820,
              availableSeats: 3580,
              soldSeats: 1240,
              salesRate: 26,
            },
          ],
        }),
      ),
    );
    window.history.pushState({}, '', '/admin');
    render(<App />);

    expect(await screen.findByText(/3,580 seats/i)).toBeInTheDocument();
    expect(screen.getByText(/26% sold/i)).toBeInTheDocument();
  });
});

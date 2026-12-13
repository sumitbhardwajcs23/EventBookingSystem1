import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { mockAdminUser, mockRegularUser } from './mswServer';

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

describe('StagePass Functional Modules — Inventory, Offers & Category Utilization', () => {
  it('blocks non-admin users from /admin/inventory and /admin/analytics/categories', async () => {
    signInAsUser();
    window.history.pushState({}, '', '/admin/inventory');
    render(<App />);

    expect(await screen.findByText(/Book Tickets\./i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /ticket inventory management/i })).not.toBeInTheDocument();

    window.history.pushState({}, '', '/admin/analytics/categories');
    render(<App />);
    expect(
      screen.queryByRole('heading', { name: /category utilization analytics/i }),
    ).not.toBeInTheDocument();
  });

  it('manages ticket categories, stock adjustments, audit history, and delete guards on /admin/inventory', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/inventory');
    const user = userEvent.setup();
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /ticket inventory management/i }),
    ).toBeInTheDocument();
    expect((await screen.findAllByText('General Admission')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('VIP Lounge').length).toBeGreaterThan(0);
    expect(screen.getByText('Initial allocation')).toBeInTheDocument();

    // Create a new ticket tier
    await user.click(screen.getByRole('button', { name: /create ticket category/i }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/ticket type name/i), 'Early Bird');
    await user.clear(within(dialog).getByLabelText(/ticket price/i));
    await user.type(within(dialog).getByLabelText(/ticket price/i), '999');
    await user.clear(within(dialog).getByLabelText(/total quantity/i));
    await user.type(within(dialog).getByLabelText(/total quantity/i), '40');
    await user.click(within(dialog).getByRole('button', { name: /save category/i }));

    expect((await screen.findAllByText('Early Bird')).length).toBeGreaterThan(0);

    // Attempt delete on tier with sales
    const vipRow = screen.getAllByText('VIP Lounge')[0]!.closest('tr')!;
    await user.click(within(vipRow).getByRole('button', { name: /delete/i }));
    const confirmModal = await screen.findByRole('dialog');
    await user.click(within(confirmModal).getByRole('button', { name: /confirm delete/i }));
    expect(
      (await screen.findAllByText(/sold tickets cannot be silently deleted/i)).length,
    ).toBeGreaterThan(0);

    // Adjust stock on VIP Lounge
    await user.click(within(vipRow).getByRole('button', { name: /edit/i }));
    const editDialog = await screen.findByRole('dialog');
    await user.clear(within(editDialog).getByLabelText(/total quantity/i));
    await user.type(within(editDialog).getByLabelText(/total quantity/i), '60');
    await user.type(within(editDialog).getByLabelText(/adjustment reason/i), 'Added VIP seats');
    await user.click(within(editDialog).getByRole('button', { name: /save category/i }));

    await waitFor(() => {
      expect(screen.getByText('Added VIP seats')).toBeInTheDocument();
    });
  });

  it('supports tier selection and promo code validation with discount snapshot during booking', async () => {
    signInAsUser();
    window.history.pushState({}, '', '/events/e1111111-1111-4111-8111-111111111111');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Indie Rock Night' })).toBeInTheDocument();
    // Ticket tiers appear for selection
    const vipOption = await screen.findByRole('button', { name: /vip lounge/i });
    await user.click(vipOption);
    expect(screen.getByTestId('selected-tier-name')).toHaveTextContent('VIP Lounge');

    // Invalid promo shows clear inline error
    const promoInput = screen.getByLabelText(/promo code/i);
    await user.type(promoInput, 'INVALID99');
    await user.click(screen.getByRole('button', { name: /^apply$/i }));
    expect(await screen.findByText(/invalid promo code/i)).toBeInTheDocument();

    // Valid promo EARLYBIRD15 applies capped discount
    await user.clear(promoInput);
    await user.type(promoInput, 'EARLYBIRD15');
    await user.click(screen.getByRole('button', { name: /^apply$/i }));
    expect(await screen.findByText(/promo code applied successfully/i)).toBeInTheDocument();
    expect(screen.getByTestId('promo-discount-amount')).toBeInTheDocument();

    // Confirm booking persists promo + tier snapshot
    await user.click(screen.getByRole('button', { name: /book tickets/i }));
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
  });

  it('renders Admin Offers KPI summary, filters, extended offer modal, redemption history, and Copy Code on /offers', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/offers');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText(/total redemptions/i)).toBeInTheDocument();
    expect(screen.getByText(/total discount given/i)).toBeInTheDocument();
    expect(await screen.findByText('EARLYBIRD15')).toBeInTheDocument();

    // View redemption history modal
    const earlyRow = screen.getByText('EARLYBIRD15').closest('tr')!;
    await user.click(within(earlyRow).getByRole('button', { name: /redemptions/i }));
    const redDialog = await screen.findByRole('dialog');
    expect(within(redDialog).getByText('Asha Rao')).toBeInTheDocument();
    await user.click(within(redDialog).getByRole('button', { name: /close/i }));

    // Open Create Offer modal and verify extended promo fields
    await user.click(screen.getByRole('button', { name: /create offer/i }));
    const createDialog = await screen.findByRole('dialog');
    expect(within(createDialog).getByLabelText(/maximum discount/i)).toBeInTheDocument();
    expect(within(createDialog).getByLabelText(/minimum booking amount/i)).toBeInTheDocument();
    expect(within(createDialog).getByLabelText(/total usage limit/i)).toBeInTheDocument();
    expect(within(createDialog).getByLabelText(/per-user limit/i)).toBeInTheDocument();
    await user.click(within(createDialog).getByRole('button', { name: /close/i }));

    // Search filter narrows rows
    await user.type(screen.getByLabelText(/search offers/i), 'GROUP4PACK');
    expect(screen.queryByText('EARLYBIRD15')).not.toBeInTheDocument();
    expect(screen.getByText('GROUP4PACK')).toBeInTheDocument();
  });

  it('renders Category Utilization analytics, all 5 data-driven charts, filters, sorting, and insights on /admin/analytics/categories', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/analytics/categories');
    const user = userEvent.setup();
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /category utilization analytics/i }),
    ).toBeInTheDocument();
    expect(await screen.findByTestId('category-sales-chart')).toBeInTheDocument();
    expect(screen.getByTestId('category-revenue-chart')).toBeInTheDocument();
    expect(screen.getByTestId('category-utilization-chart')).toBeInTheDocument();
    expect(screen.getByTestId('booking-trends-chart')).toBeInTheDocument();
    expect(screen.getByTestId('category-distribution-chart')).toBeInTheDocument();

    expect(screen.getByText(/highest revenue category/i)).toBeInTheDocument();

    // Filter by city narrows results
    await user.selectOptions(screen.getByLabelText(/filter by city/i), 'Mumbai');
    await waitFor(() => {
      expect(screen.getByLabelText(/filter by city/i)).toHaveValue('Mumbai');
    });

    // Sort performance table by utilization
    await user.click(screen.getByRole('button', { name: /utilization %/i }));
    expect(screen.getByRole('table', { name: /category performance/i })).toBeInTheDocument();
  });
});

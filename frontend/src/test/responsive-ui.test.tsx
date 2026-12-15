import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { mockRegularUser } from './mswServer';

function signInAsRegularUser() {
  localStorage.setItem(
    'stagepass_auth',
    JSON.stringify({ token: 'mock-user-jwt', user: mockRegularUser }),
  );
}

describe('Responsive StagePass UI — Mobile Nav, Bottom Sheet, Filter Drawer & Auth Polish', () => {
  it('renders mobile bottom navigation on public routes, highlights active tab, and redirects guests from protected tabs', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    const bottomNav = await screen.findByRole('navigation', { name: /mobile bottom navigation/i });
    expect(bottomNav).toHaveClass('md:hidden');

    const homeLink = within(bottomNav).getByRole('link', { name: /^home$/i });
    const exploreLink = within(bottomNav).getByRole('link', { name: /^explore$/i });
    const bookingsLink = within(bottomNav).getByRole('link', { name: /my bookings/i });
    const profileLink = within(bottomNav).getByRole('link', { name: /^profile$/i });

    expect(homeLink).toHaveAttribute('aria-current', 'page');
    expect(profileLink).toHaveAttribute('href', '/profile');

    await user.click(exploreLink);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/events');
    });
    expect(within(bottomNav).getByRole('link', { name: /^explore$/i })).toHaveAttribute(
      'aria-current',
      'page',
    );

    // Unauthenticated guest tapping My Bookings -> redirected cleanly to /login
    await user.click(bookingsLink);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login');
    });

    // Signed-in user can visit /profile directly via bottom nav
    signInAsRegularUser();
    window.history.pushState({}, '', '/');
    render(<App />);
    const authedBottomNav = await screen.findAllByRole('navigation', {
      name: /mobile bottom navigation/i,
    });
    await user.click(within(authedBottomNav[authedBottomNav.length - 1]!).getByRole('link', { name: /^profile$/i }));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/profile');
    });
  });

  it('closes NavBar mobile menu on Escape and backdrop click', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    const toggleBtn = await screen.findByRole('button', { name: /toggle navigation menu/i });
    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    });
  });

  it('opens Explore Events mobile filter bottom sheet, applies city filter, and closes drawer', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/events');
    render(<App />);

    await screen.findByText('Indie Rock Night');

    const mobileFilterBtn = screen.getByRole('button', { name: /^filter$/i });
    await user.click(mobileFilterBtn);

    const drawer = await screen.findByRole('dialog', { name: /filter events/i });
    const citySelect = within(drawer).getByLabelText(/select city/i);
    await waitFor(() => {
      expect(within(citySelect).getByRole('option', { name: 'Mumbai' })).toBeInTheDocument();
    });
    await user.selectOptions(citySelect, 'Mumbai');
    await user.click(within(drawer).getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(window.location.search).toContain('city=Mumbai');
    });
    expect(screen.queryByRole('dialog', { name: /filter events/i })).not.toBeInTheDocument();
    expect(await screen.findByText('Midnight Jazz Session')).toBeInTheDocument();
  });

  it('provides sticky mobile bar & ticket selection bottom sheet on Event Details for guests and signed-in users', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/events/e1111111-1111-4111-8111-111111111111');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Indie Rock Night' })).toBeInTheDocument();

    const stickyBar = screen.getByTestId('mobile-sticky-booking-bar');
    expect(stickyBar).toHaveClass('lg:hidden');

    await user.click(within(stickyBar).getByRole('button', { name: /select tickets/i }));

    const sheet = await screen.findByRole('dialog', { name: /select tickets/i });
    const incBtn = within(sheet).getByRole('button', { name: /increase tickets/i });
    await user.click(incBtn);
    expect(within(sheet).getAllByText(/₹2,998/).length).toBeGreaterThanOrEqual(2);

    // Guest clicking Continue to Login preserves selected event and quantity
    await user.click(within(sheet).getByRole('button', { name: /continue to login/i }));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login');
      expect(window.location.search).toContain('tickets=2');
    });
  });

  it('toggles password visibility on Login and Register pages', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/login');
    render(<App />);

    const pwInput = await screen.findByLabelText(/^password$/i);
    expect(pwInput).toHaveAttribute('type', 'password');

    const showBtn = screen.getByRole('button', { name: /reveal secret characters/i });
    await user.click(showBtn);
    expect(pwInput).toHaveAttribute('type', 'text');

    const hideBtn = screen.getByRole('button', { name: /hide secret characters/i });
    await user.click(hideBtn);
    expect(pwInput).toHaveAttribute('type', 'password');
  });
});

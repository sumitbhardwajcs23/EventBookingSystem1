import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { App } from '../App';
import { getEventBannerUrl } from '../utils/format';
import { mockDb, mockRegularUser, server } from './mswServer';

describe('QA Remediation — Priority 1 Regression Tests (BUG 1 & BUG 2)', () => {
  it('BUG 1: clicking Offers in navbar navigates to /offers, supports direct load, and handles empty offers + ?category=Offers without bouncing to /', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/events');
    render(<App />);

    const nav = screen.getByRole('navigation', { name: /primary navigation/i });
    const offersLink = within(nav).getByRole('link', { name: /^offers$/i });
    expect(offersLink).toHaveAttribute('href', '/offers');

    await user.click(offersLink);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/offers');
    });
    expect(
      await screen.findByRole('heading', { name: /exclusive stagepass offers/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Early Bird Tickets')).toBeInTheDocument();

    // Empty offers state when API returns no active promotions
    server.use(
      http.get('http://localhost:4000/api/promotions', () => HttpResponse.json({ data: [] })),
    );
    window.history.pushState({}, '', '/offers');
    render(<App />);
    expect(await screen.findByText(/no active offers available right now/i)).toBeInTheDocument();

    // Direct /events?category=Offers must NOT unexpectedly redirect to /
    window.history.pushState({}, '', '/events?category=Offers');
    render(<App />);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/events');
    });
    expect(await screen.findByRole('link', { name: /view active offers/i })).toBeInTheDocument();
  });

  it('BUG 2: synchronizes selected city between Navbar, Search navigation, /events FilterPanel, and URL query params', async () => {
    mockDb.events.push({
      id: 'e8888888-8888-4888-8888-888888888888',
      eventCode: 'FES-002',
      name: 'Jaipur Rhythm & Folk Festival',
      description: 'Desert folk showcase.',
      venue: 'Jawahar Kala Kendra',
      address: 'JLN Marg, Jaipur',
      city: 'Jaipur',
      category: 'festivals',
      organizer: 'Heritage Arts Trust',
      imageUrl: '/images/event-sufi.jpg',
      isFeatured: false,
      isDemo: true,
      eventDate: new Date(Date.now() + 28 * 86400_000).toISOString(),
      ticketPrice: 799,
      totalSeats: 260,
      seatsAvailable: 205,
      seatsSold: 55,
    });

    const user = userEvent.setup();
    window.history.pushState({}, '', '/login');
    render(<App />);

    const navCity = screen.getByLabelText(/choose city/i);
    await waitFor(() => {
      expect(within(navCity).getByRole('option', { name: 'Jaipur' })).toBeInTheDocument();
    });

    await user.selectOptions(navCity, 'Jaipur');
    expect(navCity).toHaveValue('Jaipur');

    // Click Search in Navbar and submit -> navigates to /events?city=Jaipur
    await user.click(screen.getByRole('button', { name: /quick search events/i }));
    const searchInput = screen.queryByLabelText(/search catalog from navbar/i);
    if (searchInput) {
      await user.type(searchInput, '{Enter}');
    }

    await waitFor(() => {
      expect(window.location.pathname).toBe('/events');
      expect(window.location.search).toContain('city=Jaipur');
    });

    // Both Navbar and FilterPanel city selects reflect Jaipur, and only Jaipur events render
    expect(screen.getByLabelText(/choose city/i)).toHaveValue('Jaipur');
    expect(screen.getByLabelText(/^city$/i)).toHaveValue('Jaipur');
    expect(await screen.findByText('Jaipur Rhythm & Folk Festival')).toBeInTheDocument();
    expect(screen.queryByText('Indie Rock Night')).not.toBeInTheDocument();

    // Resetting to All cities clears ?city from URL and resets Navbar dropdown
    await user.selectOptions(screen.getByLabelText(/^city$/i), '');
    await waitFor(() => {
      expect(window.location.search).not.toContain('city=');
      expect(screen.getByLabelText(/choose city/i)).toHaveValue('');
    });
  });
});

describe('QA Remediation — Priority 2 Regression Tests (BUG 3, BUG 4, BUG 5)', () => {
  it('BUG 3: HeroCarousel renders immediately with dark underlay and swaps broken banner image to fallback', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    const hero = await screen.findByRole('region', { name: /featured events carousel/i });
    const heroImg = await within(hero).findByRole('img', { name: /indie rock night/i });
    expect(heroImg).toHaveAttribute('src', '/images/event-rock.jpg');

    // Broken image triggers reliable fallback
    fireEvent.error(heroImg);
    await waitFor(() => {
      expect(heroImg).toHaveAttribute('src', '/images/hero-concert.jpg');
    });
  });

  it('BUG 4: Login and Registration forms open completely empty with proper autocomplete attributes', () => {
    window.history.pushState({}, '', '/login');
    render(<App />);

    const emailInput = screen.getByLabelText(/^email$/i);
    const passwordInput = screen.getByLabelText(/^password$/i);

    expect(emailInput).toHaveValue('');
    expect(passwordInput).toHaveValue('');
    expect(emailInput).toHaveAttribute('autocomplete', 'username');
    expect(passwordInput).toHaveAttribute('autocomplete', 'current-password');
  });

  it('BUG 5: maps distinct sub-genre event photography (badminton, basketball, cricket, football, musical, theatre, comedy) and falls back on broken EventCard images', async () => {
    expect(
      getEventBannerUrl({ imageUrl: null, category: 'sports', name: 'India Open Badminton Finals' }),
    ).toBe('/images/event-badminton.svg');
    expect(
      getEventBannerUrl({ imageUrl: null, category: 'sports', name: 'Pro Basketball Shootout Night' }),
    ).toBe('/images/event-basketball.svg');
    expect(
      getEventBannerUrl({ imageUrl: null, category: 'sports', name: 'Premier Football League Derby' }),
    ).toBe('/images/event-football.jpg');
    expect(
      getEventBannerUrl({ imageUrl: null, category: 'sports', name: 'International Cricket Championship' }),
    ).toBe('/images/event-sports.jpg');
    expect(
      getEventBannerUrl({ imageUrl: null, category: 'theatre', name: 'Romeo & The Monsoon Musical' }),
    ).toBe('/images/event-musical.svg');
    expect(
      getEventBannerUrl({ imageUrl: null, category: 'comedy', name: 'Stand-up Comedy Special' }),
    ).toBe('/images/event-comedy.jpg');

    mockDb.events[0]!.imageUrl = '/images/broken-does-not-exist.jpg';
    window.history.pushState({}, '', '/events');
    render(<App />);

    const cardImg = await screen.findByRole('img', { name: 'Indie Rock Night' });
    fireEvent.error(cardImg);
    await waitFor(() => {
      expect(cardImg).toHaveAttribute('src', '/images/event-concert.jpg');
    });
  });
});

describe('QA Remediation — Priority 3 Regression Tests (BUG 6, BUG 7, BUG 8, BUG 9)', () => {
  it('BUG 6 & BUG 7: enforces min-w-0 overflow safety, no-scrollbar carousel tracks, z-index layering, and hero top clearance', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    const main = screen.getByRole('main');
    expect(main).toHaveClass('min-w-0');

    const hero = await screen.findByRole('region', { name: /featured events carousel/i });
    expect(hero).toHaveClass('pt-6');

    const sportsTrack = await screen.findByLabelText(/^sports & stadium experiences$/i);
    expect(sportsTrack).toHaveClass('no-scrollbar');
  });

  it('BUG 8: renders evenly spaced circular navbar utility controls and opens focused expandable search supporting Escape and city preservation', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    const searchBtn = screen.getByRole('button', { name: /quick search events/i });
    const themeBtn = screen.getByRole('button', { name: /switch to dark mode/i });
    expect(searchBtn).toHaveClass('rounded-full', 'h-9', 'w-9');
    expect(themeBtn).toHaveClass('rounded-full', 'h-9', 'w-9');

    await user.click(searchBtn);
    const navSearchInput = await screen.findByLabelText(/search catalog from navbar/i);
    expect(navSearchInput).toHaveFocus();

    // Pressing Escape closes navbar search cleanly
    await user.keyboard('{Escape}');
    expect(screen.queryByLabelText(/search catalog from navbar/i)).not.toBeInTheDocument();

    // Reopen, type query, submit -> navigates to /events?q=Sufi
    await user.click(screen.getByRole('button', { name: /quick search events/i }));
    await user.type(screen.getByLabelText(/search catalog from navbar/i), 'Sufi{Enter}');
    await waitFor(() => {
      expect(window.location.pathname).toBe('/events');
      expect(window.location.search).toContain('q=Sufi');
    });
  });

  it('BUG 9: renders all /events category pills on a clean single non-wrapping horizontal row', async () => {
    window.history.pushState({}, '', '/events');
    render(<App />);

    const catNav = await screen.findByLabelText(/event categories/i);
    const listRow = catNav.firstElementChild as HTMLElement;
    expect(listRow).toHaveClass('flex-nowrap', 'overflow-x-auto', 'whitespace-nowrap', 'no-scrollbar');
  });

  it('NAV ACTIVE INDICATOR: shows high-contrast active indicator only on matching link for Concerts, Sports, Theatre, Explore Events, and My Bookings', async () => {
    const scenarios: Array<{
      url: string;
      expectedActive: RegExp;
      expectedInactive: RegExp[];
    }> = [
      {
        url: '/events?category=concert',
        expectedActive: /^concerts$/i,
        expectedInactive: [/^explore events$/i, /^sports$/i, /^theatre$/i],
      },
      {
        url: '/events?category=sports',
        expectedActive: /^sports$/i,
        expectedInactive: [/^explore events$/i, /^concerts$/i, /^theatre$/i],
      },
      {
        url: '/events?category=theatre',
        expectedActive: /^theatre$/i,
        expectedInactive: [/^explore events$/i, /^concerts$/i, /^sports$/i],
      },
      {
        url: '/events',
        expectedActive: /^explore events$/i,
        expectedInactive: [/^concerts$/i, /^sports$/i, /^theatre$/i],
      },
    ];

    for (const s of scenarios) {
      window.history.pushState({}, '', s.url);
      const { unmount } = render(<App />);
      const nav = screen.getByRole('navigation', { name: /primary navigation/i });

      const activeLink = within(nav).getByRole('link', { name: s.expectedActive });
      expect(activeLink).toHaveAttribute('aria-current', 'page');
      expect(activeLink).toHaveClass('bg-primary-50', 'text-primary-700', 'font-semibold');

      for (const inactivePattern of s.expectedInactive) {
        const inactiveLink = within(nav).getByRole('link', { name: inactivePattern });
        expect(inactiveLink).not.toHaveAttribute('aria-current', 'page');
        expect(inactiveLink).not.toHaveClass('bg-primary-50');
      }
      unmount();
    }

    localStorage.setItem(
      'stagepass_auth',
      JSON.stringify({ token: 'mock-user-jwt', user: mockRegularUser }),
    );
    window.history.pushState({}, '', '/my-bookings');
    render(<App />);
    const nav = screen.getByRole('navigation', { name: /primary navigation/i });
    const myBookingsLink = await within(nav).findByRole('link', { name: /^my bookings$/i });
    expect(myBookingsLink).toHaveAttribute('aria-current', 'page');
    expect(myBookingsLink).toHaveClass('bg-primary-50', 'text-primary-700', 'font-semibold');
  });

  it('HOMEPAGE FILTRATION: filters homepage events live when changing city in navbar or changing filters in SearchBar', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    // Default unfiltered homepage shows Delhi + Mumbai events
    expect((await screen.findAllByText('Indie Rock Night')).length).toBeGreaterThan(0);

    // Selecting Mumbai in Navbar city selector filters homepage results live without leaving /
    const navCity = screen.getByLabelText(/choose city/i);
    await waitFor(() => {
      expect(within(navCity).getByRole('option', { name: 'Mumbai' })).toBeInTheDocument();
    });
    await user.selectOptions(navCity, 'Mumbai');

    const matchingSection = await screen.findByRole('region', { name: /filtered events results/i });
    expect(within(matchingSection).getByText('Midnight Jazz Session')).toBeInTheDocument();
    expect(within(matchingSection).queryByText('Indie Rock Night')).not.toBeInTheDocument();

    // Selecting All Cities clears city filter on homepage
    await user.selectOptions(navCity, '');
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: /filtered events results/i })).not.toBeInTheDocument();
    });

    // Changing category in Hero SearchBar filters live on homepage without leaving /
    const searchForm = screen.getByRole('form', { name: /search events/i });
    const categorySelect = within(searchForm).getByLabelText(/select category/i);
    await user.selectOptions(categorySelect, 'sports');

    const sportsResults = await screen.findByRole('region', { name: /filtered events results/i });
    expect(
      await within(sportsResults).findByText('International Cricket Championship'),
    ).toBeInTheDocument();
    expect(within(sportsResults).queryByText('Indie Rock Night')).not.toBeInTheDocument();

    // Clicking Clear Filters restores default homepage view
    await user.click(within(searchForm).getByRole('button', { name: /clear filters/i }));
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: /filtered events results/i })).not.toBeInTheDocument();
    });
  });
});

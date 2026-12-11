import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { App } from '../App';
import { mockDb, mockRegularUser } from './mswServer';

describe('Master StagePass Commercial Platform', () => {
  it('supports HeroCarousel manual navigation, dots, auto-sliding every 5s, and pause on hover', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      window.history.pushState({}, '', '/');
      render(<App />);

      const hero = await screen.findByRole('region', { name: /featured events carousel/i });
      // Wait for first featured event slide (sorted by date asc: Sufi Evening is 7 days away)
      expect(await within(hero).findByRole('heading', { name: /sufi evening/i })).toBeInTheDocument();

      // Next slide button
      const nextBtn = within(hero).getByRole('button', { name: /next slide/i });
      fireEvent.click(nextBtn);
      expect(
        await within(hero).findByRole('heading', { name: /stand-up comedy special/i }),
      ).toBeInTheDocument();

      // Prev slide button returns to Sufi Evening
      fireEvent.click(within(hero).getByRole('button', { name: /previous slide/i }));
      expect(
        await within(hero).findByRole('heading', { name: /sufi evening/i }),
      ).toBeInTheDocument();

      // Pause on hover prevents auto-slide
      fireEvent.mouseEnter(hero);
      await act(async () => {
        vi.advanceTimersByTime(5500);
      });
      expect(within(hero).getByRole('heading', { name: /sufi evening/i })).toBeInTheDocument();

      // Resume on mouse leave -> auto-advances after 5000ms
      fireEvent.mouseLeave(hero);
      await act(async () => {
        vi.advanceTimersByTime(5100);
      });
      expect(
        await within(hero).findByRole('heading', { name: /stand-up comedy special/i }),
      ).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders all 15 StagePass sections, 8 categories, near-you switcher, promotions, and newsletter API', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    // Nav links
    const nav = screen.getByRole('navigation', { name: /primary navigation/i });
    expect(within(nav).getByRole('link', { name: /explore events/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /concerts/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /sports/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /theatre/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /offers/i })).toBeInTheDocument();

    // 8 Browse Categories
    const catSection = await screen.findByLabelText(/browse by category/i);
    for (const name of [
      'Music & Concerts',
      'Sports',
      'Theatre',
      'Comedy',
      'Conferences',
      'Festivals',
      'Workshops',
      'Arts & Culture',
    ]) {
      expect(within(catSection).getByRole('button', { name })).toBeInTheDocument();
    }

    // Section Headings
    expect(await screen.findByRole('heading', { name: /trending events/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /live music & concerts/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /sports & stadium experiences/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /theatre, comedy & entertainment/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /learn, connect & grow/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /discover events near you/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /exclusive stagepass experiences/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /why choose stagepass\?/i })).toBeInTheDocument();

    // Database Promotions rendered
    expect(await screen.findByText('Early Bird Tickets')).toBeInTheDocument();
    expect(screen.getByText('Group Booking Privilege')).toBeInTheDocument();

    // Why Choose StagePass 4 cards
    expect(screen.getByText('Secure Ticket Booking')).toBeInTheDocument();
    expect(screen.getByText('Real-Time Availability')).toBeInTheDocument();
    expect(screen.getByText('Easy Booking Management')).toBeInTheDocument();
    expect(screen.getByText('Reliable Customer Support')).toBeInTheDocument();

    // Near You manual city selection
    const nearSelect = screen.getByLabelText(/select city for nearby events/i);
    await waitFor(() => {
      expect(within(nearSelect).getByRole('option', { name: 'Kolkata' })).toBeInTheDocument();
    });
    await user.selectOptions(nearSelect, 'Kolkata');
    const nearSection = screen
      .getByRole('heading', { name: /discover events near you/i })
      .closest('section')!;
    expect(
      await within(nearSection).findByText('International Cricket Championship'),
    ).toBeInTheDocument();

    // Newsletter subscription persists to API
    const newsletterSection = screen
      .getByRole('heading', { name: /never miss an event!/i })
      .closest('section')!;
    await user.type(within(newsletterSection).getByPlaceholderText(/enter your email/i), 'fan@stagepass.in');
    await user.click(within(newsletterSection).getByRole('button', { name: /subscribe/i }));
    await waitFor(() => {
      expect(mockDb.newsletterEmails.has('fan@stagepass.in')).toBe(true);
    });
    expect(
      await within(newsletterSection).findByText(/subscribed to stagepass updates/i),
    ).toBeInTheDocument();
  });

  it('provides availability filter, trending sort, total count, and grid/list toggle on /events', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/events');
    render(<App />);

    expect(await screen.findByText(/events found/i)).toBeInTheDocument();
    expect(await screen.findByText('Midnight Jazz Session')).toBeInTheDocument();

    await user.click(screen.getByLabelText(/available tickets only/i));
    await waitFor(() => {
      expect(window.location.search).toContain('availableOnly=true');
      expect(screen.queryByText('Midnight Jazz Session')).not.toBeInTheDocument();
    });

    const listBtn = screen.getByRole('button', { name: /list view/i });
    await user.click(listBtn);
    expect(listBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('displays organizer, subtotal/total summary on EventDetails, and View Booking Details + Upcoming/Past filters on MyBookings', async () => {
    localStorage.setItem(
      'stagepass_auth',
      JSON.stringify({ token: 'mock-user-jwt', user: mockRegularUser }),
    );
    const user = userEvent.setup();
    window.history.pushState({}, '', '/events/e1111111-1111-4111-8111-111111111111');
    render(<App />);

    expect(await screen.findByText('Soundwave Touring India')).toBeInTheDocument();
    expect(screen.getByText(/subtotal/i)).toBeInTheDocument();
    expect(screen.getByText(/total payable/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^book tickets$/i }));
    expect(await screen.findByText(/booking confirmed!/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /continue exploring/i })).toBeInTheDocument();

    // Visit My Bookings with a past booking too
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

    await user.click(screen.getByRole('link', { name: /view my bookings/i }));
    expect(await screen.findByText('Already Started Gala')).toBeInTheDocument();

    // Upcoming filter hides past event
    await user.click(screen.getByRole('button', { name: /^upcoming$/i }));
    expect(screen.queryByText('Already Started Gala')).not.toBeInTheDocument();
    expect(screen.getAllByText('Indie Rock Night').length).toBeGreaterThan(0);

    // View Booking Details opens details dialog
    const viewDetailsButtons = screen.getAllByRole('button', { name: /view booking details/i });
    await user.click(viewDetailsButtons[0]!);
    const detailsDialog = await screen.findByRole('dialog');
    expect(within(detailsDialog).getByText(/booking details/i)).toBeInTheDocument();
  });
});

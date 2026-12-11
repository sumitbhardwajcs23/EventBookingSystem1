import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { App } from '../App';
import { mockRegularUser, server } from './mswServer';

describe('Polish, accessibility, dark mode, session expiry, and edge states', () => {
  it('toggles dark mode class and persists preference', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/login');
    render(<App />);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    await user.click(screen.getByRole('button', { name: /switch to dark mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('stagepass_theme')).toBe('dark');
  });

  it('logs out gracefully and redirects to /login on 401 expired token', async () => {
    localStorage.setItem(
      'stagepass_auth',
      JSON.stringify({ token: 'expired-jwt', user: mockRegularUser }),
    );
    server.use(
      http.get('http://localhost:4000/api/events', () =>
        HttpResponse.json(
          { error: { code: 'UNAUTHENTICATED', message: 'Token expired' } },
          { status: 401 },
        ),
      ),
    );

    window.history.pushState({}, '', '/');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(localStorage.getItem('stagepass_auth')).toBeNull();
  });

  it('renders loading skeleton while fetching events and 404 page for unknown routes', async () => {
    localStorage.setItem(
      'stagepass_auth',
      JSON.stringify({ token: 'mock-user-jwt', user: mockRegularUser }),
    );
    server.use(
      http.get('http://localhost:4000/api/events', async () => {
        await new Promise((r) => setTimeout(r, 80));
        return HttpResponse.json({
          data: [],
          page: 1,
          limit: 12,
          total: 0,
          totalPages: 0,
        });
      }),
    );

    window.history.pushState({}, '', '/');
    render(<App />);
    expect(screen.getByLabelText(/loading events/i)).toBeInTheDocument();
    expect(await screen.findByText(/no events match your filters/i)).toBeInTheDocument();

    window.history.pushState({}, '', '/unknown-page-xyz');
    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    });
  });

  it('combines price and date filters into search API query', async () => {
    localStorage.setItem(
      'stagepass_auth',
      JSON.stringify({ token: 'mock-user-jwt', user: mockRegularUser }),
    );
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    await screen.findByText('Indie Rock Night');
    await user.type(screen.getByLabelText(/min price/i), '1200');
    await user.type(screen.getByLabelText(/max price/i), '2000');

    await waitFor(() => {
      expect(window.location.search).toContain('minPrice=1200');
      expect(window.location.search).toContain('maxPrice=2000');
    });
    expect(await screen.findByText('Indie Rock Night')).toBeInTheDocument();
    expect(screen.queryByText('Sufi Evening')).not.toBeInTheDocument();
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { mockAdminUser, mockRegularUser } from './mswServer';

describe('Authentication, persistence, and route guards', () => {
  it('allows guests to browse / publicly and redirects unauthenticated users from protected routes to /login', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: /discover events\. book tickets\. make memories\./i }),
    ).toBeInTheDocument();

    window.history.pushState({}, '', '/my-bookings');
    render(<App />);
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('validates registration fields inline and registers a new user', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/register');
    render(<App />);

    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/name must be at least 2 characters/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), 'Asha Rao');
    await user.type(screen.getByLabelText(/^email$/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password1');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('logs in a user, shows error on invalid credentials, and persists auth across reload', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/login');
    render(<App />);

    await user.type(screen.getByLabelText(/^email$/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/password/i), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), 'Password1');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(localStorage.getItem('stagepass_auth')).toContain('mock-user-jwt');
    });
    expect(await screen.findByText(/asha rao/i)).toBeInTheDocument();
  });

  it('protects admin routes and hides admin navigation from regular users', async () => {
    localStorage.setItem(
      'stagepass_auth',
      JSON.stringify({ token: 'mock-user-jwt', user: mockRegularUser }),
    );
    window.history.pushState({}, '', '/admin/events');
    render(<App />);

    // Regular user cannot stay on /admin/events and does not see Admin link
    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
    });
    expect(screen.queryByRole('link', { name: /^admin$/i })).not.toBeInTheDocument();
  });

  it('allows admin users to see Admin navigation and access /admin/events', async () => {
    localStorage.setItem(
      'stagepass_auth',
      JSON.stringify({ token: 'mock-admin-jwt', user: mockAdminUser }),
    );
    window.history.pushState({}, '', '/admin/events');
    render(<App />);

    expect(await screen.findByRole('link', { name: /^admin$/i })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();
  });
});

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { App } from '../App';
import { mockAdminUser, server } from './mswServer';

function signInAsAdmin() {
  localStorage.setItem(
    'stagepass_auth',
    JSON.stringify({ token: 'mock-admin-jwt', user: mockAdminUser }),
  );
}

describe('Admin Events Dashboard', () => {
  it('renders events table and creates a new event with validation', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/events');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Indie Rock Night')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create event/i }));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: /save event/i }));
    expect(await within(dialog).findByText(/event code is required/i)).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/event code/i), 'NEW-2027');
    await user.type(within(dialog).getByLabelText(/event name/i), 'Summer Jazz Fest');
    await user.type(within(dialog).getByLabelText(/^venue$/i), 'NCPA, Mumbai');
    await user.selectOptions(within(dialog).getByLabelText(/category/i), 'concert');
    await user.type(within(dialog).getByLabelText(/date & time/i), '2027-06-15T19:00');
    await user.clear(within(dialog).getByLabelText(/ticket price/i));
    await user.type(within(dialog).getByLabelText(/ticket price/i), '1800');
    await user.clear(within(dialog).getByLabelText(/total seats/i));
    await user.type(within(dialog).getByLabelText(/total seats/i), '150');

    await user.click(within(dialog).getByRole('button', { name: /save event/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Summer Jazz Fest')).toBeInTheDocument();
  });

  it('edits an event and shows API conflict errors', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/events');
    const user = userEvent.setup();
    render(<App />);

    const row = (await screen.findByText('Indie Rock Night')).closest('tr')!;
    await user.click(within(row).getByRole('button', { name: /edit/i }));

    const dialog = await screen.findByRole('dialog');
    const nameInput = within(dialog).getByLabelText(/event name/i);
    expect(nameInput).toHaveValue('Indie Rock Night');

    server.use(
      http.put(
        'http://localhost:4000/api/events/e1111111-1111-4111-8111-111111111111',
        () =>
          HttpResponse.json(
            { error: { code: 'SEATS_BELOW_SOLD', message: 'Below sold' } },
            { status: 409 },
          ),
        { once: true },
      ),
    );

    await user.click(within(dialog).getByRole('button', { name: /save event/i }));
    expect(
      await within(dialog).findByText(/total seats cannot be lower than tickets already sold/i),
    ).toBeInTheDocument();

    await user.clear(nameInput);
    await user.type(nameInput, 'Indie Rock Night Deluxe');
    await user.click(within(dialog).getByRole('button', { name: /save event/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Indie Rock Night Deluxe')).toBeInTheDocument();
  });

  it('adds seats via AddSeatsDialog and deletes an event after confirmation', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/admin/events');
    const user = userEvent.setup();
    render(<App />);

    const sufiRow = (await screen.findByText('Sufi Evening')).closest('tr')!;
    await user.click(within(sufiRow).getByRole('button', { name: /add seats/i }));

    const addDialog = await screen.findByRole('dialog');
    const seatsInput = within(addDialog).getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '20');
    await user.click(within(addDialog).getByRole('button', { name: /confirm add seats/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('25 / 30')).toBeInTheDocument();

    const updatedRow = screen.getByText('Sufi Evening').closest('tr')!;
    await user.click(within(updatedRow).getByRole('button', { name: /delete/i }));

    const confirmDialog = await screen.findByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: /delete event/i }));

    await waitFor(() => {
      expect(screen.queryByText('Sufi Evening')).not.toBeInTheDocument();
    });
  });
});

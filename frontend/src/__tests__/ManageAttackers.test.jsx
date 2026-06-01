import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ManageAttackers from '../pages/ManageAttackers';
import apiModule from '../services/api';
const api = apiModule.default;
import { ToastProvider } from '../components/Toasts';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { data: [] } })),
    post: vi.fn(() => Promise.resolve({ data: {} })),
    delete: vi.fn(() => Promise.resolve({ data: {} })),
  }
}));

describe('ManageAttackers', () => {
  it('renders and allows blocking', async () => {
    render(
      <ToastProvider>
        <ManageAttackers />
      </ToastProvider>
    );

    await waitFor(() => expect(api.get).toHaveBeenCalled());

    const ipInput = screen.getByPlaceholderText('1.2.3.4');
    const reasonInput = screen.getByPlaceholderText('Reason');
    const btn = screen.getByRole('button', { name: /Block IP/i });

    await userEvent.type(ipInput, '1.2.3.4');
    await userEvent.type(reasonInput, 'test');

    // mock confirm
    vi.stubGlobal('confirm', () => true);

    await userEvent.click(btn);

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/security/blocks', { ip: '1.2.3.4', reason: 'test' }));
  });
});

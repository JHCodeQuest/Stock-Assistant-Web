import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import StockTable from './StockTable';
import { adjustStock, getInventory } from '../../services/api';

jest.mock('../../services/api', () => ({
  getInventory: jest.fn(),
  adjustStock: jest.fn(),
  getInventoryHistory: jest.fn(),
}));

const mockGetInventory = getInventory as jest.Mock;
const mockAdjustStock = adjustStock as jest.Mock;

function renderStockTable(role?: string) {
  sessionStorage.clear();
  if (role) {
    sessionStorage.setItem('token', 'fake-token');
    sessionStorage.setItem('user', JSON.stringify({ id: 1, name: 'Ada', email: 'ada@example.com', role }));
  }

  mockGetInventory.mockResolvedValue({
    data: [
      { id: 42, name: 'Hex Bolt M8', sku: 'BLT-001', quantity: 25, min_stock_level: 5, unit_price: '1.50' },
    ],
  });

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
    logger: { log: () => {}, warn: () => {}, error: () => {} },
  });

  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <StockTable />
      </MemoryRouter>
    </QueryClientProvider>
  );

  return { user: userEvent.setup(), client };
}

afterEach(() => {
  sessionStorage.clear();
  jest.clearAllMocks();
});

test.each(['admin', 'staff'])('%s users can open the stock adjustment modal and submit numeric productId', async (role) => {
  mockAdjustStock.mockResolvedValue({ data: { success: true, newQuantity: 30, previousQuantity: 25 } });
  const { user } = renderStockTable(role);

  await user.click(await screen.findByRole('button', { name: 'Adjust stock for Hex Bolt M8' }));
  const dialog = screen.getByRole('dialog', { name: 'Adjust Stock - Hex Bolt M8' });
  expect(within(dialog).getByText('Current Stock: 25')).toBeInTheDocument();

  const quantityInput = within(dialog).getByLabelText('Quantity');
  expect(quantityInput).toHaveAttribute('min', '1');

  await user.type(quantityInput, '5');
  await user.type(within(dialog).getByLabelText('Reason'), 'Restocked');
  await user.click(within(dialog).getByRole('button', { name: 'Save Adjustment' }));

  await waitFor(() => expect(mockAdjustStock).toHaveBeenCalledWith({
    productId: 42,
    adjustmentType: 'add',
    quantity: 5,
    reason: 'Restocked',
  }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

test('set adjustment allows quantity 0 and displays API errors when mutation fails', async () => {
  mockAdjustStock.mockRejectedValue({ response: { data: { error: 'Adjustment would put stock outside the allowed range.' } } });
  const { user } = renderStockTable('admin');

  await user.click(await screen.findByRole('button', { name: 'Adjust stock for Hex Bolt M8' }));
  const dialog = screen.getByRole('dialog');

  await user.selectOptions(within(dialog).getByLabelText('Adjustment Type'), 'set');
  const quantityInput = within(dialog).getByLabelText('Quantity');
  expect(quantityInput).toHaveAttribute('min', '0');

  await user.type(quantityInput, '0');
  await user.click(within(dialog).getByRole('button', { name: 'Save Adjustment' }));

  expect(await within(dialog).findByRole('alert')).toHaveTextContent(
    'Adjustment would put stock outside the allowed range.'
  );
  expect(mockAdjustStock).toHaveBeenCalledWith({
    productId: 42,
    adjustmentType: 'set',
    quantity: 0,
    reason: '',
  });
});

test('non-staff/non-admin users do not see the Adjust Stock button', async () => {
  renderStockTable('viewer');
  expect(await screen.findByText('Hex Bolt M8')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Adjust stock for Hex Bolt M8' })).not.toBeInTheDocument();
});

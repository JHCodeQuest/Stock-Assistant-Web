import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adjustStock } from '../../services/api';
import { getApiErrorMessage } from '../../services/errors';
import { INVENTORY_QUERY_KEY } from '../../hooks/useInventory';
import type { AdjustmentType } from '../../types';

interface StockAdjustmentModalProps {
  productId: number;
  productName: string;
  currentStock: number;
  onClose: () => void;
}

const StockAdjustmentModal: React.FC<StockAdjustmentModalProps> = ({
  productId,
  productName,
  currentStock,
  onClose,
}) => {
  const [adjustmentType, setAdjustmentType] = useState<AdjustmentType>('add');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');

  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: adjustStock,
    onSuccess: () => {
      queryClient.invalidateQueries(INVENTORY_QUERY_KEY);
      queryClient.invalidateQueries(['inventory-history', String(productId)]);
      onClose();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedQuantity = parseInt(quantity, 10);
    if (isNaN(parsedQuantity)) return;

    mutation.mutate({
      productId,
      adjustmentType,
      quantity: parsedQuantity,
      reason: reason.trim(),
    });
  };

  const errorMessage = mutation.isError
    ? getApiErrorMessage(mutation.error, 'Failed to adjust stock. Please try again.')
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="adjust-stock-title"
      className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
    >
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 id="adjust-stock-title" className="text-lg leading-6 font-medium text-gray-900">
            Adjust Stock - {productName}
          </h3>
          <div className="mt-2 px-7 py-3">
            <p className="text-sm text-gray-500">
              Current Stock: {currentStock}
            </p>

            {errorMessage && (
              <div role="alert" className="mt-3 p-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4">
              <div className="mb-4">
                <label htmlFor="adjustment-type" className="block text-sm font-medium text-gray-700">
                  Adjustment Type
                </label>
                <select
                  id="adjustment-type"
                  value={adjustmentType}
                  onChange={(e) => setAdjustmentType(e.target.value as AdjustmentType)}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                >
                  <option value="add">Add Stock</option>
                  <option value="remove">Remove Stock</option>
                  <option value="set">Set Stock</option>
                </select>
              </div>

              <div className="mb-4">
                <label htmlFor="adjustment-quantity" className="block text-sm font-medium text-gray-700">
                  Quantity
                </label>
                <input
                  id="adjustment-quantity"
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  required
                  min={adjustmentType === 'set' ? 0 : 1}
                />
              </div>

              <div className="mb-4">
                <label htmlFor="adjustment-reason" className="block text-sm font-medium text-gray-700">
                  Reason
                </label>
                <textarea
                  id="adjustment-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  rows={3}
                  placeholder="Enter reason for adjustment..."
                />
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex justify-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={mutation.isLoading}
                  className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  {mutation.isLoading ? 'Saving...' : 'Save Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StockAdjustmentModal;

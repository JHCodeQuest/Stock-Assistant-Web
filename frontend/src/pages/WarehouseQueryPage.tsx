import React, { useState } from 'react';
import { useInventory } from '../hooks/useInventory';
import InventoryError from '../components/common/InventoryError';
import type { InventoryItem } from '../types';

const WarehouseQueryPage: React.FC = () => {
  const [locationQuery, setLocationQuery] = useState('');
  const [queryResults, setQueryResults] = useState<InventoryItem[]>([]);
  const { data: inventory, error: inventoryError, refetch: retryInventory } = useInventory();

  if (inventoryError) return <InventoryError onRetry={() => { retryInventory(); }} />;

  const handleLocationSearch = () => {
    if (!locationQuery.trim()) {
      setQueryResults(inventory || []);
      return;
    }

    const query = locationQuery.toLowerCase();
    const results = (inventory || []).filter((item) =>
      item.location?.toLowerCase().includes(query) ||
      item.name?.toLowerCase().includes(query) ||
      item.sku?.toLowerCase().includes(query)
    );

    setQueryResults(results);
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Warehouse Query</h1>

      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <p className="text-gray-600 mb-4">
          Search for items by location, name, or SKU to find where items are stored.
        </p>
        <div className="flex gap-4">
          <input
            type="text"
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLocationSearch()}
            placeholder="e.g., 'A-1-3', 'B-3', 'bolt'"
            className="flex-1 px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleLocationSearch}
            className="bg-purple-500 text-white px-6 py-3 rounded-lg hover:bg-purple-600"
          >
            Find Location
          </button>
        </div>
      </div>

      <div className="grid gap-4">
        {queryResults.map((item) => (
          <div key={item.id} className="bg-white p-4 rounded-lg shadow-md">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-lg">{item.name}</h3>
                <p className="text-gray-500">SKU: {item.sku}</p>
                {item.location && (
                  <p className="text-purple-600 font-medium mt-1">
                    📍 Location: {item.location}
                  </p>
                )}
              </div>
              <div className="text-right">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  item.quantity === 0 ? 'bg-red-100 text-red-800' :
                  item.quantity <= (item.min_stock_level || 10) ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {item.quantity} units
                </span>
              </div>
            </div>
            {item.category && (
              <p className="text-sm text-gray-400 mt-2">Category: {item.category}</p>
            )}
          </div>
        ))}
      </div>

      {!locationQuery && queryResults.length === 0 && (
        <div className="bg-white p-6 rounded-lg shadow-md text-center">
          <p className="text-gray-500">Enter a search term to find items</p>
          <p className="text-sm text-gray-400 mt-2">Search by location, name, or SKU</p>
        </div>
      )}
    </div>
  );
};

export default WarehouseQueryPage;

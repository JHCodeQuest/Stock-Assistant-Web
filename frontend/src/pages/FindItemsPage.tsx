import React, { useState } from 'react';
import { useInventory } from '../hooks/useInventory';
import { resolveImageUrl } from '../services/urls';
import InventoryError from '../components/common/InventoryError';
import type { InventoryItem } from '../types';

const FindItemsPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<InventoryItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const { data: inventory, error: inventoryError, refetch: retryInventory } = useInventory();

  if (inventoryError) return <InventoryError onRetry={() => { retryInventory(); }} />;

  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);

    const query = searchQuery.toLowerCase();
    const results = (inventory || []).filter((item) =>
      item.name?.toLowerCase().includes(query) ||
      item.sku?.toLowerCase().includes(query) ||
      item.category?.toLowerCase().includes(query) ||
      item.description?.toLowerCase().includes(query)
    );

    setSearchResults(results);
    setIsSearching(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Find Items</h1>

      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <p className="text-gray-600 mb-4">
          Type what you need or describe the item. The system will find matching stock.
        </p>
        <div className="flex gap-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g., 'laptop charger', 'USB cable', 'battery'"
            className="flex-1 px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSearch}
            disabled={isSearching}
            className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            {isSearching ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {searchResults.length > 0 && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-4 bg-green-50 border-b">
            <h3 className="font-semibold text-green-800">
              Found {searchResults.length} matching items
            </h3>
            <p className="text-sm text-green-600 mt-1">
              Ask the warehouse staff for these items
            </p>
          </div>
          <div className="divide-y">
            {searchResults.map((item) => (
              <div key={item.id} className="p-4 flex items-center gap-4 hover:bg-gray-50">
                {item.image_url && (
                  <img
                    src={resolveImageUrl(item.image_url)}
                    alt={item.name}
                    className="w-16 h-16 object-cover rounded"
                    onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                  />
                )}
                <div className="flex-1">
                  <h4 className="font-semibold">{item.name}</h4>
                  <p className="text-sm text-gray-500">
                    SKU: {item.sku} | Category: {item.category || 'N/A'}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    item.quantity === 0 ? 'bg-red-100 text-red-800' :
                    item.quantity <= (item.min_stock_level || 10) ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {item.quantity} in stock
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {searchQuery && searchResults.length === 0 && !isSearching && (
        <div className="bg-white p-6 rounded-lg shadow-md text-center">
          <p className="text-gray-500">No items found matching "{searchQuery}"</p>
          <p className="text-sm text-gray-400 mt-2">Try a different search term</p>
        </div>
      )}
    </div>
  );
};

export default FindItemsPage;

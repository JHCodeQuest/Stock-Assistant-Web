import React from 'react';
import StockTable from '../components/inventory/StockTable';

const InventoryPage: React.FC = () => {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Inventory</h1>
      <StockTable />
    </div>
  );
};

export default InventoryPage;

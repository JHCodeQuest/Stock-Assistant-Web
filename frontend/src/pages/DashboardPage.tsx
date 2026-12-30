import React from 'react';
import InventoryMetrics from '../components/dashboard/InventoryMetrics';

const DashboardPage: React.FC = () => {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
      <InventoryMetrics />
    </div>
  );
};

export default DashboardPage;

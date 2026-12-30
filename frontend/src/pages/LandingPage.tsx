import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { startDemoSession } from '../services/demo';

const features = [
  {
    title: 'AI Image Search',
    description:
      'Upload a photo of any part or tool to match it against your warehouse inventory using browser-based MobileNet recognition.',
  },
  {
    title: 'Real-Time Stock Control',
    description:
      'Monitor stock levels, low-stock alerts, and adjustment history with role-based permissions for admins and warehouse staff.',
  },
  {
    title: 'Warehouse Location Lookup',
    description:
      'Locate items instantly by SKU, name, or Isle-Row-Shelf position so teams spend less time searching the floor.',
  },
];

const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const handleDemoLogin = () => {
    startDemoSession();
    navigate('/');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-16">
      <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 md:p-14 text-center">
        <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 rounded-full mb-4">
          Warehouse Inventory Platform
        </span>
        <h1 className="text-3xl md:text-5xl font-bold text-gray-900 tracking-tight mb-4">
          AI Stock Assistant
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-8">
          Manage warehouse stock, track Isle-Row-Shelf locations, and identify items from photos with built-in AI image recognition.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <button
            type="button"
            onClick={handleDemoLogin}
            className="inline-flex justify-center items-center px-6 py-3 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 transition-colors"
          >
            Try Live Demo
          </button>
          <Link
            to="/login"
            className="inline-flex justify-center items-center px-6 py-3 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="inline-flex justify-center items-center px-6 py-3 rounded-lg border border-gray-300 bg-white text-gray-800 font-medium hover:bg-gray-50 transition-colors"
          >
            Register with Invite Code
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              {feature.title}
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              {feature.description}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
};

export default LandingPage;

import React, { Suspense } from 'react';
import { Routes, Route, Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { isDemoMode } from './services/demo';
import { ToastProvider } from './components/common/ToastProvider';
import { Spinner } from './components/common/Loading';
import RouteErrorBoundary from './components/common/RouteErrorBoundary';
import DashboardPage from './pages/DashboardPage';
import LandingPage from './pages/LandingPage';
import InventoryPage from './pages/InventoryPage';
import FindItemsPage from './pages/FindItemsPage';
import WarehouseQueryPage from './pages/WarehouseQueryPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

const ImageSearch = React.lazy(() => import('./components/inventory/ImageSearch'));
const AddInventoryForm = React.lazy(() => import('./components/inventory/AddInventoryForm'));

const ProtectedRoute: React.FC = () => {
  const { token } = useAuth();
  return token ? <Outlet /> : <Navigate to="/login" replace />;
};

const HomeRoute: React.FC = () => {
  const { token } = useAuth();
  return token ? <DashboardPage /> : <LandingPage />;
};

const RouteFallback: React.FC = () => (
  <div className="p-12 flex justify-center">
    <Spinner size="lg" />
  </div>
);

const AppShell: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const devModeActive = Boolean(user) && isDemoMode();

  return (
    <div className="min-h-screen bg-gray-100">
      {devModeActive && (
        <div
          role="status"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 text-sm text-center py-2 px-4"
        >
          Developer Mode — Using local sample warehouse data (changes reset on logout).
        </div>
      )}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-between h-16">
            <div className="flex space-x-8">
              {user ? (
                <>
                  <Link
                    to="/"
                    className="inline-flex items-center px-1 pt-1 text-gray-900 hover:text-gray-600"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/inventory"
                    className="inline-flex items-center px-1 pt-1 text-gray-900 hover:text-gray-600"
                  >
                    Inventory
                  </Link>
                  <Link
                    to="/find-items"
                    className="inline-flex items-center px-1 pt-1 text-blue-600 hover:text-blue-800"
                  >
                    Find Items
                  </Link>
                  <Link
                    to="/image-search"
                    className="inline-flex items-center px-1 pt-1 text-orange-600 hover:text-orange-800"
                  >
                    📷 Image Search
                  </Link>
                  <Link
                    to="/warehouse"
                    className="inline-flex items-center px-1 pt-1 text-purple-600 hover:text-purple-800"
                  >
                    Warehouse
                  </Link>
                  <Link
                    to="/add-inventory"
                    className="inline-flex items-center px-1 pt-1 text-green-600 hover:text-green-800 font-medium"
                  >
                    + Add Item
                  </Link>
                </>
              ) : (
                <Link
                  to="/"
                  className="inline-flex items-center px-1 pt-1 font-semibold text-gray-900 hover:text-gray-600"
                >
                  AI Stock Assistant
                </Link>
              )}
            </div>
            <div className="flex items-center space-x-4">
              {user ? (
                <>
                  <Link
                    to="/profile"
                    className="text-gray-900 hover:text-gray-600"
                  >
                    {user.name}
                  </Link>
                  <button
                    onClick={logout}
                    className="text-red-500 hover:text-red-700"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  className="text-gray-900 hover:text-gray-600"
                >
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main>
        <RouteErrorBoundary key={location.pathname}>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/inventory" element={<InventoryPage />} />
              <Route path="/find-items" element={<FindItemsPage />} />
              <Route path="/image-search" element={<ImageSearch />} />
              <Route path="/warehouse" element={<WarehouseQueryPage />} />
              <Route path="/add-inventory" element={<AddInventoryForm />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        </RouteErrorBoundary>
      </main>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppShell />
      </ToastProvider>
    </AuthProvider>
  );
};

export default App;

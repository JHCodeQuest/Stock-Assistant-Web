import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Profile</h1>
      <div className="bg-white p-6 rounded-lg shadow-md max-w-md">
        <div className="mb-4">
          <label className="block text-gray-500 text-sm">Name</label>
          <p className="text-lg font-semibold">{user.name}</p>
        </div>
        <div className="mb-4">
          <label className="block text-gray-500 text-sm">Email</label>
          <p className="text-lg font-semibold">{user.email}</p>
        </div>
        <div className="mb-6">
          <label className="block text-gray-500 text-sm">Role</label>
          <p className="text-lg font-semibold capitalize">{user.role}</p>
        </div>
        <button
          onClick={handleLogout}
          className="bg-red-500 text-white py-2 px-6 rounded-lg hover:bg-red-600"
        >
          Logout
        </button>
      </div>
    </div>
  );
};

export default ProfilePage;

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CustomerDashboard from './pages/CustomerDashboard';
import FarmerDashboard from './pages/FarmerDashboard';
import LandownerDashboard from './pages/LandownerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Marketplace from './pages/Marketplace';
import FarmerProducts from './pages/FarmerProducts';
import MarketPrices from './pages/MarketPrices';
import Orders from './pages/Orders';
import Lands from './pages/Lands';
import LandownerLands from './pages/LandownerLands';
import LeaseRequests from './pages/LeaseRequests';
import Complaints from './pages/Complaints';
import Notifications from './pages/Notifications';
import AdminUsers from './pages/AdminUsers';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Role Redirector & Role-Specific Dashboards */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/landowner/dashboard"
            element={
              <ProtectedRoute allowedRoles={['landowner']}>
                <LandownerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Shared & Role-Scoped Feature Routes */}
          <Route
            path="/marketplace"
            element={
              <ProtectedRoute allowedRoles={['user', 'farmer', 'admin']}>
                <Marketplace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/products"
            element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <FarmerProducts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/market-prices"
            element={
              <ProtectedRoute allowedRoles={['farmer', 'admin']}>
                <MarketPrices />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/lands"
            element={
              <ProtectedRoute allowedRoles={['farmer', 'landowner']}>
                <LandownerLands />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute allowedRoles={['user', 'farmer', 'admin']}>
                <Orders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lands"
            element={
              <ProtectedRoute allowedRoles={['user', 'farmer', 'landowner', 'admin']}>
                <Lands />
              </ProtectedRoute>
            }
          />
          <Route
            path="/landowner/lands"
            element={
              <ProtectedRoute allowedRoles={['landowner', 'farmer']}>
                <LandownerLands />
              </ProtectedRoute>
            }
          />
          <Route
            path="/leases"
            element={
              <ProtectedRoute allowedRoles={['user', 'farmer', 'landowner', 'admin']}>
                <LeaseRequests />
              </ProtectedRoute>
            }
          />
          <Route
            path="/complaints"
            element={
              <ProtectedRoute>
                <Complaints />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <Notifications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Default Redirects */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* 404 Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;

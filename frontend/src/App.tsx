import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import AuctionsPage from './pages/AuctionsPage';
import AuctionDetailPage from './pages/AuctionDetailPage';
import CreateAuctionPage from './pages/CreateAuctionPage';
import MyAuctionsPage from './pages/MyAuctionsPage';
import MyBidsPage from './pages/MyBidsPage';
import ProfilePage from './pages/ProfilePage';
import PaymentsPage from './pages/PaymentsPage';
import TransportPage from './pages/TransportPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminAuctionsPage from './pages/AdminAuctionsPage';
import AdminTransportPage from './pages/AdminTransportPage';
import SuperAdminDashboardPage from './pages/SuperAdminDashboardPage';
import SuperAdminUsersPage from './pages/SuperAdminUsersPage';
import SuperAdminAnalyticsPage from './pages/SuperAdminAnalyticsPage';
import NotFoundPage from './pages/NotFoundPage';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <div className="min-h-screen bg-gray-50">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            
            {/* Protected Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Layout>
                  <DashboardPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/auctions" element={
              <ProtectedRoute>
                <Layout>
                  <AuctionsPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/auctions/:id" element={
              <ProtectedRoute>
                <Layout>
                  <AuctionDetailPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/create-auction" element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <Layout>
                  <CreateAuctionPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/my-auctions" element={
              <ProtectedRoute allowedRoles={['farmer']}>
                <Layout>
                  <MyAuctionsPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/my-bids" element={
              <ProtectedRoute allowedRoles={['buyer']}>
                <Layout>
                  <MyBidsPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/profile" element={
              <ProtectedRoute>
                <Layout>
                  <ProfilePage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/payments" element={
              <ProtectedRoute>
                <Layout>
                  <PaymentsPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/transport" element={
              <ProtectedRoute>
                <Layout>
                  <TransportPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            {/* Admin Routes */}
            <Route path="/admin/dashboard" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <Layout>
                  <AdminDashboardPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/admin/users" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <Layout>
                  <AdminUsersPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/admin/auctions" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <Layout>
                  <AdminAuctionsPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/admin/transport" element={
              <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
                <Layout>
                  <AdminTransportPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            {/* Super Admin Routes */}
            <Route path="/super-admin/dashboard" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <Layout>
                  <SuperAdminDashboardPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/super-admin/users" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <Layout>
                  <SuperAdminUsersPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/super-admin/analytics" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <Layout>
                  <SuperAdminAnalyticsPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            {/* 404 Route */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;

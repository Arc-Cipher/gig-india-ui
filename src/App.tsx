import { Routes, Route } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';

import { HomePage } from '@/pages/HomePage';
import { SearchPage } from '@/pages/marketplace/SearchPage';
import { GigDetailPage } from '@/pages/marketplace/GigDetailPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { OrderDetailPage } from '@/pages/dashboard/OrderDetailPage';
import { CreateGigPage } from '@/pages/sell/CreateGigPage';
import { SellerDashboardPage } from '@/pages/sell/SellerDashboardPage';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import { NotificationsPage } from '@/pages/notifications/NotificationsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/gigs/:id" element={<GigDetailPage />} />
        <Route path="/profile/:userId" element={<ProfilePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Authenticated Routes (Clients & Freelancers) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>

        {/* Freelancer-only Routes */}
        <Route element={<ProtectedRoute allowedRoles={['FREELANCER']} />}>
          <Route path="/sell" element={<SellerDashboardPage />} />
          <Route path="/gigs/create" element={<CreateGigPage />} />
          <Route path="/gigs/:id/edit" element={<CreateGigPage />} />
        </Route>

        {/* Catch-all 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;

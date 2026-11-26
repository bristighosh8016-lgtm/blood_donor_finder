import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { BecomeDonorPage } from './pages/BecomeDonorPage';
import { DashboardPage } from './pages/DashboardPage';
import { EmergencyRequestsPage } from './pages/EmergencyRequestsPage';
import { FindDonorsPage } from './pages/FindDonorsPage';
import { HomePage } from './pages/HomePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#252525]">
          <Navbar />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/find-donors" element={<FindDonorsPage />} />
              <Route path="/emergency-requests" element={<EmergencyRequestsPage />} />
              <Route path="/become-a-donor" element={<BecomeDonorPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

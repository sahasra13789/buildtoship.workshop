import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/Layout/AppShell';
import { ProtectedRoute } from './components/Auth/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { DashboardPage } from './pages/DashboardPage';
import { PlotsPage } from './pages/PlotsPage';
import { SoilCropPage } from './pages/SoilCropPage';
import { PestScanPage } from './pages/PestScanPage';
import { IrrigationWeatherPage } from './pages/IrrigationWeatherPage';
import { PlansPage } from './pages/PlansPage';
import { AssistantPage } from './pages/AssistantPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/plots" element={<PlotsPage />} />
          <Route path="/advisories/soil-crop" element={<SoilCropPage />} />
          <Route path="/advisories/pest-scan" element={<PestScanPage />} />
          <Route path="/advisories/irrigation-weather" element={<IrrigationWeatherPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}


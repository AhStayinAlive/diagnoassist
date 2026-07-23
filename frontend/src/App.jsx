import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { PatientProvider } from './contexts/PatientContext';
import { EpisodeProvider } from './contexts/EpisodeContext';
import { EncounterProvider } from './contexts/EncounterContext';
import { NavigationProvider } from './contexts/NavigationContext';
import { NotificationProvider } from './components/common/Notification';
import { StorageManager } from './utils/storage';
import { DemoProvider } from './components/demo/DemoContext';
import DemoLauncher from './components/demo/DemoLauncher';

// Import components
import DoctorDashboard from './components/Dashboard/DoctorDashboard';
import PatientList from './components/PatientManagement/PatientList';
import PatientDashboard from './components/Dashboard/PatientDashboard';
import EpisodeWorkspace from './components/Episode/EpisodeWorkspace';
import Schedule from './components/Schedule/Schedule';
import Reports from './components/Reports/Reports';
import Profile from './components/Profile/Profile';
import NotificationsPage from './components/Notifications/NotificationsPage';

function AppProviders({ children }) {
  // Keep the public demo deterministic even when a visitor has stale local data.
  StorageManager.initializeWithSampleData();

  return (
    <NotificationProvider>
      <NavigationProvider>
        <PatientProvider>
          <EpisodeProvider>
            <EncounterProvider>
              <DemoProvider>
                {children}
              </DemoProvider>
            </EncounterProvider>
          </EpisodeProvider>
        </PatientProvider>
      </NavigationProvider>
    </NotificationProvider>
  );
}

function App() {
  return (
    <Router>
      <AppProviders>
        <DemoLauncher />
        <Routes>
          <Route path="/" element={<DoctorDashboard />} />
          <Route path="/dashboard" element={
            <DoctorDashboard />
          } />
          <Route path="/patients" element={
            <PatientList />
          } />
          <Route path="/patient/:patientId" element={
            <PatientDashboard />
          } />
          <Route path="/patient/:patientId/episode/:episodeId" element={
            <EpisodeWorkspace />
          } />
          <Route path="/schedule" element={
            <Schedule />
          } />
          <Route path="/reports" element={
            <Reports />
          } />
          <Route path="/profile" element={
            <Profile />
          } />
          <Route path="/notifications" element={
            <NotificationsPage />
          } />
        </Routes>
      </AppProviders>
    </Router>
  );
}

export default App;

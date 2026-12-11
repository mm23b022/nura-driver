import { useEffect } from 'react';
import { HashRouter, MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { Toasts } from './components/ui';
import { LangProvider } from './i18n';
import AccountScreen from './screens/Account';
import HomeScreen from './screens/Home';
import LoginScreen from './screens/Login';
import NotificationsScreen from './screens/Notifications';
import ServiceScreen from './screens/Service';
import TripsScreen from './screens/Trips';
import VehicleScreen from './screens/Vehicle';
import WelcomeScreen from './screens/Welcome';
import { AppStoreProvider, useStore } from './store/AppStore';

function Shell() {
  const { state } = useStore();
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const el = document.getElementById(location.hash.slice(1));
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [location.pathname, location.hash, location.key]);

  if (!state.loggedIn) return <LoginScreen />;
  if (!state.onboarded) return <WelcomeScreen />;

  return (
    <div className="relative mx-auto min-h-full w-full max-w-[440px] bg-[#f6f8f7]">
      <main className="px-4 pb-32">
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/trips" element={<TripsScreen />} />
          <Route path="/vehicle" element={<VehicleScreen />} />
          <Route path="/vehicle/service" element={<ServiceScreen />} />
          <Route path="/account" element={<AccountScreen />} />
          <Route path="/notifications" element={<NotificationsScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  );
}

export default function App() {
  const Router = __SINGLE_FILE__ ? MemoryRouter : HashRouter;
  return (
    <LangProvider>
      <AppStoreProvider>
        <Router>
          <Shell />
          <Toasts />
        </Router>
      </AppStoreProvider>
    </LangProvider>
  );
}

import { useState } from 'react';
import { GSTProvider } from './context/GSTContext';
import { LayoutShell } from './components/LayoutShell';
import { OfflineIndicator } from './components/PWAInstallButton';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { PortalDashboardPage } from './pages/PortalDashboardPage';
import { GSTR1Page } from './pages/GSTR1Page';
import { GSTR2BPage } from './pages/GSTR2BPage';
import { GSTR3BPage } from './pages/GSTR3BPage';
import { ChallanPage } from './pages/ChallanPage';
import { EWayBillPage } from './pages/EWayBillPage';
import { TrackerPage } from './pages/TrackerPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { AppPage } from './types/gst';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [authTab, setAuthTab] = useState<'login' | 'trial'>('trial');

  const navigate = (page: AppPage, nextAuthTab?: 'login' | 'trial') => {
    if (nextAuthTab) setAuthTab(nextAuthTab);
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={navigate} />;
      case 'auth':
        return <AuthPage initialTab={authTab} onNavigate={navigate} />;
      case 'portal':
        return <PortalDashboardPage onNavigate={navigate} />;
      case 'gstr1':
        return <GSTR1Page onNavigate={navigate} />;
      case 'gstr2b':
        return <GSTR2BPage onNavigate={navigate} />;
      case 'gstr3b':
        return <GSTR3BPage onNavigate={navigate} />;
      case 'challan':
        return <ChallanPage onNavigate={navigate} />;
      case 'ewaybill':
        return <EWayBillPage />;
      case 'tracker':
        return <TrackerPage onNavigate={navigate} />;
      case 'resources':
        return <ResourcesPage onNavigate={navigate} />;
      default:
        return <HomePage onNavigate={navigate} />;
    }
  };

  return (
    <GSTProvider>
      <LayoutShell currentPage={currentPage} onNavigate={navigate}>
        {renderPage()}
      </LayoutShell>
      <OfflineIndicator />
    </GSTProvider>
  );
}

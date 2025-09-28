import React from 'react';
import { useState } from 'react';
import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';
import HomePage from './components/Pages/HomePage';
import ProjectsPage from './components/Pages/ProjectsPage';
import KYCPage from './components/Pages/KYCPage';
import ACVAPage from './components/Pages/ACVAPage';
import ValidationPage from './components/Pages/ValidationPage';
import VerificationPage from './components/Pages/VerificationPage';
import XAIPage from './components/Pages/XAIPage';
import MapPage from './components/Pages/MapPage';
import SettingsPage from './components/Pages/SettingsPage';
import SupabaseDebugPage from './components/Debug/SupabaseDebugPage';
import { 
  mockStats, 
  mockProjects, 
  mockAccounts, 
  mockACVAs, 
  mockValidations, 
  mockVerifications 
} from './data/mockData';

function App() {
  const [activeSection, setActiveSection] = useState('home');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // listen for app-level navigation events so pages can request navigation without direct prop drilling
  React.useEffect(() => {
    const handler = (e: any) => {
      if (e?.detail) setActiveSection(e.detail);
    };
    window.addEventListener('app:navigate', handler as EventListener);
    return () => window.removeEventListener('app:navigate', handler as EventListener);
  }, []);

  const renderContent = () => {
    switch (activeSection) {
      case 'home':
        return <HomePage onNavigateToProjects={() => setActiveSection('projects')} />;
      case 'projects':
        return <ProjectsPage />;
      case 'kyc':
        return <KYCPage />;
      case 'acva':
        return <ACVAPage />;
      case 'validation':
        return <ValidationPage />;
      case 'verification':
        return <VerificationPage />;
      case 'xai':
        return <XAIPage />;
      case 'map':
        return <MapPage />;
      case 'settings':
        return <SettingsPage />;
      case 'debug':
        return <SupabaseDebugPage />;
      default:
        return <HomePage onNavigateToProjects={() => setActiveSection('projects')} />;
    }
  };

  return (
    <div className="min-h-screen bg-nee-50">
      <Sidebar activeSection={activeSection} onSectionChange={setActiveSection} collapsed={isSidebarCollapsed} />
      {/* overlay for mobile when sidebar is expanded */}
      {!isSidebarCollapsed && (
        <div onClick={() => setIsSidebarCollapsed(true)} className="fixed inset-0 bg-black/20 z-30 md:hidden" />
      )}
      <div className={`${isSidebarCollapsed ? 'ml-20' : 'ml-64'} transition-all duration-300`}> 
        {activeSection !== 'home' && (
          <Header onToggleSidebar={() => setIsSidebarCollapsed((s) => !s)} collapsed={isSidebarCollapsed} onNavigate={(s) => setActiveSection(s)} />
        )}
        <main className={activeSection === 'home' ? '' : 'pt-0'}>
          <div className="w-full px-6">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;

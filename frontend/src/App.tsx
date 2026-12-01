import React from 'react';
import { Navigation } from './components/Navigation';
import { AppProvider, useApp } from './context/AppContext';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { AIGeneratorPage } from './pages/AIGeneratorPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExperimentLibraryPage } from './pages/ExperimentLibraryPage';
import { LabNotebookPage } from './pages/LabNotebookPage';
import { LabReportPage } from './pages/LabReportPage';
import { LandingPage } from './pages/LandingPage';
import { PhysicalLiveLabPage } from './pages/PhysicalLiveLabPage';
import { VirtualLabPage } from './pages/VirtualLabPage';

const AppRouter: React.FC = () => {
  const { screen } = useApp();

  if (screen === 'landing') return <LandingPage />;
  if (screen === 'auth') return <AuthPage />;

  return (
    <Navigation>
      {screen === 'dashboard' && <DashboardPage />}
      {screen === 'ai-generator' && <AIGeneratorPage />}
      {screen === 'virtual-lab' && <VirtualLabPage />}
      {screen === 'physical-livelab' && <PhysicalLiveLabPage />}
      {screen === 'ai-assistant' && <AIAssistantPage />}
      {screen === 'experiments' && <ExperimentLibraryPage />}
      {screen === 'notebook' && <LabNotebookPage />}
      {screen === 'reports' && <LabReportPage />}
    </Navigation>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}

export default App;

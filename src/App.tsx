import { useState } from 'react';
import { Layout } from './components/Layout/Layout';
import { Home } from './pages/Home';
import { AnchorManagement } from './pages/AnchorManagement';
import { RoomManagement } from './pages/RoomManagement';
import { RuleManagement } from './pages/RuleManagement';
import { SchedulingManagement } from './pages/SchedulingManagement';

type PageName = 'home' | 'anchors' | 'rooms' | 'rules' | 'scheduling';

interface PageConfig {
  path: string;
  component: React.ComponentType;
}

const pages: Record<PageName, PageConfig> = {
  home: { path: '/', component: Home },
  anchors: { path: '/anchors', component: AnchorManagement },
  rooms: { path: '/rooms', component: RoomManagement },
  rules: { path: '/rules', component: RuleManagement },
  scheduling: { path: '/scheduling', component: SchedulingManagement },
};

export default function App() {
  const [currentPath, setCurrentPath] = useState('/');

  const handleNavigate = (path: string) => {
    setCurrentPath(path);
  };

  const getCurrentPage = () => {
    const page = Object.values(pages).find((p) => p.path === currentPath);
    if (!page) return Home;
    return page.component;
  };

  const CurrentPage = getCurrentPage();

  return (
    <Layout currentPath={currentPath} onNavigate={handleNavigate}>
      <CurrentPage />
    </Layout>
  );
}
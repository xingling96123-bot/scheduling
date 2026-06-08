import { Sidebar } from './Sidebar';

interface LayoutProps {
  children: React.ReactNode;
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function Layout({ children, currentPath, onNavigate }: LayoutProps) {
  return (
    <div className="flex">
      <Sidebar currentPath={currentPath} onNavigate={onNavigate} />
      <main className="flex-1 bg-slate-100 min-h-screen">
        {children}
      </main>
    </div>
  );
}
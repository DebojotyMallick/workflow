import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import { useServerStatus } from '../../hooks/useServerStatus';

export default function AppShell() {
  const status = useServerStatus();
  return (
    <div className="flex h-full">
      <Sidebar status={status} />
      <main className="flex-1 overflow-y-auto bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.12),transparent_60%)]">
        <Outlet context={status} />
      </main>
    </div>
  );
}

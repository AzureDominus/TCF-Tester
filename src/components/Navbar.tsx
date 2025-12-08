import { Link, useRouterState } from '@tanstack/react-router';
import { Home, Settings, HelpCircle } from 'lucide-react';
import { clsx } from 'clsx';

export const Navbar = () => {
  const router = useRouterState();
  const currentPath = router.location.pathname;

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/admin', icon: Settings, label: 'Admin' },
    { to: '/help', icon: HelpCircle, label: 'Help' },
  ];

  return (
    <>
      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-[#0a0a0a]/90 backdrop-blur-lg border-t border-white/10 pb-safe z-50 md:hidden">
        <div className="flex justify-around items-center h-16">
          {navItems.map(({ to, icon: Icon, label }) => {
            const isActive = currentPath === to || (to !== '/' && currentPath.startsWith(to));
            return (
              <Link
                key={to}
                to={to}
                className={clsx(
                  'flex flex-col items-center justify-center w-full h-full gap-1 transition-colors',
                  isActive ? 'text-primary' : 'text-muted hover:text-white'
                )}
              >
                <Icon size={20} className={clsx(isActive && 'fill-primary/20')} />
                <span className="text-[10px] font-medium">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Desktop Top Navigation */}
      <nav className="hidden md:block fixed top-0 left-0 right-0 bg-[#0a0a0a]/80 backdrop-blur-lg border-b border-white/10 z-50">
        <div className="max-w-4xl mx-auto px-8 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-display font-bold text-white flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-primary" />
            TCF Tester
          </Link>
          <div className="flex items-center gap-6">
            {navItems.map(({ to, icon: Icon, label }) => {
              const isActive = currentPath === to || (to !== '/' && currentPath.startsWith(to));
              return (
                <Link
                  key={to}
                  to={to}
                  className={clsx(
                    'flex items-center gap-2 text-sm font-medium transition-colors px-3 py-2 rounded-lg',
                    isActive ? 'text-primary bg-primary/10' : 'text-muted hover:text-white hover:bg-white/5'
                  )}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
};

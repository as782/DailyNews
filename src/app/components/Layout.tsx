import { Outlet, Link, useLocation } from 'react-router';
import {
  LayoutDashboard,
  TrendingUp,
  Wrench,
  Sparkles,
  Settings as SettingsIcon,
  Moon,
  Sun,
  Github,
} from 'lucide-react';
import { Button } from './ui/button';
import { useEffect, useState } from 'react';

export function Layout() {
  const GITHUB_REPO_URL = 'https://github.com/as782/DailyNews';
  const location = useLocation();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('theme');
    return (saved as 'light' | 'dark') || 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const navItems = [
    { path: '/', label: '仪表盘', icon: LayoutDashboard },
    { path: '/hotlist', label: '热榜', icon: TrendingUp },
    { path: '/tools', label: '工具箱', icon: Wrench },
    { path: '/entertainment', label: '消遣娱乐', icon: Sparkles },
    { path: '/settings', label: '设置', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <header
        className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 dark:bg-gray-800/95 dark:supports-[backdrop-filter]:bg-gray-800/60"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="container mx-auto flex h-14 items-center justify-between px-3 sm:h-16 sm:px-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <Link to="/" className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 font-bold text-white">
                D
              </div>
              <span className="hidden truncate text-xl font-bold text-gray-900 sm:inline dark:text-white">
                每日资讯台
              </span>
            </Link>
            <nav className="hidden gap-1 md:flex">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link key={item.path} to={item.path}>
                    <Button variant={isActive ? 'secondary' : 'ghost'} size="sm" className="gap-2">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Button>
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 px-2 sm:h-9 sm:px-3">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub Star"
                title="GitHub Star"
              >
                <Github className="h-4 w-4" />
                <span className="hidden sm:inline">Star</span>
              </a>
            </Button>
            <Button variant="outline" size="icon" onClick={toggleTheme} className="h-8 w-8 rounded-full sm:h-9 sm:w-9">
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </header>

      <nav
        className="fixed bottom-0 left-0 right-0 z-50 border-t bg-white/95 backdrop-blur dark:bg-gray-800/95 md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5 gap-1 p-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path} className="min-w-0">
                <Button
                  variant={isActive ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-auto w-full flex-col gap-1 px-1 py-2"
                >
                  <Icon className="h-5 w-5" />
                  <span className="truncate text-[11px] leading-tight">{item.label}</span>
                </Button>
              </Link>
            );
          })}
        </div>
      </nav>

      <main className="container mx-auto px-3 py-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:px-4 sm:py-6 md:pb-6">
        <Outlet />
      </main>
    </div>
  );
}

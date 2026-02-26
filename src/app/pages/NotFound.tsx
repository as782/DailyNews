import { Link } from 'react-router';
import { Button } from '../components/ui/button';
import { Home } from 'lucide-react';

export function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <h1 className="text-6xl font-bold text-gray-900 dark:text-white mb-4">404</h1>
      <p className="text-xl text-gray-600 dark:text-gray-400 mb-8">
        页面不存在
      </p>
      <Link to="/">
        <Button className="gap-2">
          <Home className="h-4 w-4" />
          返回首页
        </Button>
      </Link>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Copy, ExternalLink, Loader2 } from 'lucide-react';
import { getCachedData, setCachedData } from '../../utils/storage';
import { toast } from 'sonner';
import { Skeleton } from '../ui/skeleton';
import {
  fetchSixtySecondsCardData,
  type SixtySecondsCardData,
} from '../../services/sixty-api/content';

export function SixtySecondsCard() {
  const [data, setData] = useState<SixtySecondsCardData | null>(() => getCachedData('60s'));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSixtySecondsCardData();
      setData(result);
      setCachedData('60s', result);
    } catch (err) {
      setError('加载失败，请稍后重试');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!data) {
      fetchData();
    }
  }, []);

  const copyContent = () => {
    if (!data) return;
    const content = `${data.title}\n\n${data.news.join('\n')}\n\n${data.weiyu}`;
    navigator.clipboard.writeText(content);
    toast.success('已复制到剪贴板');
  };

  if (loading && !data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="text-center py-8">
        <p className="text-red-500 mb-4">{error}</p>
        <Button onClick={fetchData} variant="outline" size="sm">
          重试
        </Button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button onClick={copyContent} variant="outline" size="sm" className="gap-2">
          <Copy className="h-4 w-4" />
          复制全文
        </Button>
        <Button onClick={fetchData} variant="outline" size="sm" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '刷新'}
        </Button>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
        <p className="font-medium text-blue-600 dark:text-blue-400">{data.title}</p>
        {data.news.map((item, index) => (
          <p key={index} className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
            {item}
          </p>
        ))}
        <p className="text-sm text-purple-600 dark:text-purple-400 italic pt-2">
          {data.weiyu}
        </p>
      </div>
    </div>
  );
}

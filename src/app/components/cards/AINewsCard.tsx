import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { ExternalLink, Loader2 } from 'lucide-react';
import { getCachedData, setCachedData } from '../../utils/storage';
import { Skeleton } from '../ui/skeleton';
import { fetchAINewsData, type AINewsItem } from '../../services/sixty-api/content';

export function AINewsCard() {
  const [data, setData] = useState<AINewsItem[]>(() => getCachedData('ai-news') || []);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = await fetchAINewsData();
      setData(result);
      setCachedData('ai-news', result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (data.length === 0) {
      fetchData();
    }
  }, []);

  if (loading && data.length === 0) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
        {data.map((item, index) => (
          <div
            key={index}
            className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <h4 className="font-medium text-sm mb-1">{item.title}</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400">{item.summary}</p>
              </div>
              <a href={item.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 text-gray-400 hover:text-gray-600" />
              </a>
            </div>
          </div>
        ))}
      </div>
      <Button onClick={fetchData} variant="outline" size="sm" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '刷新'}
      </Button>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { ExternalLink, Loader2 } from 'lucide-react';
import { getCachedData, setCachedData } from '../../utils/storage';
import { Skeleton } from '../ui/skeleton';
import { fetchAINewsData, type AINewsItem } from '../../services/sixty-api/content';
import { normalizeExternalUrl } from '../../services/sixty-api/client';

function normalizeAiNews(items: AINewsItem[]) {
  return (items || []).map((item) => ({
    ...item,
    url: normalizeExternalUrl(item.url),
  }));
}

export function AINewsCard() {
  const [data, setData] = useState<AINewsItem[]>(() =>
    normalizeAiNews(getCachedData('ai-news') || []),
  );
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = normalizeAiNews(await fetchAINewsData());
      setData(result);
      setCachedData('ai-news', result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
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
              {item.url ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-0"
                >
                  <h4 className="font-medium text-sm mb-1 hover:text-blue-600 dark:hover:text-blue-400">
                    {item.title}
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{item.summary}</p>
                </a>
              ) : (
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-sm mb-1">{item.title}</h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{item.summary}</p>
                </div>
              )}
              {item.url ? (
                <a href={item.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                </a>
              ) : null}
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

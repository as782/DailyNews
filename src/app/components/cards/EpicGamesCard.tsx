import { useEffect, useState } from 'react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';
import { ExternalLink, Loader2 } from 'lucide-react';
import { getCachedData, setCachedData } from '../../utils/storage';
import { fetchEpicGamesData, type EpicGameItem } from '../../services/sixty-api/content';
import { normalizeExternalUrl } from '../../services/sixty-api/client';

function normalizeEpicGames(items: EpicGameItem[]) {
  return (items || []).map((item) => ({
    ...item,
    link: normalizeExternalUrl(item.link),
  }));
}

export function EpicGamesCard() {
  const [data, setData] = useState<EpicGameItem[]>(() =>
    normalizeEpicGames(getCachedData('epic-games') || []),
  );
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = normalizeEpicGames(await fetchEpicGamesData());
      setData(result);
      setCachedData('epic-games', result);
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
        {[1, 2].map((item) => (
          <Skeleton key={item} className="h-28 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
        {data.map((item) => (
          <div key={item.id} className="rounded-lg border p-3 space-y-2">
            <div className="flex gap-3">
              {item.cover ? (
                <img
                  src={item.cover}
                  alt={item.title}
                  className="h-20 w-32 rounded-md object-cover flex-shrink-0"
                />
              ) : (
                <div className="h-20 w-32 rounded-md bg-gray-100 dark:bg-gray-800 flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="font-medium text-sm line-clamp-2">{item.title}</h4>
                  {item.link ? (
                    <a href={item.link} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                    </a>
                  ) : null}
                </div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <Badge variant={item.isFreeNow ? 'default' : 'outline'}>
                    {item.isFreeNow ? '当前免费' : '即将免费'}
                  </Badge>
                  {item.originalPrice && (
                    <span className="text-xs text-gray-500">原价 {item.originalPrice}</span>
                  )}
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                  {item.description || '暂无描述'}
                </p>
              </div>
            </div>
            <div className="text-xs text-gray-500">
              {item.seller ? `${item.seller} · ` : ''}
              {item.isFreeNow ? `截至 ${item.freeEnd || '-'}` : `开始于 ${item.freeStart || '-'}`}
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

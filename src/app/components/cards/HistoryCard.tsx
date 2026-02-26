import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Loader2 } from 'lucide-react';
import { getCachedData, setCachedData } from '../../utils/storage';
import { Skeleton } from '../ui/skeleton';
import { fetchHistoryData, type HistoryItem } from '../../services/sixty-api/content';

export function HistoryCard() {
  const [data, setData] = useState<HistoryItem[]>(() => getCachedData('history') || []);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = await fetchHistoryData();
      setData(result);
      setCachedData('history', result);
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
      <div className="space-y-2">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
        {data.map((item, index) => (
          <div
            key={index}
            className="p-2 rounded bg-gray-50 dark:bg-gray-800"
          >
            <div className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-1">
              {item.year}
            </div>
            <div className="text-sm">{item.event}</div>
          </div>
        ))}
      </div>
      <Button onClick={fetchData} variant="outline" size="sm" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '刷新'}
      </Button>
    </div>
  );
}

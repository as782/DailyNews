import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Loader2 } from 'lucide-react';
import { getCachedData, setCachedData } from '../../utils/storage';
import { fetchMoyuText } from '../../services/sixty-api/content';

export function MoyuCard() {
  const [data, setData] = useState<string>(() => getCachedData('moyu') || '');
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = await fetchMoyuText();
      setData(result);
      setCachedData('moyu', result);
    } catch (err) {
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

  return (
    <div className="space-y-3">
      <div className="p-4 rounded-lg bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20">
        <p className="text-center whitespace-pre-line text-sm">{data || '加载中...'}</p>
      </div>
      <Button onClick={fetchData} variant="outline" size="sm" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '刷新'}
      </Button>
    </div>
  );
}

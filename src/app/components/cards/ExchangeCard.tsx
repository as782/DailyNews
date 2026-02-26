import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Loader2, TrendingUp, TrendingDown } from 'lucide-react';
import { getCachedData, setCachedData } from '../../utils/storage';
import { Skeleton } from '../ui/skeleton';
import { fetchExchangeRates } from '../../services/sixty-api/content';

interface ExchangeRate {
  currency: string;
  name: string;
  rate: number;
  change: number;
}

export function ExchangeCard() {
  const [data, setData] = useState<ExchangeRate[]>(() => getCachedData('exchange') || []);
  const [loading, setLoading] = useState(false);

  const currencyNames: Record<string, string> = {
    USD: '美元',
    EUR: '欧元',
    GBP: '英镑',
    JPY: '日元',
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const targetCurrencies = ['USD', 'EUR', 'GBP', 'JPY'];
      const previousRates = new Map(data.map((item) => [item.currency, item.rate]));
      const result = await fetchExchangeRates(targetCurrencies);

      const latestData: ExchangeRate[] = result.rates.map((item) => {
        const displayRate = Number((1 / item.rate).toFixed(item.currency === 'JPY' ? 3 : 4));
        const previousRate = previousRates.get(item.currency);
        const change =
          previousRate !== undefined ? Number((displayRate - previousRate).toFixed(4)) : 0;

        return {
          currency: item.currency,
          name: currencyNames[item.currency] || item.currency,
          rate: displayRate,
          change,
        };
      });

      setData(latestData);
      setCachedData('exchange', latestData);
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
      <div className="space-y-2">
        {data.map((item) => (
          <div
            key={item.currency}
            className="flex items-center justify-between p-2 rounded bg-gray-50 dark:bg-gray-800"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400 w-12">
                {item.currency}
              </span>
              <span className="text-sm">{item.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{item.rate}</span>
              <div className={`flex items-center gap-1 text-xs text-${item.change >= 0 ? 'green' : 'red'}-600`}>
                {item.change >= 0 ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {Math.abs(item.change)}
              </div>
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

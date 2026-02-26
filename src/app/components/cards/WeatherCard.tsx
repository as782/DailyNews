import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Cloud, CloudRain, Sun, Wind, Droplets, Loader2 } from 'lucide-react';
import { getCachedData, setCachedData, getSettings } from '../../utils/storage';
import { Skeleton } from '../ui/skeleton';
import {
  fetchWeatherData,
  type WeatherCardData,
} from '../../services/sixty-api/content';

export function WeatherCard() {
  const [data, setData] = useState<WeatherCardData | null>(() => getCachedData('weather'));
  const [loading, setLoading] = useState(false);
  const settings = getSettings();

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = await fetchWeatherData(settings.city);
      setData(result);
      setCachedData('weather', result);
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

  const getWeatherIcon = (weather: string) => {
    if (weather.includes('雨')) return <CloudRain className="h-5 w-5 text-blue-500" />;
    if (weather.includes('云')) return <Cloud className="h-5 w-5 text-gray-500" />;
    return <Sun className="h-5 w-5 text-yellow-500" />;
  };

  if (loading && !data) {
    return <Skeleton className="h-48 w-full" />;
  }

  if (!data) return null;

  return (
    <div className="space-y-4">
      {/* Current Weather */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {getWeatherIcon(data.weather)}
            <span className="text-sm text-gray-600 dark:text-gray-400">{data.city}</span>
          </div>
          <div className="text-4xl font-bold text-gray-900 dark:text-white">{data.temp}°C</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">{data.weather}</div>
        </div>
        <div className="text-right text-sm text-gray-600 dark:text-gray-400 space-y-1">
          <div className="flex items-center gap-1">
            <Wind className="h-4 w-4" />
            {data.wind}
          </div>
          <div className="flex items-center gap-1">
            <Droplets className="h-4 w-4" />
            {data.humidity}
          </div>
        </div>
      </div>

      {/* Forecast */}
      <div className="grid grid-cols-4 gap-2 pt-4 border-t dark:border-gray-700">
        {data.forecast.map((day, index) => (
          <div key={index} className="text-center">
            <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">{day.date}</div>
            <div className="flex justify-center mb-1">
              {getWeatherIcon(day.weather)}
            </div>
            <div className="text-xs font-medium">{day.temp}</div>
          </div>
        ))}
      </div>

      <Button onClick={fetchData} variant="outline" size="sm" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '刷新'}
      </Button>
    </div>
  );
}

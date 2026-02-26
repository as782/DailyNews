import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Download, ExternalLink, Loader2 } from 'lucide-react';
import { getCachedData, setCachedData } from '../../utils/storage';
import { toast } from 'sonner';
import {
  fetchBingWallpaperData,
  type BingWallpaperData,
} from '../../services/sixty-api/content';

export function BingWallpaperCard() {
  const [data, setData] = useState<BingWallpaperData | null>(() =>
    getCachedData('bing-wallpaper'),
  );
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = await fetchBingWallpaperData();
      setData(result);
      setCachedData('bing-wallpaper', result);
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

  const downloadImage = () => {
    if (!data) return;
    const link = document.createElement('a');
    link.href = data.url;
    link.download = 'bing-wallpaper.jpg';
    link.click();
    toast.success('开始下载壁纸');
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-48 bg-gray-100 dark:bg-gray-800 rounded-lg">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-3">
      <div className="relative rounded-lg overflow-hidden group">
        <img
          src={data.url}
          alt={data.title}
          className="w-full h-48 object-cover"
        />
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button onClick={downloadImage} variant="secondary" size="sm" className="gap-2">
            <Download className="h-4 w-4" />
            下载
          </Button>
          <Button asChild variant="secondary" size="sm" className="gap-2">
            <a href={data.url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" />
              查看
            </a>
          </Button>
        </div>
      </div>
      <div>
        <p className="text-sm font-medium">{data.title}</p>
        <p className="text-xs text-gray-600 dark:text-gray-400">{data.copyright}</p>
      </div>
      <Button onClick={fetchData} variant="outline" size="sm" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '刷新'}
      </Button>
    </div>
  );
}

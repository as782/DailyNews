import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { ExternalLink, TrendingUp } from 'lucide-react';
import { getCachedData, setCachedData } from '../../utils/storage';
import { Link } from 'react-router';
import { Badge } from '../ui/badge';
import { fetchHotListByPlatform } from '../../services/sixty-api/hotlist';

interface HotItem {
  title: string;
  hot: string;
  url: string;
  cover?: string;
}

interface PlatformHot {
  platform: string;
  items: HotItem[];
}

export function HotListPreviewCard() {
  const [data, setData] = useState<PlatformHot[]>(() => getCachedData('hotlist-preview') || []);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [weibo, zhihu, bilibili, douyin] = await Promise.all([
        fetchHotListByPlatform('weibo', 3),
        fetchHotListByPlatform('zhihu', 3),
        fetchHotListByPlatform('bilibili', 3),
        fetchHotListByPlatform('douyin', 3),
      ]);

      const result: PlatformHot[] = [
        {
          platform: '微博',
          items: weibo.map((item) => ({ title: item.title, hot: item.hot, url: item.url, cover: item.cover })),
        },
        {
          platform: '知乎',
          items: zhihu.map((item) => ({ title: item.title, hot: item.hot, url: item.url, cover: item.cover })),
        },
        {
          platform: 'B站',
          items: bilibili.map((item) => ({ title: item.title, hot: item.hot, url: item.url, cover: item.cover })),
        },
        {
          platform: '抖音',
          items: douyin.map((item) => ({ title: item.title, hot: item.hot, url: item.url, cover: item.cover })),
        },
      ];

      setData(result);
      setCachedData('hotlist-preview', result);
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

  const platformColors: Record<string, { bg: string; invertInDark?: boolean }> = {
    '微博': { bg: 'red-500' },
    '知乎': { bg: 'blue-500' },
    'B站': { bg: 'pink-500' },
    '抖音': { bg: 'black', invertInDark: true },
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.map((platform) => (
          <div key={platform.platform} className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge
                className={`bg-${(platformColors[platform.platform] || { bg: 'gray-500' }).bg} ${
                  platformColors[platform.platform]?.invertInDark ? 'dark:bg-white dark:text-black' : ''
                }`}
              >
                {platform.platform}
              </Badge>
            </div>
            <div className="space-y-1">
              {platform.items.map((item, index) => (
                <a
                  key={index}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2 p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors group"
                >
                  {item.cover ? (
                    <img
                      src={item.cover}
                      alt={item.title}
                      className="hidden lg:block h-10 w-16 object-cover rounded-sm flex-shrink-0"
                    />
                  ) : null}
                  <span className="text-xs font-medium text-gray-400 mt-0.5">
                    {index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      {item.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-500">
                    <TrendingUp className="h-3 w-3" />
                    {item.hot}
                  </div>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Link to="/hotlist" className="flex-1">
          <Button variant="outline" className="w-full">
            查看全部热榜
          </Button>
        </Link>
        <Button onClick={fetchData} variant="outline" disabled={loading}>
          刷新
        </Button>
      </div>
    </div>
  );
}

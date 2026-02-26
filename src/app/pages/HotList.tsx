import { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Search, TrendingUp, ExternalLink, Copy, Loader2 } from 'lucide-react';
import { getCachedData, setCachedData } from '../utils/storage';
import { toast } from 'sonner';
import {
  fetchAllHotList,
  fetchHotListByPlatform,
  type HotListItem,
  type HotPlatformId,
} from '../services/sixty-api/hotlist';

const PLATFORMS = [
  { id: 'all', name: '全部' },
  { id: 'weibo', name: '微博' },
  { id: 'zhihu', name: '知乎' },
  { id: 'bilibili', name: 'B站' },
  { id: 'douyin', name: '抖音' },
  { id: 'baidu', name: '百度' },
  { id: 'toutiao', name: '头条' },
];

export function HotList() {
  const [platform, setPlatform] = useState('all');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<HotListItem[]>(() => getCachedData('hotlist') || []);
  const [loading, setLoading] = useState(false);

  const fetchData = async (platformId: string) => {
    setLoading(true);
    try {
      const result =
        platformId === 'all'
          ? await fetchAllHotList(50)
          : await fetchHotListByPlatform(platformId as HotPlatformId, 50);

      setData(result);
      setCachedData('hotlist', result);
    } catch (err) {
      console.error(err);
      toast.error('加载失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(platform);
  }, [platform]);

  const filteredData = data.filter(item =>
    item.title.toLowerCase().includes(search.toLowerCase())
  );

  const copyTitles = () => {
    const titles = filteredData.map(item => `${item.rank}. ${item.title}`).join('\n');
    navigator.clipboard.writeText(titles);
    toast.success('已复制标题列表');
  };

  const platformColors: Record<string, { bg: string; invertInDark?: boolean }> = {
    '微博': { bg: 'red-500' },
    '知乎': { bg: 'blue-500' },
    'B站': { bg: 'pink-500' },
    '抖音': { bg: 'black', invertInDark: true },
    '百度': { bg: 'blue-600' },
    '头条': { bg: 'red-600' },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">热榜聚合</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            实时追踪各平台热门话题
          </p>
        </div>
        <Button onClick={copyTitles} variant="outline" className="gap-2">
          <Copy className="h-4 w-4" />
          <span className="hidden sm:inline">复制列表</span>
        </Button>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="搜索热榜内容..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          onClick={() => fetchData(platform)}
          variant="outline"
          disabled={loading}
          className="gap-2"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <TrendingUp className="h-4 w-4" />
          )}
          刷新
        </Button>
      </div>

      {/* Platform Tabs */}
      <Tabs value={platform} onValueChange={setPlatform}>
        <TabsList className="w-full justify-start overflow-x-auto">
          {PLATFORMS.map((p) => (
            <TabsTrigger key={p.id} value={p.id}>
              {p.name}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={platform} className="mt-6">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          ) : (
            <div className="space-y-2">
              {filteredData.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  没有找到相关内容
                </div>
              ) : (
                filteredData.map((item) => (
                  <Card
                    key={item.rank}
                    className="p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0">
                        <div className={`w-8 h-8 rounded flex items-center justify-center font-bold ${
                          item.rank <= 3
                            ? 'bg-gradient-to-br from-yellow-400 to-orange-500 text-white'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                        }`}>
                          {item.rank}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge
                            className={`bg-${(platformColors[item.platform] || { bg: 'gray-500' }).bg} ${
                              platformColors[item.platform]?.invertInDark ? 'dark:bg-white dark:text-black' : ''
                            }`}
                          >
                            {item.platform}
                          </Badge>
                        </div>
                        <h3 className="text-base font-medium mb-1">
                          {item.title}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-1">
                            <TrendingUp className="h-4 w-4" />
                            热度: {item.hot}
                          </div>
                        </div>
                      </div>
                      {item.cover && (
                        <img
                          src={item.cover}
                          alt={item.title}
                          className="hidden md:block h-16 w-28 object-cover rounded-md flex-shrink-0"
                        />
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        asChild
                      >
                        <a href={item.url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

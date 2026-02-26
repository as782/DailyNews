import { normalizeExternalUrl, requestSixtyApi } from './client';

export type HotPlatformId =
  | 'weibo'
  | 'zhihu'
  | 'bilibili'
  | 'douyin'
  | 'baidu'
  | 'toutiao';

interface HotListEntry {
  title: string;
  hot: string;
  url: string;
  platform: string;
  cover?: string;
}

export interface HotListItem extends HotListEntry {
  rank: number;
}

const PLATFORM_CONFIG: Record<
  HotPlatformId,
  { endpoint: string; label: string }
> = {
  weibo: { endpoint: '/v2/weibo', label: '微博' },
  zhihu: { endpoint: '/v2/zhihu', label: '知乎' },
  bilibili: { endpoint: '/v2/bili', label: 'B站' },
  douyin: { endpoint: '/v2/douyin', label: '抖音' },
  baidu: { endpoint: '/v2/baidu/hot', label: '百度' },
  toutiao: { endpoint: '/v2/toutiao', label: '头条' },
};

const DEFAULT_ALL_PLATFORMS: HotPlatformId[] = [
  'weibo',
  'zhihu',
  'bilibili',
  'douyin',
  'baidu',
  'toutiao',
];

function normalizeHotValue(value: unknown) {
  if (typeof value === 'number') {
    if (value >= 100000000) return `${(value / 100000000).toFixed(1)}亿`;
    if (value >= 10000) return `${(value / 10000).toFixed(1)}万`;
    return String(value);
  }
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }
  return '';
}

function normalizeEntry(platformId: HotPlatformId, item: any): HotListEntry {
  const platform = PLATFORM_CONFIG[platformId].label;

  const hot = [
    normalizeHotValue(item.hot_value_desc),
    normalizeHotValue(item.score_desc),
    normalizeHotValue(item.hot_value),
    normalizeHotValue(item.score),
  ].find(Boolean);

  return {
    title: item.title || item.word || '未知标题',
    hot: hot || '-',
    url: normalizeExternalUrl(item.link || item.url),
    platform,
    cover: typeof item.cover === 'string' ? item.cover : undefined,
  };
}

async function fetchPlatformEntries(
  platformId: HotPlatformId,
  limit: number,
): Promise<HotListEntry[]> {
  const { endpoint } = PLATFORM_CONFIG[platformId];
  const data = await requestSixtyApi<any[]>(endpoint);
  return (data || []).slice(0, limit).map((item) => normalizeEntry(platformId, item));
}

export async function fetchHotListByPlatform(
  platformId: HotPlatformId,
  limit = 50,
): Promise<HotListItem[]> {
  const items = await fetchPlatformEntries(platformId, limit);
  return items.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}

export async function fetchAllHotList(limit = 50): Promise<HotListItem[]> {
  const perPlatform = Math.max(5, Math.ceil(limit / DEFAULT_ALL_PLATFORMS.length));
  const groups = await Promise.all(
    DEFAULT_ALL_PLATFORMS.map((platformId) =>
      fetchPlatformEntries(platformId, perPlatform),
    ),
  );

  const merged: HotListEntry[] = [];

  for (let i = 0; merged.length < limit; i += 1) {
    let hasNext = false;
    for (const group of groups) {
      if (group[i]) {
        merged.push(group[i]);
        hasNext = true;
        if (merged.length >= limit) {
          break;
        }
      }
    }
    if (!hasNext) {
      break;
    }
  }

  return merged.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}

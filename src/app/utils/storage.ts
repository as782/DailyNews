// Types for dashboard cards
export interface CardConfig {
  id: string;
  type: string;
  title: string;
  visible: boolean;
  order: number;
  size?: 'small' | 'medium' | 'large';
}

export interface UserSettings {
  city: string;
  language: string;
  theme: 'light' | 'dark';
  refreshInterval: number;
  cards: CardConfig[];
  currency: string;
}

// Default card configurations
export const DEFAULT_CARDS: CardConfig[] = [
  { id: '60s', type: '60s', title: '每天60秒读懂世界', visible: true, order: 0, size: 'large' },
  { id: 'weather', type: 'weather', title: '天气预报', visible: true, order: 1, size: 'medium' },
  { id: 'ai-news', type: 'ai-news', title: 'AI资讯快报', visible: true, order: 2, size: 'medium' },
  { id: 'bing-wallpaper', type: 'bing-wallpaper', title: '必应每日壁纸', visible: true, order: 3, size: 'medium' },
  { id: 'history', type: 'history', title: '历史上的今天', visible: true, order: 4, size: 'small' },
  { id: 'moyu', type: 'moyu', title: '摸鱼日报', visible: true, order: 5, size: 'small' },
  { id: 'exchange', type: 'exchange', title: '实时汇率', visible: true, order: 6, size: 'small' },
  { id: 'hotlist-preview', type: 'hotlist-preview', title: '热榜速览', visible: true, order: 7, size: 'large' },
  { id: 'epic-games', type: 'epic-games', title: 'Epic 限免游戏', visible: true, order: 8, size: 'large' },
];

export const DEFAULT_SETTINGS: UserSettings = {
  city: '北京',
  language: 'zh',
  theme: 'light',
  refreshInterval: 30,
  cards: DEFAULT_CARDS,
  currency: 'USD',
};

// LocalStorage keys
export const STORAGE_KEYS = {
  SETTINGS: 'dashboard_settings',
  CACHE_PREFIX: 'dashboard_cache_',
};

function mergeCardsWithDefaults(savedCards?: CardConfig[]): CardConfig[] {
  if (!savedCards || savedCards.length === 0) {
    return DEFAULT_CARDS.map((card) => ({ ...card }));
  }

  const defaultCardMap = new Map(DEFAULT_CARDS.map((card) => [card.id, card]));
  const mergedCards: CardConfig[] = [];

  savedCards.forEach((savedCard) => {
    const defaultCard = defaultCardMap.get(savedCard.id);

    if (defaultCard) {
      mergedCards.push({ ...defaultCard, ...savedCard });
      defaultCardMap.delete(savedCard.id);
    } else {
      mergedCards.push(savedCard);
    }
  });

  let nextOrder = mergedCards.reduce((max, card) => Math.max(max, card.order), -1) + 1;

  defaultCardMap.forEach((card) => {
    mergedCards.push({
      ...card,
      order: nextOrder,
    });
    nextOrder += 1;
  });

  return mergedCards.sort((a, b) => a.order - b.order);
}

// API Cache helper
export function getCachedData<T>(key: string): T | null {
  try {
    const cached = localStorage.getItem(STORAGE_KEYS.CACHE_PREFIX + key);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      return data as T;
    }
  } catch (error) {
    console.error('Error reading cache:', error);
  }
  return null;
}

export function setCachedData<T>(key: string, data: T): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.CACHE_PREFIX + key,
      JSON.stringify({ data, timestamp: Date.now() })
    );
  } catch (error) {
    console.error('Error writing cache:', error);
  }
}

// Settings helper
export function getSettings(): UserSettings {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (saved) {
      const settings = JSON.parse(saved);
      // Merge with defaults to ensure all fields exist
      return {
        ...DEFAULT_SETTINGS,
        ...settings,
        cards: mergeCardsWithDefaults(settings.cards),
      };
    }
  } catch (error) {
    console.error('Error reading settings:', error);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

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
  layoutVersion: number;
}

const DASHBOARD_LAYOUT_VERSION = 2;

// Compact default layout for 3-column desktop grid:
// Row 1: 60s (2 cols) + hotlist (1 col)
// Row 2: weather (2 cols) + ai-news (1 col)
// Row 3: wallpaper (2 cols) + epic (1 col)
// Row 4: history + moyu + exchange
export const DEFAULT_CARDS: CardConfig[] = [
  { id: '60s', type: '60s', title: '每天60秒读懂世界', visible: true, order: 0, size: 'medium' },
  { id: 'hotlist-preview', type: 'hotlist-preview', title: '热榜速览', visible: true, order: 1, size: 'small' },
  { id: 'weather', type: 'weather', title: '天气预报', visible: true, order: 2, size: 'medium' },
  { id: 'ai-news', type: 'ai-news', title: 'AI资讯快报', visible: true, order: 3, size: 'small' },
  { id: 'bing-wallpaper', type: 'bing-wallpaper', title: '必应每日壁纸', visible: true, order: 4, size: 'medium' },
  { id: 'epic-games', type: 'epic-games', title: 'Epic 限免游戏', visible: true, order: 5, size: 'small' },
  { id: 'history', type: 'history', title: '历史上的今天', visible: true, order: 6, size: 'small' },
  { id: 'moyu', type: 'moyu', title: '摸鱼日报', visible: true, order: 7, size: 'small' },
  { id: 'exchange', type: 'exchange', title: '实时汇率', visible: true, order: 8, size: 'small' },
];

const LEGACY_DEFAULT_LAYOUT: Record<string, { order: number; size: CardConfig['size'] }> = {
  '60s': { order: 0, size: 'large' },
  weather: { order: 1, size: 'medium' },
  'ai-news': { order: 2, size: 'medium' },
  'bing-wallpaper': { order: 3, size: 'medium' },
  history: { order: 4, size: 'small' },
  moyu: { order: 5, size: 'small' },
  exchange: { order: 6, size: 'small' },
  'hotlist-preview': { order: 7, size: 'large' },
  'epic-games': { order: 8, size: 'large' },
};

export const DEFAULT_SETTINGS: UserSettings = {
  city: '北京',
  language: 'zh',
  theme: 'light',
  refreshInterval: 30,
  cards: DEFAULT_CARDS.map((card) => ({ ...card })),
  currency: 'USD',
  layoutVersion: DASHBOARD_LAYOUT_VERSION,
};

// LocalStorage keys
export const STORAGE_KEYS = {
  SETTINGS: 'dashboard_settings',
  CACHE_PREFIX: 'dashboard_cache_',
};

function cloneDefaultSettings(): UserSettings {
  return {
    ...DEFAULT_SETTINGS,
    cards: DEFAULT_CARDS.map((card) => ({ ...card })),
  };
}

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

function isUsingLegacyDefaultLayout(cards: CardConfig[]): boolean {
  const cardMap = new Map(cards.map((card) => [card.id, card]));

  return Object.entries(LEGACY_DEFAULT_LAYOUT).every(([id, legacy]) => {
    const card = cardMap.get(id);
    if (!card) {
      return false;
    }

    return (
      card.order === legacy.order &&
      (card.size || 'medium') === (legacy.size || 'medium')
    );
  });
}

function applyCompactDefaultLayout(cards: CardConfig[]): CardConfig[] {
  const defaultCardIds = new Set(DEFAULT_CARDS.map((card) => card.id));
  const savedCardMap = new Map(cards.map((card) => [card.id, card]));

  const normalizedDefaultCards = DEFAULT_CARDS.map((card) => {
    const saved = savedCardMap.get(card.id);
    return {
      ...card,
      visible: saved?.visible ?? card.visible,
    };
  });

  const extraCards = cards
    .filter((card) => !defaultCardIds.has(card.id))
    .sort((a, b) => a.order - b.order)
    .map((card, index) => ({
      ...card,
      order: normalizedDefaultCards.length + index,
    }));

  return [...normalizedDefaultCards, ...extraCards];
}

// API Cache helper
export function getCachedData<T>(key: string): T | null {
  try {
    const cached = localStorage.getItem(STORAGE_KEYS.CACHE_PREFIX + key);
    if (cached) {
      const { data } = JSON.parse(cached) as { data: T; timestamp: number };
      return data;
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
      JSON.stringify({ data, timestamp: Date.now() }),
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
      const parsed = JSON.parse(saved) as Partial<UserSettings>;
      const mergedCards = mergeCardsWithDefaults(parsed.cards);
      const savedLayoutVersion =
        typeof parsed.layoutVersion === 'number' ? parsed.layoutVersion : 1;

      const shouldMigrateLegacyLayout =
        savedLayoutVersion < DASHBOARD_LAYOUT_VERSION &&
        isUsingLegacyDefaultLayout(mergedCards);

      const nextSettings: UserSettings = {
        ...cloneDefaultSettings(),
        ...parsed,
        cards: shouldMigrateLegacyLayout
          ? applyCompactDefaultLayout(mergedCards)
          : mergedCards,
        layoutVersion: DASHBOARD_LAYOUT_VERSION,
      };

      if (shouldMigrateLegacyLayout) {
        saveSettings(nextSettings);
      }

      return nextSettings;
    }
  } catch (error) {
    console.error('Error reading settings:', error);
  }
  return cloneDefaultSettings();
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({
        ...settings,
        layoutVersion: DASHBOARD_LAYOUT_VERSION,
      }),
    );
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

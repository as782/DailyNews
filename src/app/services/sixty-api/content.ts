import { normalizeExternalUrl, requestSixtyApi } from './client';

interface SixtySecondsResponse {
  date: string;
  day_of_week?: string;
  news: string[];
  tip?: string;
  cover?: string;
  image?: string;
}

interface AiNewsResponse {
  news: Array<{
    title: string;
    detail?: string;
    link?: string;
  }>;
}

interface BingWallpaperResponse {
  title?: string;
  cover?: string;
  cover_4k?: string;
  copyright?: string;
}

interface HistoryResponse {
  items: Array<{
    year: string;
    title: string;
  }>;
}

interface MoyuResponse {
  countdown?: {
    toWeekEnd?: number;
    toFriday?: number;
    toMonthEnd?: number;
    toYearEnd?: number;
  };
  nextHoliday?: {
    name?: string;
    date?: string;
    until?: number;
  };
  moyuQuote?: string;
}

interface WeatherRealtimeResponse {
  location: {
    city?: string;
    name?: string;
  };
  weather: {
    condition: string;
    temperature: number;
    wind_direction?: string;
    wind_power?: string;
    humidity?: number;
  };
}

interface WeatherForecastResponse {
  daily_forecast: Array<{
    date: string;
    day_condition: string;
    night_condition: string;
    max_temperature: number;
    min_temperature: number;
  }>;
}

interface ExchangeRateResponse {
  base_code: string;
  updated: string;
  rates: Array<{
    currency: string;
    rate: number;
  }>;
}

interface EpicGameResponseItem {
  id: string;
  title: string;
  cover?: string;
  description?: string;
  original_price_desc?: string;
  seller?: string;
  is_free_now?: boolean;
  free_start?: string;
  free_end?: string;
  link?: string;
}

export interface SixtySecondsCardData {
  title: string;
  news: string[];
  weiyu: string;
  image: string;
}

export interface AINewsItem {
  title: string;
  summary: string;
  url: string;
}

export interface BingWallpaperData {
  url: string;
  title: string;
  copyright: string;
}

export interface HistoryItem {
  year: string;
  event: string;
}

export interface WeatherCardData {
  city: string;
  temp: number;
  weather: string;
  wind: string;
  humidity: string;
  forecast: Array<{
    date: string;
    temp: string;
    weather: string;
  }>;
}

export interface ExchangeRatesData {
  baseCode: string;
  updated: string;
  rates: Array<{
    currency: string;
    rate: number;
  }>;
}

export interface EpicGameItem {
  id: string;
  title: string;
  cover: string;
  description: string;
  originalPrice: string;
  seller: string;
  isFreeNow: boolean;
  freeStart: string;
  freeEnd: string;
  link: string;
}

const WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function formatWeekday(dateStr: string) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) {
    return dateStr;
  }
  return WEEKDAY_NAMES[date.getDay()];
}

export async function fetchSixtySecondsCardData(): Promise<SixtySecondsCardData> {
  const data = await requestSixtyApi<SixtySecondsResponse>('/v2/60s');

  const title = `${data.date}，${data.day_of_week || ''}，在这里每天60秒读懂世界！`;
  const weiyu = data.tip ? `【微语】${data.tip}` : '【微语】今日继续加油。';

  return {
    title,
    news: data.news || [],
    weiyu,
    image: data.image || data.cover || '',
  };
}

export async function fetchAINewsData(): Promise<AINewsItem[]> {
  const data = await requestSixtyApi<AiNewsResponse>('/v2/ai-news');
  return (data.news || []).map((item) => ({
    title: item.title,
    summary: item.detail || '',
    url: normalizeExternalUrl(item.link),
  }));
}

export async function fetchBingWallpaperData(): Promise<BingWallpaperData> {
  const data = await requestSixtyApi<BingWallpaperResponse>('/v2/bing');
  return {
    url: data.cover_4k || data.cover || '',
    title: data.title || '必应每日壁纸',
    copyright: data.copyright || '',
  };
}

export async function fetchHistoryData(): Promise<HistoryItem[]> {
  const data = await requestSixtyApi<HistoryResponse>('/v2/today-in-history');
  return (data.items || []).map((item) => ({
    year: `${item.year}年`,
    event: item.title,
  }));
}

export async function fetchMoyuText(): Promise<string> {
  const data = await requestSixtyApi<MoyuResponse>('/v2/moyu');
  const toWeekend = data.countdown?.toWeekEnd ?? 0;
  const toFriday = data.countdown?.toFriday ?? 0;
  const nextHoliday = data.nextHoliday;

  const holidayLine =
    nextHoliday?.name && nextHoliday?.until !== undefined
      ? `距离${nextHoliday.name}还有 ${nextHoliday.until} 天`
      : '';

  const lines = [
    `距离周末还有 ${toWeekend} 天`,
    `距离周五还有 ${toFriday} 天`,
    holidayLine,
    '',
    data.moyuQuote || '继续加油，坚持就是胜利。',
  ].filter(Boolean);

  return lines.join('\n');
}

export async function fetchWeatherData(city: string): Promise<WeatherCardData> {
  const [realtimeData, forecastData] = await Promise.all([
    requestSixtyApi<WeatherRealtimeResponse>('/v2/weather/realtime', { query: city }),
    requestSixtyApi<WeatherForecastResponse>('/v2/weather/forecast', { query: city }),
  ]);

  const weather = realtimeData.weather;
  const forecast = (forecastData.daily_forecast || []).slice(0, 4).map((item) => ({
    date: formatWeekday(item.date),
    temp: `${item.min_temperature}°/${item.max_temperature}°`,
    weather: item.day_condition || item.night_condition,
  }));

  return {
    city: realtimeData.location.city || realtimeData.location.name || city,
    temp: weather.temperature,
    weather: weather.condition,
    wind: `${weather.wind_direction || '-'}${weather.wind_power || ''}`.trim(),
    humidity: `${weather.humidity ?? '-'}%`,
    forecast,
  };
}

export async function fetchExchangeRates(
  currencies: string[],
): Promise<ExchangeRatesData> {
  const data = await requestSixtyApi<ExchangeRateResponse>('/v2/exchange-rate');
  const rateMap = new Map((data.rates || []).map((item) => [item.currency, item.rate]));

  return {
    baseCode: data.base_code,
    updated: data.updated,
    rates: currencies
      .map((currency) => currency.toUpperCase())
      .map((currency) => ({
        currency,
        rate: rateMap.get(currency) || 0,
      }))
      .filter((item) => item.rate > 0),
  };
}

export async function fetchEpicGamesData(): Promise<EpicGameItem[]> {
  const data = await requestSixtyApi<EpicGameResponseItem[]>('/v2/epic');

  return (data || []).map((item) => ({
    id: item.id,
    title: item.title,
    cover: item.cover || '',
    description: item.description || '',
    originalPrice: item.original_price_desc || '',
    seller: item.seller || '',
    isFreeNow: Boolean(item.is_free_now),
    freeStart: item.free_start || '',
    freeEnd: item.free_end || '',
    link: normalizeExternalUrl(item.link),
  }));
}

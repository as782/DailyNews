const DEFAULT_API_BASE_URL = 'https://60s.viki.moe';

type QueryValue = string | number | boolean | null | undefined;

interface SixtyApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

function normalizeBaseUrl(url: string) {
  return url.endsWith('/') ? url.slice(0, -1) : url;
}

const API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_60S_API_BASE_URL || DEFAULT_API_BASE_URL,
);

export function normalizeExternalUrl(url?: string) {
  if (!url) {
    return '';
  }

  const value = String(url).trim();
  if (!value) {
    return '';
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  if (value.startsWith('//')) {
    return `https:${value}`;
  }

  // Some APIs return bare domains without protocol, e.g. "www.example.com/path".
  if (/^(www\.)?[\w-]+(\.[\w-]+)+(\/|$)/i.test(value)) {
    return `https://${value.replace(/^\/+/, '')}`;
  }

  return '';
}

export function buildSixtyApiUrl(path: string, query?: Record<string, QueryValue>) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

export async function requestSixtyApi<T>(
  path: string,
  query?: Record<string, QueryValue>,
): Promise<T> {
  const response = await fetch(buildSixtyApiUrl(path, query));

  if (!response.ok) {
    throw new Error(`请求失败（HTTP ${response.status}）`);
  }

  const result = (await response.json()) as SixtyApiResponse<T>;

  if (result.code !== 200) {
    throw new Error(result.message || '接口返回异常');
  }

  return result.data;
}

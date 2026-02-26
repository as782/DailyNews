import { buildSixtyApiUrl, normalizeExternalUrl, requestSixtyApi } from './client';

interface TranslateResponse {
  source: {
    text: string;
    type: string;
    type_desc: string;
  };
  target: {
    text: string;
    type: string;
    type_desc: string;
  };
}

interface GoldPriceResponse {
  date: string;
  metals: Array<{
    name: string;
    sell_price: string;
    today_price: string;
    high_price: string;
    low_price: string;
    unit: string;
    updated: string;
  }>;
}

interface FuelPriceResponse {
  region: string;
  trend: unknown;
  items: Array<{
    name: string;
    price: number;
    price_desc: string;
  }>;
  link: string;
  updated: string;
}

interface LyricResponse {
  title: string;
  artists: string[];
  album: string;
  cover?: string;
  pic?: string;
  pic_url?: string;
  image?: string;
  lyrics: Array<{
    ms: number;
    time: string;
    lyric: string;
  }>;
  formatted: string;
}

interface BaikeResponse {
  title: string;
  description?: string;
  abstract?: string;
  cover?: string;
  has_other?: boolean;
  link?: string;
}

interface HealthResponse {
  basic_info?: Record<string, string | number>;
  bmi?: Record<string, string | number>;
  weight_assessment?: Record<string, string | number>;
  metabolism?: Record<string, string | number>;
  body_surface_area?: Record<string, string | number>;
  body_fat?: Record<string, string | number>;
  health_advice?: string[];
  ideal_measurements?: Record<string, string | number>;
  disclaimer?: string;
}

interface PasswordCheckResponse {
  password: string;
  length: number;
  score: number;
  strength: string;
  entropy: number;
  time_to_crack: string;
  character_analysis: Record<string, string | number | boolean>;
  recommendations: string[];
  security_tips: string[];
}

interface ColorRandomResponse {
  hex: string;
  name?: string;
  rgb?: { string?: string };
  hsl?: { string?: string };
  complementary?: string;
  analogous?: string[];
}

interface ColorPaletteResponse {
  input?: {
    hex?: string;
    name?: string;
  };
  palettes?: Array<{
    name?: string;
    description?: string;
    colors?: Array<{
      hex?: string;
      name?: string;
      role?: string;
    }>;
  }>;
}

export interface WhoisResponse {
  domain: string;
  registrar: string;
  nameservers: string[];
  created: string;
  updated: string;
  expires: string;
  status: string[];
}

export interface OgResponse {
  title: string;
  image: string;
  description: string;
}

export interface HashResponse {
  md5: string;
  sha: {
    sha1: string;
    sha256: string;
  };
}

export interface GoldPriceMetal {
  name: string;
  price: number;
  highPrice: number;
  lowPrice: number;
  unit: string;
  updated: string;
}

export interface GoldPriceData {
  date: string;
  metals: GoldPriceMetal[];
}

export interface FuelPriceItem {
  name: string;
  price: number;
  priceDesc: string;
}

export interface FuelPriceData {
  region: string;
  items: FuelPriceItem[];
  link: string;
  updated: string;
}

export interface LyricData {
  title: string;
  artists: string[];
  album: string;
  cover?: string;
  lyrics: Array<{
    time: string;
    lyric: string;
  }>;
  formatted: string;
}

export interface BaikeData {
  title: string;
  description: string;
  abstract: string;
  cover: string;
  link: string;
}

export interface HealthData {
  basicInfo: Record<string, string | number>;
  bmi: Record<string, string | number>;
  weightAssessment: Record<string, string | number>;
  metabolism: Record<string, string | number>;
  bodySurfaceArea: Record<string, string | number>;
  bodyFat: Record<string, string | number>;
  idealMeasurements: Record<string, string | number>;
  healthAdvice: string[];
  disclaimer: string;
}

export interface PasswordStrengthData {
  score: number;
  strength: string;
  entropy: number;
  timeToCrack: string;
  recommendations: string[];
  securityTips: string[];
}

export interface ColorRandomData {
  hex: string;
  name: string;
  rgb: string;
  hsl: string;
  complementary: string;
  analogous: string[];
}

export interface ColorPaletteScheme {
  name: string;
  description: string;
  colors: Array<{
    hex: string;
    name: string;
    role: string;
  }>;
}

export interface ColorPaletteData {
  inputHex: string;
  inputName: string;
  palettes: ColorPaletteScheme[];
}

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

interface PasswordResponse {
  password: string;
}

function toNumber(value: string) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function buildQrCodeImageUrl(text: string) {
  return buildSixtyApiUrl('/v2/qrcode', {
    text,
    t: Date.now(),
  });
}

export async function translateText(text: string, to = 'zh-CHS') {
  return requestSixtyApi<TranslateResponse>('/v2/fanyi', {
    text,
    to,
  });
}

export async function queryWhois(domain: string) {
  return requestSixtyApi<WhoisResponse>('/v2/whois', {
    domain,
  });
}

export async function queryOgInfo(url: string) {
  return requestSixtyApi<OgResponse>('/v2/og', {
    url,
  });
}

export async function queryIpInfo(query?: string) {
  return requestSixtyApi<Record<string, string>>('/v2/ip', {
    query,
  });
}

export async function calculateHash(content: string) {
  return requestSixtyApi<HashResponse>('/v2/hash', {
    content,
  });
}

export async function generatePassword(options: PasswordOptions) {
  const data = await requestSixtyApi<PasswordResponse>('/v2/password', {
    length: options.length,
    uppercase: options.uppercase,
    lowercase: options.lowercase,
    numbers: options.numbers,
    symbols: options.symbols,
  });

  return data.password;
}

export async function fetchGoldPriceData(): Promise<GoldPriceData> {
  const data = await requestSixtyApi<GoldPriceResponse>('/v2/gold-price');

  return {
    date: data.date,
    metals: (data.metals || []).map((metal) => ({
      name: metal.name,
      price: toNumber(metal.today_price || metal.sell_price),
      highPrice: toNumber(metal.high_price),
      lowPrice: toNumber(metal.low_price),
      unit: metal.unit,
      updated: metal.updated,
    })),
  };
}

export async function fetchFuelPriceData(region?: string): Promise<FuelPriceData> {
  const data = await requestSixtyApi<FuelPriceResponse>('/v2/fuel-price', {
    region,
  });

  return {
    region: data.region,
    link: normalizeExternalUrl(data.link),
    updated: data.updated,
    items: (data.items || []).map((item) => ({
      name: item.name,
      price: item.price,
      priceDesc: item.price_desc,
    })),
  };
}

export async function searchLyrics(query: string): Promise<LyricData> {
  const data = await requestSixtyApi<LyricResponse>('/v2/lyric', {
    query,
  });

  return {
    title: data.title,
    artists: data.artists || [],
    album: data.album,
    cover: data.cover || data.pic || data.pic_url || data.image || '',
    lyrics: (data.lyrics || []).map((line) => ({
      time: line.time,
      lyric: line.lyric,
    })),
    formatted: data.formatted,
  };
}

export async function queryBaike(word: string): Promise<BaikeData> {
  const data = await requestSixtyApi<BaikeResponse>('/v2/baike', { word });
  return {
    title: data.title || word,
    description: data.description || '',
    abstract: data.abstract || '',
    cover: data.cover || '',
    link: normalizeExternalUrl(data.link),
  };
}

export interface HealthInput {
  height: number;
  weight: number;
  age: number;
  gender: 'male' | 'female';
}

export async function analyzeHealth(input: HealthInput): Promise<HealthData> {
  const data = await requestSixtyApi<HealthResponse>('/v2/health', {
    height: input.height,
    weight: input.weight,
    age: input.age,
    gender: input.gender,
  });

  return {
    basicInfo: data.basic_info || {},
    bmi: data.bmi || {},
    weightAssessment: data.weight_assessment || {},
    metabolism: data.metabolism || {},
    bodySurfaceArea: data.body_surface_area || {},
    bodyFat: data.body_fat || {},
    idealMeasurements: data.ideal_measurements || {},
    healthAdvice: data.health_advice || [],
    disclaimer: data.disclaimer || '',
  };
}

export async function checkPasswordStrength(password: string): Promise<PasswordStrengthData> {
  const data = await requestSixtyApi<PasswordCheckResponse>('/v2/password/check', { password });

  return {
    score: Number(data.score || 0),
    strength: data.strength || '',
    entropy: Number(data.entropy || 0),
    timeToCrack: data.time_to_crack || '',
    recommendations: data.recommendations || [],
    securityTips: data.security_tips || [],
  };
}

export async function fetchRandomColor(): Promise<ColorRandomData> {
  const data = await requestSixtyApi<ColorRandomResponse>('/v2/color/random');
  return {
    hex: data.hex || '#000000',
    name: data.name || '',
    rgb: data.rgb?.string || '',
    hsl: data.hsl?.string || '',
    complementary: data.complementary || '',
    analogous: data.analogous || [],
  };
}

export async function generateColorPalette(color: string): Promise<ColorPaletteData> {
  const data = await requestSixtyApi<ColorPaletteResponse>('/v2/color/palette', { color });

  return {
    inputHex: data.input?.hex || color,
    inputName: data.input?.name || '',
    palettes: (data.palettes || []).map((palette) => ({
      name: palette.name || '',
      description: palette.description || '',
      colors: (palette.colors || []).map((item) => ({
        hex: item.hex || '',
        name: item.name || '',
        role: item.role || '',
      })),
    })),
  };
}

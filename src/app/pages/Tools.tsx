import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Progress } from '../components/ui/progress';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '../components/ui/chart';
import {
  Activity,
  BookOpen,
  Coins,
  Copy,
  Droplets,
  ExternalLink,
  Globe,
  Hash,
  Image as ImageIcon,
  Key,
  Languages,
  Loader2,
  MapPin,
  Music,
  Palette,
  QrCode,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import {
  analyzeHealth,
  buildQrCodeImageUrl,
  calculateHash,
  checkPasswordStrength,
  fetchFuelPriceData,
  fetchGoldPriceData,
  fetchRandomColor,
  generateColorPalette,
  generatePassword,
  queryBaike,
  queryIpInfo,
  queryOgInfo,
  queryWhois,
  searchLyrics,
  translateText,
  type BaikeData,
  type ColorPaletteData,
  type ColorRandomData,
  type FuelPriceData,
  type GoldPriceData,
  type HashResponse,
  type HealthData,
  type LyricData,
  type OgResponse,
  type PasswordStrengthData,
  type WhoisResponse,
} from '../services/sixty-api/tools';

const MAX_TREND_POINTS = 30;
const AUTO_REFRESH_MS = 30 * 1000;
const MIN_SNAPSHOT_GAP_MS = 5 * 1000;
const INITIAL_CURVE_SPAN_MS = 5 * 60 * 1000;
const GOLD_TREND_STORAGE_KEY = 'tools_gold_trend_v1';
const FUEL_TREND_STORAGE_PREFIX = 'tools_fuel_trend_v1_';
const DEFAULT_REGION = '北京';

type TrendValues = Record<string, number>;

interface TrendSnapshot {
  timestamp: number;
  label: string;
  values: TrendValues;
}

function formatTrendTime(timestamp: number) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function normalizeTrendValues(values: TrendValues): TrendValues {
  const result: TrendValues = {};
  Object.entries(values).forEach(([key, value]) => {
    if (Number.isFinite(value)) {
      result[key] = value;
    }
  });
  return result;
}

function readTrendSnapshots(storageKey: string): TrendSnapshot[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as TrendSnapshot[];
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item) =>
        item &&
        typeof item.timestamp === 'number' &&
        typeof item.label === 'string' &&
        item.values &&
        typeof item.values === 'object',
    );
  } catch (error) {
    console.error('Read trend snapshots failed:', error);
    return [];
  }
}

function writeTrendSnapshots(storageKey: string, snapshots: TrendSnapshot[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(snapshots));
  } catch (error) {
    console.error('Write trend snapshots failed:', error);
  }
}

function appendTrendSnapshot(current: TrendSnapshot[], next: TrendSnapshot) {
  const values = normalizeTrendValues(next.values);
  if (Object.keys(values).length === 0) {
    return current;
  }
  const candidate: TrendSnapshot = { ...next, values };
  if (current.length === 0) {
    return [candidate];
  }
  const updated = [...current];
  const lastIndex = updated.length - 1;
  const last = updated[lastIndex];
  if (candidate.timestamp - last.timestamp < MIN_SNAPSHOT_GAP_MS) {
    updated[lastIndex] = candidate;
    return updated;
  }
  updated.push(candidate);
  return updated.slice(-MAX_TREND_POINTS);
}

function getFuelTrendStorageKey(region: string) {
  const normalizedRegion = region.trim().toLowerCase() || 'default';
  return `${FUEL_TREND_STORAGE_PREFIX}${normalizedRegion}`;
}

function buildTrendChartData(trend: TrendSnapshot[], key: string) {
  const points = trend
    .map((item) => ({
      timestamp: item.timestamp,
      price: item.values[key],
    }))
    .filter((item) => typeof item.price === 'number')
    .sort((a, b) => a.timestamp - b.timestamp);

  if (points.length === 0) {
    return [];
  }

  if (points.length === 1) {
    const only = points[0];
    return [
      {
        time: formatTrendTime(only.timestamp - INITIAL_CURVE_SPAN_MS),
        price: only.price,
      },
      {
        time: formatTrendTime(only.timestamp),
        price: only.price,
      },
    ];
  }

  return points.map((item) => ({
    time: formatTrendTime(item.timestamp),
    price: item.price,
  }));
}

export function Tools() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">工具箱</h1>
        <p className="mt-1 text-gray-600 dark:text-gray-400">常用在线工具与数据服务</p>
      </div>

      <Tabs defaultValue="qrcode" className="w-full">
        <TabsList className="flex h-auto w-full items-center justify-start gap-1 overflow-x-auto p-1 sm:grid sm:auto-rows-fr sm:grid-cols-6 sm:overflow-visible lg:grid-cols-9 [&>[data-slot=tabs-trigger]]:h-9 [&>[data-slot=tabs-trigger]]:min-w-[84px] [&>[data-slot=tabs-trigger]]:flex-none [&>[data-slot=tabs-trigger]]:px-3 sm:[&>[data-slot=tabs-trigger]]:min-w-0 sm:[&>[data-slot=tabs-trigger]]:flex-1">
          <TabsTrigger value="qrcode">二维码</TabsTrigger>
          <TabsTrigger value="translate">翻译</TabsTrigger>
          <TabsTrigger value="whois">Whois</TabsTrigger>
          <TabsTrigger value="og">OG 信息</TabsTrigger>
          <TabsTrigger value="ip">IP 查询</TabsTrigger>
          <TabsTrigger value="hash">哈希</TabsTrigger>
          <TabsTrigger value="password">密码</TabsTrigger>
          <TabsTrigger value="gold">黄金</TabsTrigger>
          <TabsTrigger value="fuel">汽油</TabsTrigger>
          <TabsTrigger value="lyric">歌词</TabsTrigger>
          <TabsTrigger value="baike">百科</TabsTrigger>
          <TabsTrigger value="health">健康</TabsTrigger>
          <TabsTrigger value="pwcheck">强度</TabsTrigger>
          <TabsTrigger value="color">配色</TabsTrigger>
        </TabsList>

        <TabsContent value="qrcode"><QRCodeTool /></TabsContent>
        <TabsContent value="translate"><TranslateTool /></TabsContent>
        <TabsContent value="whois"><WhoisTool /></TabsContent>
        <TabsContent value="og"><OGTool /></TabsContent>
        <TabsContent value="ip"><IPTool /></TabsContent>
        <TabsContent value="hash"><HashTool /></TabsContent>
        <TabsContent value="password"><PasswordTool /></TabsContent>
        <TabsContent value="gold"><GoldPriceTool /></TabsContent>
        <TabsContent value="fuel"><FuelPriceTool /></TabsContent>
        <TabsContent value="lyric"><LyricSearchTool /></TabsContent>
        <TabsContent value="baike"><BaikeTool /></TabsContent>
        <TabsContent value="health"><HealthTool /></TabsContent>
        <TabsContent value="pwcheck"><PasswordStrengthTool /></TabsContent>
        <TabsContent value="color"><ColorTool /></TabsContent>
      </Tabs>
    </div>
  );
}

function QRCodeTool() {
  const [text, setText] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');

  const generate = () => {
    if (!text.trim()) {
      toast.error('请输入要生成二维码的内容');
      return;
    }
    setQrCodeUrl(buildQrCodeImageUrl(text));
    toast.success('二维码已生成');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <QrCode className="h-5 w-5" />
          二维码生成
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="qr-text">输入文本或链接</Label>
          <Textarea
            id="qr-text"
            placeholder="输入要生成二维码的文本或 URL"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
          />
        </div>
        <Button onClick={generate} className="w-full">生成二维码</Button>
        {qrCodeUrl ? (
          <div className="flex justify-center rounded-lg bg-gray-50 p-4 sm:p-8 dark:bg-gray-800">
            <img src={qrCodeUrl} alt="二维码" className="h-52 w-52 rounded bg-white p-2 sm:h-64 sm:w-64" />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function TranslateTool() {
  const [source, setSource] = useState('');
  const [target, setTarget] = useState('');
  const [loading, setLoading] = useState(false);

  const translate = async () => {
    if (!source.trim()) {
      toast.error('请输入要翻译的内容');
      return;
    }
    setLoading(true);
    try {
      const result = await translateText(source, 'zh-CHS');
      setTarget(result.target.text);
      toast.success('翻译完成');
    } catch (error) {
      console.error(error);
      toast.error('翻译失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Languages className="h-5 w-5" />
          在线翻译
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="source-text">原文</Label>
          <Textarea
            id="source-text"
            placeholder="输入文本"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            rows={6}
          />
        </div>
        <Button onClick={translate} className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '翻译'}
        </Button>
        {target ? (
          <div className="space-y-2">
            <Label>译文</Label>
            <div className="min-h-[120px] rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
              <p className="whitespace-pre-wrap">{target}</p>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function WhoisTool() {
  const [domain, setDomain] = useState('');
  const [result, setResult] = useState<WhoisResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const query = async () => {
    if (!domain.trim()) {
      toast.error('请输入域名');
      return;
    }
    setLoading(true);
    try {
      const data = await queryWhois(domain.trim());
      setResult(data);
      toast.success('查询完成');
    } catch (error) {
      console.error(error);
      toast.error('查询失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5" />
          Whois 查询
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="domain">域名</Label>
          <Input
            id="domain"
            placeholder="example.com"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
          />
        </div>
        <Button onClick={query} className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '查询'}
        </Button>
        {result ? (
          <pre className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-sm dark:bg-gray-800">{`域名: ${
            result.domain
          }
注册商: ${result.registrar}
创建时间: ${result.created}
更新时间: ${result.updated}
到期时间: ${result.expires}
DNS: ${(result.nameservers || []).join(', ') || '-'}
状态: ${(result.status || []).join(', ') || '-'}`}</pre>
        ) : null}
      </CardContent>
    </Card>
  );
}

function OGTool() {
  const [url, setUrl] = useState('');
  const [result, setResult] = useState<OgResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const query = async () => {
    if (!url.trim()) {
      toast.error('请输入 URL');
      return;
    }
    setLoading(true);
    try {
      const data = await queryOgInfo(url.trim());
      setResult(data);
      toast.success('查询完成');
    } catch (error) {
      console.error(error);
      toast.error('查询失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ImageIcon className="h-5 w-5" />
          OG 信息查询
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="og-url">URL</Label>
          <Input
            id="og-url"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>
        <Button onClick={query} className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '查询'}
        </Button>
        {result ? (
          <div className="space-y-4 rounded-lg bg-gray-50 p-4 text-sm dark:bg-gray-800">
            {result.image ? (
              <img src={result.image} alt={result.title || 'OG image'} className="h-40 w-full rounded-md object-cover" />
            ) : null}
            <div><strong>标题:</strong> {result.title || '-'}</div>
            <div><strong>描述:</strong> {result.description || '-'}</div>
            <div className="break-all"><strong>图片:</strong> {result.image || '-'}</div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function IPTool() {
  const [ip, setIp] = useState('');
  const [result, setResult] = useState<Record<string, string> | null>(null);
  const [loading, setLoading] = useState(false);

  const query = async () => {
    setLoading(true);
    try {
      const data = await queryIpInfo(ip.trim() || undefined);
      setResult(data);
      toast.success('查询完成');
    } catch (error) {
      console.error(error);
      toast.error('查询失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          IP 查询
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="ip">IP 地址（留空查询当前公网）</Label>
          <Input id="ip" placeholder="8.8.8.8" value={ip} onChange={(e) => setIp(e.target.value)} />
        </div>
        <Button onClick={query} className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '查询'}
        </Button>
        {result ? (
          <div className="space-y-2 rounded-lg bg-gray-50 p-4 text-sm dark:bg-gray-800">
            {Object.entries(result).map(([key, value]) => (
              <div key={key}><strong>{key}:</strong> {value}</div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function HashTool() {
  const [text, setText] = useState('');
  const [hashes, setHashes] = useState<HashResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const calculate = async () => {
    if (!text.trim()) {
      toast.error('请输入文本');
      return;
    }
    setLoading(true);
    try {
      const data = await calculateHash(text);
      setHashes(data);
      toast.success('计算完成');
    } catch (error) {
      console.error(error);
      toast.error('计算失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    toast.success('已复制到剪贴板');
  };

  const simpleHashes = hashes
    ? { md5: hashes.md5, sha1: hashes.sha.sha1, sha256: hashes.sha.sha256 }
    : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Hash className="h-5 w-5" />
          哈希计算
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="hash-text">输入文本</Label>
          <Textarea
            id="hash-text"
            placeholder="输入要计算哈希的文本"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
          />
        </div>
        <Button onClick={calculate} className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '计算'}
        </Button>
        {simpleHashes ? (
          <div className="space-y-3">
            {Object.entries(simpleHashes).map(([algo, value]) => (
              <div key={algo} className="space-y-1">
                <Label>{algo.toUpperCase()}</Label>
                <div className="flex gap-2">
                  <Input value={value} readOnly className="font-mono text-sm" />
                  <Button variant="outline" size="icon" onClick={() => void copy(value)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function PasswordTool() {
  const [length, setLength] = useState(16);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState({
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
  });

  const generate = async () => {
    if (!options.uppercase && !options.lowercase && !options.numbers && !options.symbols) {
      toast.error('请至少开启一种字符类型');
      return;
    }
    setLoading(true);
    try {
      const value = await generatePassword({ length, ...options });
      setPassword(value);
      toast.success('密码已生成');
    } catch (error) {
      console.error(error);
      toast.error('生成失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(password);
    toast.success('已复制到剪贴板');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          密码生成器
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="length">长度: {length}</Label>
          <Input
            id="length"
            type="range"
            min="8"
            max="32"
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={options.uppercase} onChange={(e) => setOptions((prev) => ({ ...prev, uppercase: e.target.checked }))} />大写字母</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={options.lowercase} onChange={(e) => setOptions((prev) => ({ ...prev, lowercase: e.target.checked }))} />小写字母</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={options.numbers} onChange={(e) => setOptions((prev) => ({ ...prev, numbers: e.target.checked }))} />数字</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={options.symbols} onChange={(e) => setOptions((prev) => ({ ...prev, symbols: e.target.checked }))} />符号</label>
        </div>

        <Button onClick={generate} className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '生成密码'}
        </Button>
        {password ? (
          <div className="space-y-2">
            <Label>结果</Label>
            <div className="flex gap-2">
              <Input value={password} readOnly className="font-mono" />
              <Button variant="outline" size="icon" onClick={() => void copy()}><Copy className="h-4 w-4" /></Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function GoldPriceTool() {
  const [data, setData] = useState<GoldPriceData | null>(null);
  const [selectedMetal, setSelectedMetal] = useState('');
  const [trend, setTrend] = useState<TrendSnapshot[]>(() => readTrendSnapshots(GOLD_TREND_STORAGE_KEY));
  const [loading, setLoading] = useState(false);

  const fetchData = async (silent = false) => {
    if (silent && loading) {
      return;
    }
    if (!silent) {
      setLoading(true);
    }
    try {
      const result = await fetchGoldPriceData();
      setData(result);

      const values = Object.fromEntries(result.metals.map((metal) => [metal.name, metal.price])) as TrendValues;
      const nextPoint: TrendSnapshot = {
        timestamp: Date.now(),
        label: String(Date.now()),
        values,
      };

      setTrend((prev) => {
        const next = appendTrendSnapshot(prev, nextPoint);
        writeTrendSnapshots(GOLD_TREND_STORAGE_KEY, next);
        return next;
      });

      if (!silent) {
        toast.success('黄金价格已更新');
      }
    } catch (error) {
      console.error(error);
      if (!silent) {
        toast.error('获取黄金价格失败');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    void fetchData(true);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void fetchData(true);
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!data?.metals.length) {
      return;
    }
    if (!selectedMetal || !data.metals.some((metal) => metal.name === selectedMetal)) {
      setSelectedMetal(data.metals[0].name);
    }
  }, [data, selectedMetal]);

  const selectedMetalData = useMemo(() => {
    if (!data?.metals.length) {
      return null;
    }
    return data.metals.find((metal) => metal.name === selectedMetal) || data.metals[0];
  }, [data, selectedMetal]);

  const chartData = useMemo(() => {
    if (!selectedMetal) {
      return [];
    }
    return buildTrendChartData(trend, selectedMetal);
  }, [selectedMetal, trend]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Coins className="h-5 w-5" />
          黄金价格趋势
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Select value={selectedMetal} onValueChange={setSelectedMetal} disabled={!data?.metals.length}>
            <SelectTrigger className="sm:w-64"><SelectValue placeholder="选择金属品类" /></SelectTrigger>
            <SelectContent>
              {(data?.metals || []).map((metal) => (
                <SelectItem key={metal.name} value={metal.name}>{metal.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => void fetchData()} variant="outline" disabled={loading} className="sm:ml-auto">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '刷新'}
          </Button>
        </div>

        {selectedMetalData ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border p-3">
              <div className="text-xs text-gray-500">最新价格</div>
              <div className="mt-1 font-mono text-xl tabular-nums">
                {selectedMetalData.price.toFixed(2)}
                <span className="ml-1 text-sm font-normal text-gray-500">{selectedMetalData.unit}</span>
              </div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-gray-500">今日最高</div>
              <div className="mt-1 font-mono text-xl tabular-nums">{selectedMetalData.highPrice.toFixed(2)}</div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-gray-500">今日最低</div>
              <div className="mt-1 font-mono text-xl tabular-nums">{selectedMetalData.lowPrice.toFixed(2)}</div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-4 text-sm text-gray-500">暂无黄金数据</div>
        )}

        {chartData.length > 0 ? (
          <ChartContainer config={{ price: { label: '价格', color: 'var(--chart-1)' } }} className="h-56 w-full sm:h-64">
            <LineChart data={chartData} margin={{ left: 12, right: 12, top: 8, bottom: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="time" minTickGap={24} />
              <YAxis
                width={48}
                type="number"
                domain={['dataMin', 'dataMax']}
                tickCount={8}
                allowDecimals
                tickFormatter={(value) => Number(value).toFixed(2)}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                type="monotone"
                dataKey="price"
                stroke="var(--color-price)"
                strokeWidth={2}
                dot={chartData.length <= 2}
                isAnimationActive={false}
              />
            </LineChart>
          </ChartContainer>
        ) : (
          <div className="rounded-lg border border-dashed p-4 text-sm text-gray-500">
            正在获取趋势数据...
          </div>
        )}

        <div className="rounded-lg border p-3">
          <div className="mb-2 text-sm font-medium">全部金属价格</div>
          <div className="space-y-2">
            {(data?.metals || []).map((metal) => (
              <button
                type="button"
                key={metal.name}
                onClick={() => setSelectedMetal(metal.name)}
                className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-sm transition-colors ${
                  metal.name === selectedMetal
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <span>{metal.name}</span>
                <span className="font-mono tabular-nums">{metal.price.toFixed(2)}</span>
              </button>
            ))}
          </div>
          {selectedMetalData ? (
            <div className="mt-3 text-xs text-gray-500">更新时间: {selectedMetalData.updated || data?.date}</div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function FuelPriceTool() {
  const [regionInput, setRegionInput] = useState(DEFAULT_REGION);
  const [data, setData] = useState<FuelPriceData | null>(null);
  const [selectedFuel, setSelectedFuel] = useState('');
  const [trend, setTrend] = useState<TrendSnapshot[]>(() => readTrendSnapshots(getFuelTrendStorageKey(DEFAULT_REGION)));
  const [loading, setLoading] = useState(false);

  const fetchData = async (silent = false, inputRegion?: string) => {
    const targetRegion = (inputRegion || data?.region || regionInput).trim() || DEFAULT_REGION;
    if (silent && loading) {
      return;
    }
    if (!silent) {
      setLoading(true);
    }
    try {
      const result = await fetchFuelPriceData(targetRegion);
      setData(result);
      setRegionInput(result.region || targetRegion);

      const currentTrendKey = getFuelTrendStorageKey(result.region || targetRegion);

      const storedTrend = readTrendSnapshots(currentTrendKey);
      const values = Object.fromEntries(result.items.map((item) => [item.name, item.price])) as TrendValues;
      const nextPoint: TrendSnapshot = {
        timestamp: Date.now(),
        label: String(Date.now()),
        values,
      };

      const merged = appendTrendSnapshot(storedTrend, nextPoint);
      writeTrendSnapshots(currentTrendKey, merged);
      setTrend(merged);

      if (!silent) {
        toast.success(`${result.region} 油价已更新`);
      }
    } catch (error) {
      console.error(error);
      if (!silent) {
        toast.error('获取汽油价格失败，请确认城市或地区名称');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const pollingRegion = (data?.region || regionInput).trim() || DEFAULT_REGION;

  useEffect(() => {
    void fetchData(true);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void fetchData(true, pollingRegion);
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [pollingRegion]);

  useEffect(() => {
    if (!data?.items.length) {
      return;
    }
    if (!selectedFuel || !data.items.some((item) => item.name === selectedFuel)) {
      setSelectedFuel(data.items[0].name);
    }
  }, [data, selectedFuel]);

  const selectedFuelData = useMemo(() => {
    if (!data?.items.length) {
      return null;
    }
    return data.items.find((item) => item.name === selectedFuel) || data.items[0];
  }, [data, selectedFuel]);

  const chartData = useMemo(() => {
    if (!selectedFuel) {
      return [];
    }
    return buildTrendChartData(trend, selectedFuel);
  }, [selectedFuel, trend]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Droplets className="h-5 w-5" />
          汽油价格趋势
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            value={regionInput}
            onChange={(e) => setRegionInput(e.target.value)}
            placeholder="输入城市或地区，例如 杭州 / 广东 / 深圳"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void fetchData(false, regionInput);
              }
            }}
          />
          <Button onClick={() => void fetchData(false, regionInput)} variant="outline" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '查询'}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
          <span>当前区域: {data?.region || '-'}</span>
          <span>快照数: {trend.length}</span>
          {data?.link ? (
            <a href={data.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400">
              数据来源
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </div>

        {data?.items.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.items.map((item) => (
              <button
                type="button"
                key={item.name}
                onClick={() => setSelectedFuel(item.name)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  selectedFuel === item.name ? 'bg-emerald-50 dark:bg-emerald-950/30' : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <div className="text-sm text-gray-500">{item.name}</div>
                <div className="mt-1 font-mono text-xl tabular-nums">{item.price.toFixed(2)}</div>
                <div className="mt-1 text-xs text-gray-500">{item.priceDesc}</div>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-4 text-sm text-gray-500">暂无汽油数据</div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select value={selectedFuel} onValueChange={setSelectedFuel} disabled={!data?.items.length}>
            <SelectTrigger className="sm:w-56"><SelectValue placeholder="选择油品" /></SelectTrigger>
            <SelectContent>
              {(data?.items || []).map((item) => (
                <SelectItem key={item.name} value={item.name}>{item.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedFuelData ? (
            <div className="text-sm text-gray-600 dark:text-gray-300">
              当前价格: <span className="font-mono tabular-nums">{selectedFuelData.price.toFixed(2)} 元/升</span>
            </div>
          ) : null}
        </div>

        {chartData.length > 0 ? (
          <ChartContainer config={{ price: { label: '油价', color: 'var(--chart-2)' } }} className="h-56 w-full sm:h-64">
            <LineChart data={chartData} margin={{ left: 12, right: 12, top: 8, bottom: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="time" minTickGap={24} />
              <YAxis
                width={48}
                type="number"
                domain={['dataMin', 'dataMax']}
                tickCount={8}
                allowDecimals
                tickFormatter={(value) => Number(value).toFixed(2)}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                type="monotone"
                dataKey="price"
                stroke="var(--color-price)"
                strokeWidth={2}
                dot={chartData.length <= 2}
                isAnimationActive={false}
              />
            </LineChart>
          </ChartContainer>
        ) : (
          <div className="rounded-lg border border-dashed p-4 text-sm text-gray-500">正在获取趋势数据...</div>
        )}

        <div className="text-xs text-gray-500">最近接口更新时间: {data?.updated || '-'}</div>
      </CardContent>
    </Card>
  );
}

function LyricSearchTool() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<LyricData | null>(null);
  const [loading, setLoading] = useState(false);

  const search = async () => {
    if (!query.trim()) {
      toast.error('请输入歌曲名或歌词关键词');
      return;
    }
    setLoading(true);
    try {
      const data = await searchLyrics(query.trim());
      setResult(data);
      toast.success('歌词获取成功');
    } catch (error) {
      console.error(error);
      toast.error('歌词搜索失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const lyricLines = useMemo(
    () => (result?.lyrics || []).filter((line) => line.lyric && line.lyric.trim()),
    [result],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Music className="h-5 w-5" />
          歌词搜索
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="输入歌曲名，例如 富士山下"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void search();
              }
            }}
          />
          <Button onClick={() => void search()} disabled={loading} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            搜索
          </Button>
        </div>

        {result ? (
          <div className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row">
              {result.cover ? (
                <img src={result.cover} alt={result.title} className="h-36 w-full rounded-md object-cover sm:h-32 sm:w-32" />
              ) : null}
              <div className="space-y-1">
                <div className="text-lg font-semibold">{result.title}</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">歌手: {(result.artists || []).join(' / ') || '-'}</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">专辑: {result.album || '-'}</div>
              </div>
            </div>

            <div className="max-h-96 space-y-1 overflow-y-auto rounded-lg border bg-gray-50 p-4 text-sm dark:bg-gray-900/40">
              {lyricLines.length > 0 ? (
                lyricLines.map((line, index) => (
                  <div key={`${line.time}-${index}`} className="flex items-start gap-3">
                    <span className="w-12 flex-shrink-0 font-mono text-xs text-gray-500">{line.time}</span>
                    <span className="whitespace-pre-wrap">{line.lyric}</span>
                  </div>
                ))
              ) : (
                <div className="text-gray-500">未获取到分行歌词</div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-4 text-sm text-gray-500">输入关键词后点击搜索</div>
        )}
      </CardContent>
    </Card>
  );
}

function BaikeTool() {
  const [word, setWord] = useState('');
  const [result, setResult] = useState<BaikeData | null>(null);
  const [loading, setLoading] = useState(false);

  const query = async () => {
    if (!word.trim()) {
      toast.error('请输入词条关键词');
      return;
    }

    setLoading(true);
    try {
      const data = await queryBaike(word.trim());
      setResult(data);
      toast.success('词条获取成功');
    } catch (error) {
      console.error(error);
      toast.error('百科查询失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="h-5 w-5" />
          百度百科词条
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="输入词条，如 人工智能"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void query();
              }
            }}
          />
          <Button onClick={() => void query()} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '查询'}
          </Button>
        </div>

        {result ? (
          <div className="space-y-3">
            {result.cover ? (
              <img src={result.cover} alt={result.title} className="h-48 w-full rounded-md object-cover" />
            ) : null}
            <div className="text-xl font-semibold">{result.title}</div>
            {result.description ? <div className="text-sm text-gray-500">{result.description}</div> : null}
            {result.abstract ? (
              <p className="rounded-lg bg-gray-50 p-4 text-sm leading-7 dark:bg-gray-800/60">{result.abstract}</p>
            ) : null}
            {result.link ? (
              <a
                href={result.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline dark:text-blue-400"
              >
                查看原文
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-4 text-sm text-gray-500">输入关键词后查询词条</div>
        )}
      </CardContent>
    </Card>
  );
}

function HealthTool() {
  const [form, setForm] = useState({
    height: 175,
    weight: 70,
    age: 30,
    gender: 'male' as 'male' | 'female',
  });
  const [result, setResult] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(false);

  const analyze = async () => {
    setLoading(true);
    try {
      const data = await analyzeHealth(form);
      setResult(data);
      toast.success('健康分析完成');
    } catch (error) {
      console.error(error);
      toast.error('健康分析失败，请检查输入参数');
    } finally {
      setLoading(false);
    }
  };

  const formatFieldLabel = (key: string) =>
    key
      .replace(/_desc$/i, '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());

  const renderRecordSection = (
    title: string,
    data: Record<string, string | number> | undefined,
  ) => {
    const source = data || {};
    const entries = Object.entries(source);
    if (entries.length === 0) {
      return null;
    }

    return (
      <div className="rounded-lg border p-4">
        <div className="mb-3 text-sm font-semibold">{title}</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {entries.map(([key, value]) => (
            <div key={`${title}-${key}`} className="rounded bg-gray-50 p-2 text-sm dark:bg-gray-800/60">
              <div className="text-xs text-gray-500">{formatFieldLabel(key)}</div>
              <div className="mt-0.5 break-all font-medium">{String(value)}</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          身体健康分析
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label>身高(cm)</Label>
            <Input
              type="number"
              value={form.height}
              onChange={(e) => setForm((prev) => ({ ...prev, height: Number(e.target.value) || 0 }))}
            />
          </div>
          <div className="space-y-1">
            <Label>体重(kg)</Label>
            <Input
              type="number"
              value={form.weight}
              onChange={(e) => setForm((prev) => ({ ...prev, weight: Number(e.target.value) || 0 }))}
            />
          </div>
          <div className="space-y-1">
            <Label>年龄</Label>
            <Input
              type="number"
              value={form.age}
              onChange={(e) => setForm((prev) => ({ ...prev, age: Number(e.target.value) || 0 }))}
            />
          </div>
          <div className="space-y-1">
            <Label>性别</Label>
            <Select value={form.gender} onValueChange={(value) => setForm((prev) => ({ ...prev, gender: value as 'male' | 'female' }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">男性</SelectItem>
                <SelectItem value="female">女性</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button onClick={() => void analyze()} className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '开始分析'}
        </Button>

        {result ? (
          <div className="space-y-3">
            {renderRecordSection('基础信息', result.basicInfo)}
            {renderRecordSection('BMI', result.bmi)}
            {renderRecordSection('体重评估', result.weightAssessment)}
            {renderRecordSection('代谢数据', result.metabolism)}
            {renderRecordSection('体表面积', result.bodySurfaceArea)}
            {renderRecordSection('体脂评估', result.bodyFat)}
            {renderRecordSection('理想围度', result.idealMeasurements)}

            {result.healthAdvice.length > 0 ? (
              <div className="rounded-lg border p-4">
                <div className="mb-2 text-sm font-semibold">健康建议</div>
                <div className="space-y-1 text-sm">
                  {result.healthAdvice.map((item, index) => (
                    <div key={`${item}-${index}`}>{index + 1}. {item}</div>
                  ))}
                </div>
              </div>
            ) : null}

            {result.disclaimer ? <p className="text-xs text-gray-500">{result.disclaimer}</p> : null}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-4 text-sm text-gray-500">填写参数后进行分析</div>
        )}
      </CardContent>
    </Card>
  );
}

function PasswordStrengthTool() {
  const [password, setPassword] = useState('');
  const [result, setResult] = useState<PasswordStrengthData | null>(null);
  const [loading, setLoading] = useState(false);

  const check = async () => {
    if (!password) {
      toast.error('请输入要检测的密码');
      return;
    }

    setLoading(true);
    try {
      const data = await checkPasswordStrength(password);
      setResult(data);
      toast.success('密码强度检测完成');
    } catch (error) {
      console.error(error);
      toast.error('密码强度检测失败');
    } finally {
      setLoading(false);
    }
  };

  const score = Math.max(0, Math.min(result?.score || 0, 100));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5" />
          密码强度检测
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="输入要检测的密码"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void check();
              }
            }}
          />
          <Button onClick={() => void check()} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '检测'}
          </Button>
        </div>

        {result ? (
          <div className="space-y-4">
            <div className="rounded-lg border p-4">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span>强度: {result.strength}</span>
                <span>{score}/100</span>
              </div>
              <Progress value={score} />
              <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-gray-500 sm:grid-cols-2">
                <span>熵值: {result.entropy}</span>
                <span>破解时间: {result.timeToCrack || '-'}</span>
              </div>
            </div>

            {result.recommendations.length > 0 ? (
              <div className="rounded-lg bg-gray-50 p-4 text-sm dark:bg-gray-800/60">
                <div className="mb-2 font-medium">优化建议</div>
                <div className="space-y-1">
                  {result.recommendations.slice(0, 4).map((item, index) => (
                    <div key={`${item}-${index}`}>{index + 1}. {item}</div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-4 text-sm text-gray-500">输入密码后开始检测</div>
        )}
      </CardContent>
    </Card>
  );
}

function ColorTool() {
  const [inputColor, setInputColor] = useState('#ff6600');
  const [randomColor, setRandomColor] = useState<ColorRandomData | null>(null);
  const [palette, setPalette] = useState<ColorPaletteData | null>(null);
  const [loading, setLoading] = useState(false);

  const loadRandom = async () => {
    setLoading(true);
    try {
      const color = await fetchRandomColor();
      setRandomColor(color);
      setInputColor(color.hex || '#ff6600');
      const paletteData = await generateColorPalette(color.hex || '#ff6600');
      setPalette(paletteData);
    } catch (error) {
      console.error(error);
      toast.error('随机颜色获取失败');
    } finally {
      setLoading(false);
    }
  };

  const buildPalette = async () => {
    if (!inputColor.trim()) {
      toast.error('请输入颜色值');
      return;
    }
    setLoading(true);
    try {
      const paletteData = await generateColorPalette(inputColor.trim());
      setPalette(paletteData);
      toast.success('配色方案生成成功');
    } catch (error) {
      console.error(error);
      toast.error('生成配色失败，请检查颜色值');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRandom();
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="h-5 w-5" />
          随机颜色与配色方案
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input value={inputColor} onChange={(e) => setInputColor(e.target.value)} placeholder="#ff6600" />
          <Button variant="outline" onClick={() => void loadRandom()} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '随机'}
          </Button>
          <Button onClick={() => void buildPalette()} disabled={loading}>生成配色</Button>
        </div>

        {randomColor ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border p-3">
              <div className="mb-2 h-16 rounded-md border" style={{ backgroundColor: randomColor.hex }} />
              <div className="text-sm font-medium">{randomColor.hex}</div>
              <div className="text-xs text-gray-500">{randomColor.name}</div>
              <div className="mt-2 text-xs text-gray-500">{randomColor.rgb}</div>
              <div className="text-xs text-gray-500">{randomColor.hsl}</div>
            </div>
            <div className="rounded-lg border p-3 space-y-2">
              <div className="text-sm font-medium">推荐颜色</div>
              <div className="flex items-center gap-2 text-xs">
                <span className="w-16 text-gray-500">互补色</span>
                <div className="h-5 w-10 rounded border" style={{ backgroundColor: randomColor.complementary }} />
                <span>{randomColor.complementary || '-'}</span>
              </div>
              <div className="space-y-1">
                {(randomColor.analogous || []).slice(0, 3).map((hex) => (
                  <div key={hex} className="flex items-center gap-2 text-xs">
                    <span className="w-16 text-gray-500">邻近色</span>
                    <div className="h-5 w-10 rounded border" style={{ backgroundColor: hex }} />
                    <span>{hex}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {palette?.palettes?.length ? (
          <div className="space-y-3">
            {palette.palettes.slice(0, 3).map((scheme) => (
              <div key={scheme.name} className="rounded-lg border p-3">
                <div className="text-sm font-medium">{scheme.name || '配色方案'}</div>
                {scheme.description ? <div className="mt-1 text-xs text-gray-500">{scheme.description}</div> : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  {(scheme.colors || []).slice(0, 6).map((item) => (
                    <div key={`${scheme.name}-${item.hex}-${item.role}`} className="w-24">
                      <div className="h-8 rounded border" style={{ backgroundColor: item.hex }} />
                      <div className="mt-1 truncate text-[11px]">{item.hex}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed p-4 text-sm text-gray-500">正在生成配色数据...</div>
        )}
      </CardContent>
    </Card>
  );
}

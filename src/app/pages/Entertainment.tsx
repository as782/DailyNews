import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchAnswerBook,
  fetchDadJoke,
  fetchDuanzi,
  fetchHitokoto,
  fetchKfcCopy,
  fetchLuck,
  type AnswerData,
  type EntertainmentText,
  type LuckData,
} from '../services/sixty-api/entertainment';

type TextFetcher = () => Promise<EntertainmentText>;

interface FunTextCardProps {
  title: string;
  description: string;
  fetcher: TextFetcher;
}

function FunTextCard({ title, description, fetcher }: FunTextCardProps) {
  const [data, setData] = useState<EntertainmentText | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const result = await fetcher();
      setData(result);
    } catch (error) {
      console.error(error);
      toast.error(`${title} 获取失败`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="text-lg">{title}</CardTitle>
          <p className="mt-1 text-sm text-gray-500">{description}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={() => void load()} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg bg-gray-50 p-4 text-sm leading-7 dark:bg-gray-800/60">
          {data?.content || '暂无内容'}
        </div>
        {data ? <p className="mt-3 text-xs text-gray-500">序号: {data.index}</p> : null}
      </CardContent>
    </Card>
  );
}

function AnswerCard() {
  const [data, setData] = useState<AnswerData | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const result = await fetchAnswerBook();
      setData(result);
    } catch (error) {
      console.error(error);
      toast.error('答案之书获取失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="text-lg">答案之书</CardTitle>
          <p className="mt-1 text-sm text-gray-500">随机给你一个回答</p>
        </div>
        <Button variant="ghost" size="icon" onClick={() => void load()} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-lg bg-gray-50 p-4 text-xl font-semibold dark:bg-gray-800/60">
          {data?.answer || '...'}
        </div>
        {data?.answerEn ? <div className="text-sm text-gray-500">{data.answerEn}</div> : null}
        {data ? <p className="text-xs text-gray-500">ID: {data.id}</p> : null}
      </CardContent>
    </Card>
  );
}

function LuckCard() {
  const [data, setData] = useState<LuckData | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const result = await fetchLuck();
      setData(result);
    } catch (error) {
      console.error(error);
      toast.error('运势获取失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="text-lg">今日运势</CardTitle>
          <p className="mt-1 text-sm text-gray-500">随机运势建议</p>
        </div>
        <Button variant="ghost" size="icon" onClick={() => void load()} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge variant="outline">{data?.description || '-'}</Badge>
          <Badge>{data ? `分数 ${data.rank}` : '-'}</Badge>
        </div>
        <div className="rounded-lg bg-gray-50 p-4 text-sm leading-7 dark:bg-gray-800/60">
          {data?.tip || '暂无建议'}
        </div>
      </CardContent>
    </Card>
  );
}

export function Entertainment() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Sparkles className="h-6 w-6 text-pink-500" />
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">消遣娱乐</h1>
          <p className="mt-1 text-gray-600 dark:text-gray-400">随机内容放松一下</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <FunTextCard title="随机一言" description="短句摘录" fetcher={fetchHitokoto} />
        <FunTextCard title="随机段子" description="轻松一下" fetcher={fetchDuanzi} />
        <FunTextCard title="KFC 文案" description="疯狂星期四文学" fetcher={fetchKfcCopy} />
        <FunTextCard title="冷笑话" description="老爸笑话风格" fetcher={fetchDadJoke} />
        <AnswerCard />
        <LuckCard />
      </div>
    </div>
  );
}

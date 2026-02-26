import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Switch } from '../components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { getSettings, saveSettings, DEFAULT_SETTINGS } from '../utils/storage';
import { toast } from 'sonner';
import { Settings as SettingsIcon, Save, RotateCcw } from 'lucide-react';

export function Settings() {
  const [settings, setSettings] = useState(() => getSettings());

  const handleSave = () => {
    saveSettings(settings);
    toast.success('设置已保存');
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    saveSettings(DEFAULT_SETTINGS);
    toast.success('设置已重置');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">设置</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          自定义您的仪表盘体验
        </p>
      </div>

      {/* General Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SettingsIcon className="h-5 w-5" />
            常规设置
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="city">默认城市</Label>
            <Input
              id="city"
              value={settings.city}
              onChange={(e) => setSettings({ ...settings, city: e.target.value })}
              placeholder="北京"
            />
            <p className="text-sm text-gray-500">用于天气预报显示</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="language">语言</Label>
            <Select
              value={settings.language}
              onValueChange={(value) => setSettings({ ...settings, language: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="zh">简体中文</SelectItem>
                <SelectItem value="en">English</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency">默认货币</Label>
            <Select
              value={settings.currency}
              onValueChange={(value) => setSettings({ ...settings, currency: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">美元 (USD)</SelectItem>
                <SelectItem value="CNY">人民币 (CNY)</SelectItem>
                <SelectItem value="EUR">欧元 (EUR)</SelectItem>
                <SelectItem value="GBP">英镑 (GBP)</SelectItem>
                <SelectItem value="JPY">日元 (JPY)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="refresh">自动刷新间隔（分钟）</Label>
            <Input
              id="refresh"
              type="number"
              min="5"
              max="120"
              value={settings.refreshInterval}
              onChange={(e) =>
                setSettings({ ...settings, refreshInterval: Number(e.target.value) })
              }
            />
            <p className="text-sm text-gray-500">设置为0表示不自动刷新</p>
          </div>
        </CardContent>
      </Card>

      {/* Card Visibility Settings */}
      <Card>
        <CardHeader>
          <CardTitle>卡片显示设置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {settings.cards.map((card) => (
            <div key={card.id} className="flex items-center justify-between">
              <div>
                <Label htmlFor={card.id} className="font-medium">
                  {card.title}
                </Label>
                <p className="text-sm text-gray-500">
                  {card.visible ? '显示' : '隐藏'}
                </p>
              </div>
              <Switch
                id={card.id}
                checked={card.visible}
                onCheckedChange={(checked) => {
                  const newCards = settings.cards.map((c) =>
                    c.id === card.id ? { ...c, visible: checked } : c
                  );
                  setSettings({ ...settings, cards: newCards });
                }}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Data Management */}
      <Card>
        <CardHeader>
          <CardTitle>数据管理</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>本地缓存</Label>
            <p className="text-sm text-gray-500 mb-2">
              清除本地缓存数据，下次访问时将重新加载所有内容
            </p>
            <Button
              variant="outline"
              onClick={() => {
                localStorage.clear();
                toast.success('缓存已清除');
                window.location.reload();
              }}
            >
              清除缓存
            </Button>
          </div>

          <div className="space-y-2">
            <Label>导出设置</Label>
            <p className="text-sm text-gray-500 mb-2">
              导出当前设置为JSON文件
            </p>
            <Button
              variant="outline"
              onClick={() => {
                const data = JSON.stringify(settings, null, 2);
                const blob = new Blob([data], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = 'dashboard-settings.json';
                link.click();
                toast.success('设置已导出');
              }}
            >
              导出设置
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Button onClick={handleSave} className="gap-2">
          <Save className="h-4 w-4" />
          保存设置
        </Button>
        <Button onClick={handleReset} variant="outline" className="gap-2">
          <RotateCcw className="h-4 w-4" />
          重置为默认
        </Button>
      </div>
    </div>
  );
}

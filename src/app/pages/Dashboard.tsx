import { useEffect, useState } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { RefreshCw, GripVertical, Eye, EyeOff } from 'lucide-react';
import { getSettings, saveSettings, type CardConfig } from '../utils/storage';
import { toast } from 'sonner';

import { SixtySecondsCard } from '../components/cards/SixtySecondsCard';
import { WeatherCard } from '../components/cards/WeatherCard';
import { AINewsCard } from '../components/cards/AINewsCard';
import { BingWallpaperCard } from '../components/cards/BingWallpaperCard';
import { HistoryCard } from '../components/cards/HistoryCard';
import { MoyuCard } from '../components/cards/MoyuCard';
import { ExchangeCard } from '../components/cards/ExchangeCard';
import { HotListPreviewCard } from '../components/cards/HotListPreviewCard';
import { EpicGamesCard } from '../components/cards/EpicGamesCard';

interface DraggableCardProps {
  card: CardConfig;
  index: number;
  isEditMode: boolean;
  moveCard: (dragIndex: number, hoverIndex: number) => void;
  onToggleVisibility: (id: string) => void;
}

function DraggableCard({ card, index, isEditMode, moveCard, onToggleVisibility }: DraggableCardProps) {
  const [{ isDragging }, drag] = useDrag({
    type: 'CARD',
    item: { index },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const [, drop] = useDrop({
    accept: 'CARD',
    hover: (item: { index: number }) => {
      if (item.index !== index) {
        moveCard(item.index, index);
        item.index = index;
      }
    },
  });

  const renderCardContent = () => {
    switch (card.type) {
      case '60s':
        return <SixtySecondsCard />;
      case 'weather':
        return <WeatherCard />;
      case 'ai-news':
        return <AINewsCard />;
      case 'bing-wallpaper':
        return <BingWallpaperCard />;
      case 'history':
        return <HistoryCard />;
      case 'moyu':
        return <MoyuCard />;
      case 'exchange':
        return <ExchangeCard />;
      case 'hotlist-preview':
        return <HotListPreviewCard />;
      case 'epic-games':
        return <EpicGamesCard />;
      default:
        return <div>未知卡片类型</div>;
    }
  };

  const sizeColumns = {
    small: 1,
    medium: 2,
    large: 3,
  } as const;

  const colSpan = sizeColumns[card.size || 'medium'];
  const showControls = isEditMode;

  return (
    <div ref={(node) => drag(drop(node))} className={`md:col-span-${colSpan} ${isDragging ? 'opacity-50' : ''}`}>
      <Card className="group relative h-full transition-shadow hover:shadow-lg">
        <div
          className={`absolute left-2 top-2 cursor-move transition-opacity ${
            showControls ? 'opacity-100' : 'hidden md:block md:opacity-0 md:group-hover:opacity-100'
          }`}
        >
          <GripVertical className="h-5 w-5 text-gray-400" />
        </div>
        <div
          className={`absolute right-2 top-2 flex gap-1 transition-opacity ${
            showControls ? 'opacity-100' : 'hidden md:flex md:opacity-0 md:group-hover:opacity-100'
          }`}
        >
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onToggleVisibility(card.id)}>
            {card.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </Button>
        </div>
        <CardHeader className={showControls ? 'pt-10' : 'pt-6 sm:pt-8'}>
          <CardTitle className="text-lg">{card.title}</CardTitle>
        </CardHeader>
        <CardContent>{renderCardContent()}</CardContent>
      </Card>
    </div>
  );
}

export function Dashboard() {
  const [settings, setSettings] = useState(() => getSettings());
  const [isEditMode, setIsEditMode] = useState(false);

  useEffect(() => {
    const hasVisited = localStorage.getItem('has_visited');
    if (!hasVisited) {
      window.setTimeout(() => {
        toast.success('欢迎使用日常仪表盘', {
          description: '点击“编辑”可以调整卡片显隐和顺序',
          duration: 6000,
        });
      }, 500);
      localStorage.setItem('has_visited', 'true');
    }
  }, []);

  const visibleCards = settings.cards.filter((card) => card.visible).sort((a, b) => a.order - b.order);

  const moveCard = (dragIndex: number, hoverIndex: number) => {
    const newCards = [...visibleCards];
    const [removed] = newCards.splice(dragIndex, 1);
    newCards.splice(hoverIndex, 0, removed);

    const updatedCards = newCards.map((card, idx) => ({
      ...card,
      order: idx,
    }));

    const hiddenCards = settings.cards.filter((card) => !card.visible);
    const allCards = [...updatedCards, ...hiddenCards];

    const newSettings = { ...settings, cards: allCards };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const toggleVisibility = (id: string) => {
    const updatedCards = settings.cards.map((card) =>
      card.id === id ? { ...card, visible: !card.visible } : card,
    );
    const newSettings = { ...settings, cards: updatedCards };
    setSettings(newSettings);
    saveSettings(newSettings);

    const current = updatedCards.find((item) => item.id === id);
    toast.success(current?.visible ? '卡片已显示' : '卡片已隐藏');
  };

  const refreshAll = () => {
    toast.success('正在刷新所有卡片...');
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">仪表盘</h1>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
            {new Date().toLocaleDateString('zh-CN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              weekday: 'long',
            })}
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button
            variant={isEditMode ? 'default' : 'outline'}
            onClick={() => setIsEditMode((prev) => !prev)}
            size="sm"
            className="flex-1 sm:flex-none md:text-base"
          >
            {isEditMode ? '完成' : '编辑'}
          </Button>
          <Button variant="outline" size="icon" onClick={refreshAll}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {visibleCards.map((card, index) => (
          <DraggableCard
            key={card.id}
            card={card}
            index={index}
            isEditMode={isEditMode}
            moveCard={moveCard}
            onToggleVisibility={toggleVisibility}
          />
        ))}
      </div>

      {isEditMode && settings.cards.filter((card) => !card.visible).length > 0 ? (
        <div className="border-t pt-6">
          <h2 className="mb-4 text-xl font-bold text-gray-900 dark:text-white">隐藏的卡片</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {settings.cards
              .filter((card) => !card.visible)
              .map((card) => (
                <Card key={card.id} className="opacity-70">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between text-lg">
                      {card.title}
                      <Button variant="ghost" size="icon" onClick={() => toggleVisibility(card.id)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </CardTitle>
                  </CardHeader>
                </Card>
              ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

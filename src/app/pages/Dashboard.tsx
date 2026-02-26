import { useState, useEffect } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { 
  RefreshCw, 
  GripVertical, 
  Eye, 
  EyeOff, 
  Maximize2,
  Copy,
  Download,
  ExternalLink,
} from 'lucide-react';
import { getSettings, saveSettings, getCachedData, setCachedData, CardConfig } from '../utils/storage';
import { toast } from 'sonner';
import { Skeleton } from '../components/ui/skeleton';
import { Badge } from '../components/ui/badge';

// Card components for different types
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
  moveCard: (dragIndex: number, hoverIndex: number) => void;
  onToggleVisibility: (id: string) => void;
}

function DraggableCard({ card, index, moveCard, onToggleVisibility }: DraggableCardProps) {
  const [{ isDragging }, drag, preview] = useDrag({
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

  return (
    <div
      ref={(node) => drag(drop(node))}
      className={`md:col-span-${colSpan} ${
        isDragging ? 'opacity-50' : ''
      }`}
    >
      <Card className="h-full relative group hover:shadow-lg transition-shadow">
        <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity cursor-move">
          <GripVertical className="h-5 w-5 text-gray-400" />
        </div>
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onToggleVisibility(card.id)}
          >
            {card.visible ? (
              <Eye className="h-4 w-4" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </Button>
        </div>
        <CardHeader className="pt-8">
          <CardTitle className="text-lg">{card.title}</CardTitle>
        </CardHeader>
        <CardContent>
          {renderCardContent()}
        </CardContent>
      </Card>
    </div>
  );
}

export function Dashboard() {
  const [settings, setSettings] = useState(() => getSettings());
  const [isEditMode, setIsEditMode] = useState(false);

  useEffect(() => {
    // Show welcome message on first visit
    const hasVisited = localStorage.getItem('has_visited');
    if (!hasVisited) {
      setTimeout(() => {
        toast.success('欢迎使用日常仪表盘！', {
          description: '点击"编辑"按钮可以自定义卡片显示和顺序，拖拽卡片可以调整布局',
          duration: 6000,
        });
      }, 500);
      localStorage.setItem('has_visited', 'true');
    }
  }, []);

  const visibleCards = settings.cards
    .filter(card => card.visible)
    .sort((a, b) => a.order - b.order);

  const moveCard = (dragIndex: number, hoverIndex: number) => {
    const newCards = [...visibleCards];
    const [removed] = newCards.splice(dragIndex, 1);
    newCards.splice(hoverIndex, 0, removed);
    
    // Update order
    const updatedCards = newCards.map((card, index) => ({
      ...card,
      order: index,
    }));

    // Merge with hidden cards
    const hiddenCards = settings.cards.filter(card => !card.visible);
    const allCards = [...updatedCards, ...hiddenCards];

    const newSettings = { ...settings, cards: allCards };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const toggleVisibility = (id: string) => {
    const updatedCards = settings.cards.map(card =>
      card.id === id ? { ...card, visible: !card.visible } : card
    );
    const newSettings = { ...settings, cards: updatedCards };
    setSettings(newSettings);
    saveSettings(newSettings);
    toast.success(updatedCards.find(c => c.id === id)?.visible ? '卡片已显示' : '卡片已隐藏');
  };

  const refreshAll = () => {
    toast.success('正在刷新所有卡片...');
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">仪表盘</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {new Date().toLocaleDateString('zh-CN', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              weekday: 'long' 
            })}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={isEditMode ? "default" : "outline"}
            onClick={() => setIsEditMode(!isEditMode)}
            size="sm"
            className="md:text-base"
          >
            {isEditMode ? '完成' : '编辑'}
          </Button>
          <Button variant="outline" size="icon" onClick={refreshAll}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {visibleCards.map((card, index) => (
          <DraggableCard
            key={card.id}
            card={card}
            index={index}
            moveCard={moveCard}
            onToggleVisibility={toggleVisibility}
          />
        ))}
      </div>

      {/* Hidden Cards */}
      {isEditMode && settings.cards.filter(c => !c.visible).length > 0 && (
        <div className="border-t pt-6">
          <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">隐藏的卡片</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {settings.cards
              .filter(c => !c.visible)
              .map(card => (
                <Card key={card.id} className="opacity-60">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center justify-between">
                      {card.title}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleVisibility(card.id)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </CardTitle>
                  </CardHeader>
                </Card>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

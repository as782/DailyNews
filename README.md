# DailyNews

可定制的资讯聚合与工具箱应用，基于 React + Vite + Tailwind CSS。

## 功能概览

- 仪表盘：可拖拽排序、显示/隐藏卡片
- 周期资讯：60s 世界、AI 快报、必应壁纸、历史上的今天、摸鱼日报、汇率、Epic 免费游戏
- 热榜聚合：微博、知乎、B 站、抖音、百度、头条
- 工具箱：二维码、翻译、Whois、OG 信息、IP 查询、哈希、密码、黄金/油价趋势、歌词搜索、百科、健康分析、配色等
- 消遣娱乐：一言、段子、冷笑话、答案之书、运势等

## 技术栈

- React 18
- React Router 7
- Vite 6
- Tailwind CSS 4
- Radix UI
- Recharts

## 本地开发

```bash
npm install
npm run dev
```

## 生产构建

```bash
npm run build
```

## 环境变量

可选配置：

- `VITE_60S_API_BASE_URL`：60s API 基础地址  
  默认值：`https://60s.viki.moe`

## 部署到 GitHub Pages

项目已内置 GitHub Actions 工作流：`.github/workflows/deploy-pages.yml`。

### 1. 推送到 `main`

每次推送 `main` 分支会自动触发 Pages 构建与部署。

### 2. 仓库 Pages 设置

进入 `Settings -> Pages`，将 Source 设为 `GitHub Actions`。

### 3. 访问地址

仓库 `https://github.com/as782/DailyNews` 对应页面地址通常为：

- `https://as782.github.io/DailyNews/`

## 路由与子路径说明

- Vite 在 GitHub Actions 中会自动根据仓库名生成 `base`（如 `/DailyNews/`）
- React Router 使用 `basename: import.meta.env.BASE_URL`
- 构建时会生成 `404.html` 作为 SPA 回退，避免刷新子路由时报 404

## 目录结构

```text
src/
  app/
    components/
    pages/
    services/sixty-api/
    utils/
```

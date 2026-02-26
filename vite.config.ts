import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

function getGitHubPagesBase() {
  const isGitHubActions = process.env.GITHUB_ACTIONS === 'true'
  if (!isGitHubActions) {
    return '/'
  }

  const repo = process.env.GITHUB_REPOSITORY?.split('/')[1]
  if (!repo) {
    return '/'
  }

  return `/${repo}/`
}

export default defineConfig({
  base: getGitHubPagesBase(),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  assetsInclude: ['**/*.svg', '**/*.csv'],
})

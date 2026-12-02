import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { EVENT_TITLE } from './src/constants/appInfo.js'

// Replaces %EVENT_TITLE% in index.html with the title from src/constants/appInfo.js
const eventTitle = () => ({
  name: 'event-title',
  transformIndexHtml: (html) => html.replaceAll('%EVENT_TITLE%', EVENT_TITLE),
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), eventTitle()],
})

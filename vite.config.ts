import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const token = env.VITE_REPLICATE_API_TOKEN ?? ''

  return {
    plugins: [react()],
    server: {
      proxy: token
        ? {
            '/api/replicate': {
              target: 'https://api.replicate.com',
              changeOrigin: true,
              rewrite: (path) => path.replace(/^\/api\/replicate/, '/v1'),
              configure: (proxy) => {
                proxy.on('proxyReq', (proxyReq) => {
                  proxyReq.setHeader('Authorization', `Token ${token}`)
                })
              },
            },
          }
        : undefined,
    },
  }
})

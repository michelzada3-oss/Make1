import path from 'path';
import { defineConfig, loadEnv, createLogger } from 'vite';
import react from '@vitejs/plugin-react';

// Cria um logger personalizado para filtrar avisos irrelevantes
const logger = createLogger();
const originalWarning = logger.warn;

logger.warn = (msg, options) => {
  // Ignora avisos de source map quebrados do MediaPipe/Node Modules
  if (msg.includes('Failed to load source map') && msg.includes('node_modules')) return;
  originalWarning(msg, options);
};

export default defineConfig(({ mode }) => {
  // Carrega as variáveis de ambiente do arquivo .env para process.env
  const env = loadEnv(mode, (process as any).cwd(), '');

  return {
    plugins: [react()],
    customLogger: logger, // Aplica o filtro de logs
    
    // 1. Configuração de Servidor (Porta 3000 padrão)
    server: {
      port: 3000,
      host: '0.0.0.0',
      fs: {
        strict: false,
      },
    },

    // 2. Injeção de Variáveis de Ambiente
    define: {
      // Fallbacks com as chaves fornecidas para garantir funcionamento imediato
      'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY || 'AIzaSyDyiw7froIptU4WLJWgsJdpU3ETbIcBk-Q'),
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || 'AIzaSyDyiw7froIptU4WLJWgsJdpU3ETbIcBk-Q'),
      
      // Chaves Específicas
      'process.env.GEMINI_GENERATE_KEY': JSON.stringify(env.GEMINI_GENERATE_KEY || 'AIzaSyCao8lFK3JHsor1YKIgGYdSn_doJWExD8I'),
      'process.env.GEMINI_FORENSIC_KEY': JSON.stringify(env.GEMINI_FORENSIC_KEY || 'AIzaSyDvRm-C9rTGn1TltivAZSZ1l3r6Xia4eMw'),

      // Chaves Supabase
      'process.env.SUPABASE_URL': JSON.stringify(env.SUPABASE_URL || 'https://obqtvczrommnclysunel.supabase.co'),
      'process.env.SUPABASE_ANON_KEY': JSON.stringify(env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9icXR2Y3pyb21tbmNseXN1bmVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3MTk1ODcsImV4cCI6MjA4MTI5NTU4N30.yYyA0VY7sgH5r3TAzHaK3b4djNnD_2bTWxcOcIWTAj8')
    },

    // 3. Aliases de Importação (@/)
    resolve: {
      alias: {
        '@': path.resolve((process as any).cwd(), '.'),
      },
    },

    // 4. Otimização de Dependências (CRÍTICO para o MediaPipe funcionar)
    optimizeDeps: {
      // Exclui o MediaPipe da pré-otimização do Vite porque ele é carregado via CDN (importmap)
      exclude: ['@mediapipe/tasks-vision'],
    },

    // 5. Configurações de Build
    build: {
      sourcemap: false, // Evita avisos de source map em produção
      rollupOptions: {
        // Diz ao Rollup para não tentar empacotar o MediaPipe, pois ele é externo
        external: ['@mediapipe/tasks-vision'],
      },
    },

    // 6. Configurações de CSS
    css: {
      devSourcemap: false,
    },
  };
});
import { defineConfig, loadEnv } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { deepReviewPlugin } from './server/deep-review-api.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'DASHSCOPE_');
  return {
    plugins: [
      deepReviewPlugin({
        apiKey: env.DASHSCOPE_API_KEY?.trim(),
        model: env.DASHSCOPE_MODEL?.trim() || 'qwen-plus',
      }),
      viteStaticCopy({
        targets: [
          { src: 'node_modules/pdfjs-dist/cmaps/*', dest: 'pdf/cmaps', rename: { stripBase: true } },
          { src: 'node_modules/pdfjs-dist/standard_fonts/*', dest: 'pdf/standard_fonts', rename: { stripBase: true } },
        ],
      }),
    ],
  };
});

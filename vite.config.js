import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { realpathSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// 패키지가 전역 폴더에 링크되어 있어도 개발 서버가 그 파일을 읽을 수 있게 허용
const depsRoot = dirname(realpathSync(fileURLToPath(new URL('./node_modules/react', import.meta.url))));

// MBC 스트림 주소 API와 KBS 월드라디오 플레이어 조각은 브라우저 직접 호출(CORS)을 막아서,
// 브라우저에서 볼 때만 이 프록시를 거친다.
// 데스크톱 앱(Tauri)에서는 HTTP 플러그인으로 직접 부른다.
const proxy = {
  '/proxy/mbc': {
    target: 'https://sminiplay.imbc.com',
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/proxy\/mbc/, ''),
  },
  '/proxy/kbsworld': {
    target: 'https://world.kbs.co.kr',
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/proxy\/kbsworld/, ''),
  },
};

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: { port: 1420, strictPort: true, proxy, fs: { allow: ['.', depsRoot] } },
  preview: { port: 1421, proxy },
});

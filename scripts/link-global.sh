#!/bin/sh
# 전역(npm i -g)에 설치된 패키지를 이 프로젝트의 node_modules에 링크로 연결합니다.
# 전역 설치 없이 쓰려면 이 스크립트 대신 `npm install`을 실행하면 됩니다.
set -e
G="$(npm root -g)"
cd "$(dirname "$0")/.."
mkdir -p node_modules/@tauri-apps node_modules/@vitejs
for p in react react-dom hls.js vite @vitejs/plugin-react @tauri-apps/api @tauri-apps/plugin-http @tauri-apps/cli; do
  if [ ! -d "$G/$p" ]; then
    echo "전역에 없음: $p  →  npm i -g $p"
    exit 1
  fi
  ln -sfn "$G/$p" "node_modules/$p"
done
echo "링크 완료 ($G)"

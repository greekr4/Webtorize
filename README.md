# FlowPilot

비개발자를 위한 브라우저 자동화 데스크톱 앱.
Playwright 기반으로 브라우저 동작을 녹화하고 재생합니다.

## 아키텍처

```
┌─────────────────────────────────────────────────────┐
│                    Electron Shell                    │
│                                                     │
│  ┌──────────────────┐    ┌───────────────────────┐  │
│  │   Main Process   │    │   Renderer Process    │  │
│  │   (Node.js)      │◄──►│   (Chromium 브라우저)  │  │
│  │                  │IPC │                       │  │
│  │  ● Playwright    │    │  ● React 19 (UI)     │  │
│  │    (자동화 엔진)  │    │  ● Tailwind CSS v4   │  │
│  │  ● Script Store  │    │  ● Zustand (상태)     │  │
│  │    (JSON 저장)   │    │  ● Lucide (아이콘)    │  │
│  └──────────────────┘    └───────────────────────┘  │
│           │                        ▲                │
│           │ preload.ts             │                │
│           └── contextBridge ───────┘                │
│               (API 노출)                            │
└─────────────────────────────────────────────────────┘
```

### 프로세스 간 통신 (IPC)

Electron은 **Main Process**와 **Renderer Process**가 분리되어 있습니다.

| 프로세스 | 역할 | 접근 가능 |
|---------|------|----------|
| **Main** (Node.js) | Playwright 실행, 파일 I/O, OS 기능 | Node.js API, 파일시스템 |
| **Renderer** (Chromium) | React UI 렌더링, 사용자 입력 처리 | DOM, Web API만 |
| **Preload** (브릿지) | Main↔Renderer API 연결 | 양쪽 다 제한적 접근 |

```
Renderer (React UI)
    │
    │  window.flowpilot.startRecording(url)
    ▼
Preload (contextBridge)
    │
    │  ipcRenderer.invoke('recorder:start', url)
    ▼
Main Process
    │
    │  PlaywrightEngine.startRecording(url)
    ▼
Playwright Chromium (외부 브라우저 실행)
```

## 디렉토리 구조

```
FlowPilot/
├── package.json              # 프로젝트 설정, 의존성
├── forge.config.ts           # Electron Forge 빌드/패키징 설정
├── vite.main.config.ts       # Main process Vite 빌드 설정
├── vite.renderer.config.ts   # Renderer Vite 개발서버 + 빌드 설정
├── vite.preload.config.ts    # Preload Vite 빌드 설정
├── postcss.config.js         # Tailwind CSS PostCSS 설정
├── tsconfig.json             # TypeScript 설정
├── index.html                # Renderer HTML 엔트리 (Vite가 처리)
│
├── src/
│   ├── main/                 # ── Main Process (Node.js) ──
│   │   ├── index.ts          # Electron 앱 엔트리, 윈도우 생성, IPC 등록
│   │   ├── playwright-engine.ts  # Playwright 녹화/재생 엔진
│   │   └── script-store.ts   # 스크립트 JSON 파일 저장/로드
│   │
│   ├── preload.ts            # ── Preload Script ──
│   │                         # contextBridge로 Main↔Renderer API 노출
│   │
│   └── renderer/             # ── Renderer Process (React) ──
│       ├── index.tsx          # React 엔트리 (createRoot)
│       ├── index.css          # Tailwind CSS 엔트리
│       ├── App.tsx            # 메인 레이아웃, IPC 이벤트 리스너
│       ├── global.d.ts        # window.flowpilot 타입 선언
│       │
│       ├── components/
│       │   ├── Titlebar.tsx   # macOS 스타일 타이틀바
│       │   ├── Toolbar.tsx    # 녹화/재생/저장 버튼 + URL 입력
│       │   ├── StepList.tsx   # 녹화된 스텝 목록
│       │   ├── StepItem.tsx   # 개별 스텝 (아이콘, 설명, 셀렉터)
│       │   ├── ScriptPanel.tsx # 저장된 스크립트 사이드패널
│       │   └── StatusBar.tsx  # 하단 상태바
│       │
│       ├── stores/
│       │   └── useFlowStore.ts # Zustand 상태 관리 (스텝, 스크립트, 상태)
│       │
│       ├── types/
│       │   └── index.ts       # FlowStep, FlowScript 등 타입 정의
│       │
│       └── lib/
│           └── utils.ts       # cn() 유틸리티 (clsx + tailwind-merge)
│
└── .vite/                    # Vite 빌드 출력 (자동 생성)
    └── build/
        ├── index.js           # 빌드된 Main process
        └── preload.js         # 빌드된 Preload script
```

## 기술 스택

| 기술 | 용도 | 선택 이유 |
|------|------|----------|
| Electron | 데스크톱 앱 프레임워크 | Playwright(Node.js)와 네이티브 통합 |
| Electron Forge | 빌드/패키징 도구 | Electron 공식 도구, Vite 템플릿 지원 |
| Vite | 번들러/개발서버 | Renderer용 빠른 HMR 개발서버 |
| React 19 | UI 라이브러리 | 컴포넌트 생태계 |
| TypeScript | 타입 시스템 | 안전한 IPC 통신 |
| Tailwind CSS v4 | 스타일링 | PostCSS 방식 (Forge CJS 호환) |
| Zustand | 상태 관리 | 가벼움, React 외부에서도 사용 가능 |
| Playwright-chromium | 브라우저 자동화 | 안정적인 Chromium 자동화 |
| Lucide React | 아이콘 | 경량 SVG 아이콘 |

## 실행

```bash
cd /Users/tk/Desktop/FlowPilot
npm start
```

## 핵심 동작 흐름

### 녹화
1. 사용자가 URL 입력 → "녹화 시작" 클릭
2. Main process에서 Playwright로 Chromium 브라우저 실행
3. 브라우저에 이벤트 리스너 주입 (클릭, 입력, 키보드 등)
4. 사용자 동작 → IPC로 Renderer에 전달 → StepList에 추가

### 재생
1. 저장된 스텝 목록으로 "재생" 클릭
2. Main process에서 새 Chromium 실행
3. 스텝을 순서대로 Playwright API로 실행
4. 진행 상황을 IPC로 Renderer에 전달

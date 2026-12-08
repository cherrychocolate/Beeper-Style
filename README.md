# Beeper Style · Smart Glasses Spatial UI Lab & Lego OS Style 01 System

> **在线体验（GitHub Pages）**：https://cherrychocolate.github.io/Beeper-Style/  
> 面向光学智能眼镜（光波导 / Birdbath）的 **7 套空间视觉风格实验室** 与 **Lego OS Style 01（天幕轨迹）实机系统规范**。  
> 基于 **React 19 + Vite 6 + Framer Motion (`motion/react`) + Tailwind CSS v4 + Lucide + 60fps HTML5 Canvas** 构建。

---

## 核心光学设计原则

1. **眼镜视口内零纯黑底色（Zero Opaque Black `#000`）**：在加色光学波导成像中纯黑等于不发光透明，实心黑块或暗藏青底板会带来廉价车机 / MP4 观感。全系 7 套风格与 Lego OS 实机均采用**语义发光天幕**或**高透中性 / 陶瓷 / 虹彩 / 纸感磨砂玻璃**叠加真实环境光学背景。
2. **严格同心圆角几何（Strict Concentric Radii）**：所有嵌套容器遵循 $R_{\text{inner}} = \max(12\text{px},\; R_{\text{outer}} - \text{padding})$，彻底杜绝圆角卡内混排生硬直角块。
3. **1:1 Dribbble 原作还原 + 真实多服务验证**：不靠空泛概念图，用真实天气、多源实时新闻、视频与日程 / 番茄 / 预算 5 类核心界面同时验收每套风格的可读性与信息密度。

---

## 仓库包含内容

```text
Beeper-Style/
├── index.html                        # Style Lab 入口（Google Fonts: Inter / Plus Jakarta Sans / JetBrains Mono / Instrument Serif）
├── package.json                      # React 19 + Vite 6 + motion + lucide-react + tailwindcss v4
├── vite.config.js                    # 独立可构建 / 本地开发配置
├── src/
│   ├── App.jsx                       # 三视图工作台（1:1 原作还原 / 单机眼镜测试 / 七风格同屏对比）+ 提示词规则复制面板
│   ├── index.css                     # 零黑底三大光学环境（暮光 / 晴日 / 室内暖光）与微颗粒玻璃质感
│   ├── components/
│   │   ├── CanvasEffects.jsx         # 60fps 体积云闪电 / 流体焦散光球 / 天体轨道弧 Canvas 着色器
│   │   ├── DribbbleReplicas.jsx      # 4 个 Dribbble 原作 1:1 可交互还原组件
│   │   └── GlassesSurfaces.jsx       # 全 7 套风格的智能眼镜 Widget 看板 + 4 类 App 窗口渲染器
│   └── data/
│       ├── styleSpecs.js             # 全部 7 套风格的完整结构化参数与可复制 Prompt 提示词规则
│       └── liveData.js               # 实时 API 注入（自动兼容独立离线静态演示数据）
├── lego-os-style-01/                 # Lego OS 实机 Style 01 空间与系统改造全量源码
│   ├── os-style-01.css               # 全局光学令牌（非实景纯黑波导画布 + 发光磨砂卡）、控制中心/弹窗/XR 应用列表样式
│   ├── os-app-launcher.js            # Google Android XR (Glimmer) 风格应用列表（800×600 两行 / 600×800 三列）
│   ├── os-widget-board.css           # Style 01 看板样式（Diana 天幕 + Algirdas 白框日轨 + Missing U 媒体卡）
│   ├── os-weather.css                # Style 01 天气独立窗口样式
│   ├── os-weather.js                 # Style 01 天气独立窗口（默认直达城市主视图）
│   ├── service-surfaces.js           # Style 01 全看板服务组件渲染器
│   ├── graphics.js                   # 1.5px 线性光学图标、天体轨道 SVG 与音频波形生成器
│   ├── lego-home.js                  # Home 屏 Style 01 天幕迷你天气胶囊
│   ├── os-device.js                  # 焦点导航与天气城市焦点复位
│   ├── os-interaction-v2.js          # 空间交互与天气默认城市路由保障
│   └── os-display-modes.js           # 黑色波导 / 实拍三维街景 / 实时摄像头环境切换
└── docs/
    ├── LEGO_OS_STYLE_01_SYSTEM_SPEC.md   # Lego OS Style 01 完整空间与系统规范文档
    ├── DESIGN_PROMPT_RULES.md            # 全部 7 套风格的可复制 AI / UI 设计提示词规则与圆角矩阵
    └── DRIBBBLE_REFERENCE_AUDIT.md       # 4 个 Dribbble 原作 1:1 拆解审计与技术选型说明
```

---

## 七套空间视觉风格一览

| 编号 | 风格名 | 核心参考与定位 | 同心圆角体系 |
|---|---|---|---|
| **01** | **天幕轨迹** (`atmosphere`) | Diana Larussa (`27774887` + Missing U) × Algirdas (`25236836`)；**已落地 Lego OS 实机** | `34px` / 天体框 `7px→27px` / `18px` |
| **02** | **半雾折射** (`horizon`) | Gabriel Seica (`27654242`) 60fps 流体光球 + 50% 水平高磨砂折射切面 | `34px` / 滑槽 `14px→11px` |
| **03** | **虹彩空间** (`iridescent`) | Levi Wilson for QClay (`24480872`) 虹彩亚克力玻璃 + 竖排状态 + 悬浮小时圆盘 | `34px` / 内胶囊 `18px` / `54px` 圆盘 |
| **04** | **精密光学** (`nothing`) | Nothing / Teenage Engineering 无黑底高透水晶 HUD + 唯一信号橙 `#FF4F00` | `24px` / 内图 `12px` / `3px` LED |
| **05** | **静谧杂志** (`editorial`) | Flighty × 暖白透光纸感磨砂玻璃 + Instrument Serif 衬线排版 | `26px` / 内摄影图 `14px` |
| **06** | **天幕 × 精密** (`hybrid`) | **黄金融合**：`01` 天幕天气 + `04` 精密光学（新闻 / 视频 / 日程 / 番茄 / 预算） | **全系统一 `28px` / `22px` / `14px`** |
| **07** | **Vision Pro 原生** (`visionos`) | Apple visionOS HIG 纯净无色中性玻璃 + 银白高光描边 + 底部 Ornament 悬浮条 | `32px` / Platter `20px` / 全圆胶囊 |

---

## 快速启动 Style Lab

```bash
npm install
npm run dev
```

生产构建：

```bash
npm run build
npm run preview
```

> 说明：在未连接本地 Lego OS 后端（`/api/weather`、`/api/news`、`/api/youtube/search`）时，Style Lab 会自动回退到内置高质量演示数据，可开箱独立运行或部署到 GitHub Pages / Vercel / Netlify。

---

## 核心文档导航

- **Lego OS Style 01 空间与系统规范**：[`docs/LEGO_OS_STYLE_01_SYSTEM_SPEC.md`](docs/LEGO_OS_STYLE_01_SYSTEM_SPEC.md)
- **七风格提示词与设计规则库**：[`docs/DESIGN_PROMPT_RULES.md`](docs/DESIGN_PROMPT_RULES.md)
- **Dribbble 原作 1:1 审计报告**：[`docs/DRIBBBLE_REFERENCE_AUDIT.md`](docs/DRIBBBLE_REFERENCE_AUDIT.md)

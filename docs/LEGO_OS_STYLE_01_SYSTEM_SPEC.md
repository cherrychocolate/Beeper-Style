# Lego OS 空间与系统规范 · Style 01「天幕轨迹 (Atmosphere Optical)」

> 版本：v1.0（2026-12-04）  
> 适用范围：Lego OS 光学眼镜工作台（`static/os.html` 全系统空间与核心服务）  
> 视觉蓝本：Diana Larussa (`27774887` Storm Alert & Missing U) × Algirdas Jasaitis (`25236836` Celestial Orbital Cards) × 无黑底中性光学磨砂玻璃

---

## 1. 第一性光学铁律（Additive Optical Waveguide Laws）

1. **眼镜视口内绝对禁止纯黑底色（Zero Opaque Black `#000`）**
   - 在真实光波导 / Birdbath 智能眼镜的加色光学成像中，纯黑 `#000000` 不发光，意味着“完全透明失效”；而在模拟视口中使用深黑 / 暗藏青实心底块会直接产生廉价“车载导航 / MP4 播放器”观感。
   - 因此，Lego OS 视口（`.os-display`）默认采用**自然暮光透视光学底幕**，所有系统与服务容器仅允许两类材质：
     - **语义发光天幕（Atmospheric Sky Surface）**：仅用于天气主卡、天气 Hero、Home 迷你天气胶囊与天体轨道窗。
     - **无色中性高透磨砂玻璃（Neutral Frosted Optical Glass）**：用于看板非天气卡、新闻、日程、番茄、预算、控制中心、通知与弹窗。
2. **零脏光斑、零塑料渐变图标**
   - 彻底移除角落高斯模糊色块（`blur(36px)` neon corner blobs）、重型彩色实心标签堆叠，以及 2008 风格立体渐变云朵图标。
   - 全局图标收敛为统一的 **1.5px 线性光学描边图标（`graphics.js`）**。
3. **严格同心圆角几何（Strict Concentric Corner Radii）**
   - 嵌套层级必须遵守公式：$R_{\text{inner}} = \max(12\text{px},\; R_{\text{outer}} - \text{padding})$，禁止圆角容器内部混杂生硬直角块。

---

## 2. 设计 Token 体系（已落地 `static/os-style-01.css`）

| Token | 数值 / 定义 | 适用元素 |
|---|---|---|
| `--s1-font` | `"Inter", "Plus Jakarta Sans", -apple-system, "SF Pro Display", "PingFang SC", sans-serif` | 全局字体，数值强制 `tabular-nums` |
| `--s1-r-outer` | `32px` | 一级卡片、应用区块、系统弹窗（Home 迷你卡 `28px`） |
| `--s1-r-orbital-in` | `26px` | Algirdas 白框天体轨道内屏（外 `32px` − 框厚 `6px` = `26px`） |
| `--s1-r-inner` | `18px` | 内嵌摘要块、媒体缩略图、小时槽位（轨道小格 `14px`） |
| `--s1-r-pill` | `9999px` | 顶部胶囊按钮、暴雨警告条、播放胶囊、频道筛选、温度条 |
| `--s1-glass` | `linear-gradient(155deg, rgba(255,255,255,0.28), rgba(230,240,255,0.18))` | 标准中性磨砂玻璃底面 |
| `--s1-glass-hi` | `linear-gradient(155deg, rgba(255,255,255,0.38), rgba(235,244,255,0.26))` | 激活 / 聚焦抬升磨砂玻璃 |
| `--s1-glass-twilight` | `linear-gradient(160deg, rgba(64,86,132,0.68), rgba(88,112,162,0.56))` | 暮光遮罩与高可读性对话框（替代深黑） |
| `--s1-rim` | `1px solid rgba(255,255,255,0.38)` | 光学玻璃外边缘高光描边 |
| `--s1-specular` | `inset 0 1px 0 rgba(255,255,255,0.56), inset 0 -1px 0 rgba(255,255,255,0.14), 0 18px 40px rgba(26,38,66,0.18)` | 顶边折射高光 + 轻柔空间投影 |
| `--s1-blur` | `blur(28px) saturate(148%)` | 标准背景光学模糊与实景提亮 |
| `--s1-halo` | `0 1px 10px rgba(22,34,58,0.32)` | 白字防强背光柔和可读性光晕 |

### 天气气候语义天幕（`.s1-sky[data-mood]`）

| 气候态 (`data-mood`) | 渐变色域 | 视觉表现 |
|---|---|---|
| `day`（晴 / 多云） | `rgba(94,178,248,0.90)` → `rgba(28,114,232,0.94)` | 澄澈蔚蓝天幕 + 顶部轻柔漂浮云雾（`.s1-cloud-mist`） |
| `evening`（黄昏） | `rgba(102,108,144,0.88)` → `rgba(232,146,84,0.92)` → `rgba(246,144,58,0.95)` | 灰紫暮空到暖杏落日 |
| `night`（夜间） | `rgba(46,62,100,0.82)` → `rgba(82,102,148,0.76)` | 透光暮蓝夜空（绝不落黑） |
| `storm`（雷暴 / 降雨预警） | `rgba(64,82,118,0.90)` → `rgba(34,50,88,0.92)` | 蓝灰暴风云层 + 实心琥珀预警胶囊 `#F5BC42`（深墨文字 `#1A1508`） |

---

## 3. 空间布局与组件系统映射

### 3.1 顶部状态栏（`.os-status`）
- 透明无底栏，纯白等宽数字 + 柔和光晕；按钮统一为 `rgba(255,255,255,0.22)` 磨砂全圆胶囊。

### 3.2 主屏 Home（`static/lego-home.js` + `static/os-style-01.css`）
- 时钟采用 `360` 轻量字重与 `-0.04em` 紧凑字距。
- 底部托盘（`120px` 高）并列 **Kai 语音入口** 与 **Style 01 天幕迷你天气胶囊**（`28px` 圆角、`.s1-sky` 气候渐变、顶部漂浮云雾、右侧 `52px` 轻字重温度），零黑底、零重叠。

### 3.3 Widget 看板（`static/os-widget-board.css` + `static/service-surfaces.js`）
- **2 列空间栅格**（`--board-gap: 14px`，标准卡高 `214px`，宽卡自适应 `min-height: 158px`，全系外圆角 `32px`）。
- **天气主卡**：复刻 Diana Larussa `27774887`——顶部两角极简信息（城市+天气 / 时刻）、中部 `62px` 轻字重温度、底部体感范围；暴雨态自动切换实心琥珀警告胶囊 `#F5BC42`。
- **小时预报天体轨道卡**：复刻 Algirdas `25236836`——`6px` 透光柔白边框包裹 `26px` 同心天幕内屏，内置 `G.celestialArc(progress, mood)` 发光日轨弧线与太阳光球，叠放 6 枚 `14px` 磨砂小时槽。
- **7 日预报宽卡**：纯无色磨砂玻璃，每行 `1px` 极细白分隔线 + `5px` 冰蓝→暖杏温区条与当前温度高光圆点。
- **视频卡 & 新闻卡**：复刻 Missing U——全出血封面图 + 暮蓝透光渐变遮罩（`rgba(36,48,76,0.80)`，非纯黑），视频卡顶部配动态 4 柱音频波形 `G.waveBars(4)` 与底部透明磨砂 Play 胶囊。
- **日程 / 番茄 / 预算 / 任务卡**：统一无色磨砂玻璃底，内嵌 `18px` 轻透信息块与 `999px` 进度条。

### 3.4 天气独立窗口（`static/os-weather.js` + `static/os-weather.css`）
1. **Diana Larussa 全出血天幕 Hero**（`min-height: 248px`，`86px` 轻字重气温 + 暴雨琥珀条）。
2. **Algirdas 白框日出日落天体轨道卡**（`32px` 外白框 / `6px` 框厚 / `26px` 内屏 + 发光太阳轨迹 SVG）。
3. **6 小时磨砂条**（可进入 24 小时完整列表）。
4. **2×2 光学指标瓦片**（体感 / 湿度 / 风速 / 降水）。
5. **7 日热力条预报卡**。
6. **城市切换弹窗（`#modal.device-dialog`）**：暮蓝高透磨砂玻璃，彻底消除黑框对话框。

### 3.5 控制中心、新闻流、通知与焦点系统
- 控制中心滑块、开关、媒体区、新闻文章卡片、详情摘录、A2UI 容器、预算与任务卡片均通过 `static/os-style-01.css` 统一收口至 `--s1-glass` + `--s1-rim` + `--s1-r-outer`。
- 方向键 / 凝视焦点（`.device-focus` / `:focus-visible`）统一为 `2px` 纯白镜面高光内环 + 柔和外光晕，摒弃荧光绿/霓虹蓝边框。

---

## 4. 代码文件索引

- 系统基础令牌与空间规范：[`lego-os-style-01/os-style-01.css`](../lego-os-style-01/os-style-01.css)
- 线性图标、天体轨道与波形生成器：[`lego-os-style-01/graphics.js`](../lego-os-style-01/graphics.js)
- Widget 看板结构与样式：[`lego-os-style-01/service-surfaces.js`](../lego-os-style-01/service-surfaces.js) · [`lego-os-style-01/os-widget-board.css`](../lego-os-style-01/os-widget-board.css)
- 天气应用逻辑与样式：[`lego-os-style-01/os-weather.js`](../lego-os-style-01/os-weather.js) · [`lego-os-style-01/os-weather.css`](../lego-os-style-01/os-weather.css)
- Home 屏天幕迷你卡：[`lego-os-style-01/lego-home.js`](../lego-os-style-01/lego-home.js)
- 环境背景与显示模式装配：[`lego-os-style-01/os-display-modes.js`](../lego-os-style-01/os-display-modes.js)

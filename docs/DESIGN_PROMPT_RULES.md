# Beeper Style · 七套空间视觉风格提示词与设计规则库

> 本文件汇总 `Beeper Style` 视觉风格实验室全部 7 套面向光学智能眼镜的风格规范与可直接复用的 **AI / UI 设计提示词规则（Prompt Rules）**。

---

## 全局铁律（适用于全部 01–07 风格）

1. **零纯黑底色（Zero Opaque Black `#000`）**：智能眼镜光学波导为加色成像，视口内禁止任何纯黑实心底块、暗藏青车机面板或霓虹发光角落球。
2. **严格同心圆角（Strict Concentric Radii）**：嵌套子元素必须满足 $R_{\text{inner}} = \max(12\text{px},\; R_{\text{outer}} - \text{padding})$，禁止圆角与尖锐方角混排。
3. **高阶动效与组件框架**：采用 React 19 + Framer Motion (`motion/react`) 物理弹簧、Lucide 1.5px 线性图标与 60fps HTML5 Canvas 体积云/光球着色器。

### 七风格同心圆角速查矩阵

| 风格编号 | 名称 | 外圆角 | 内框 / 内 Platter | 内嵌媒体 / 胶囊 | 标志性材质 |
|---|---|---|---|---|---|
| **01** | 天幕轨迹 (`atmosphere`) | `34px`（Lego OS `32px`） | 天体框 `7px` → 内 `27px` | `18px` / 全圆胶囊 | 全幅体积云天幕 + 无色磨砂玻璃 |
| **02** | 半雾折射 (`horizon`) | `34px` | 50% 水平磨砂切线面 | 分段槽 `14px` / 滑块 `11px` | 60fps 流体光球 + 瓷白半雾玻璃 |
| **03** | 虹彩空间 (`iridescent`) | `34px` | 内嵌三栏胶囊 `18px` | `18px` / `54px` 悬浮圆盘 | 珊瑚粉→薰衣草→天蓝亚克力玻璃 |
| **04** | 精密光学 (`nothing`) | `24px` | 工程虚线分区 | `12px` / `3px` LED 条 | 高透水晶玻璃 + 唯一信号橙 `#FF4F00` |
| **05** | 静谧杂志 (`editorial`) | `26px` | `1px` 瑞士秩序线 | 摄影图 `14px` | 暖白透光纸感玻璃 + 衬线大字 |
| **06** | 天幕 × 精密 (`hybrid`) | **统一 `28px`** | 天体框 `6px` → 内 `22px` | **统一 `14px`** / 全圆进度 | 01 天幕天气 + 04 水晶精密窗口 |
| **07** | Vision Pro 原生 (`visionos`) | `32px` | 内嵌 Platter `20px` | 全圆胶囊 + 底部 Ornament | 纯粹无色中性玻璃 + 银白高光描边 |

---

## 01 · 天幕轨迹 (`Atmosphere Optical`)

**参考原型**：Diana Larussa (`27774887` + Missing U) × Algirdas Jasaitis (`25236836`)

```text
[Style 01: Atmosphere Optical · 天幕轨迹]
- Visual DNA: Full-bleed atmospheric sky canvas (Diana Larussa 27774887) + sweeping luminous celestial orbital arc (Algirdas 25236836) + Missing U minimal waveform media card.
- Optical Waveguide Rule: ZERO opaque pure black (#000) anywhere inside the glasses. Non-weather surfaces use luminous translucent glass rgba(255,255,255,0.22–0.28) with backdrop-filter: blur(28px) saturate(145%).
- Color & State System:
  * Calm Day: linear-gradient(174deg, rgba(94,178,248,0.90), rgba(28,114,232,0.94)) + drifting volumetric cumulus clouds.
  * Evening: slate-violet to golden-apricot sunset gradient + glowing sun orb along orbital arc.
  * Storm Alert: luminous deep slate-indigo sky + intermittent double-strike pale-gold lightning flash + spring-animated solid amber warning pill (#F5BC42, dark ink #1A1508).
- Concentric Radii: Outer cards 34px; framed orbital card 34px outer / 7px off-white bezel / 27px inner; nested controls 18px or full pill (9999px).
- Typography & Icons: Inter / Plus Jakarta Sans, 68–84px regular tabular hero numerals (-0.045em tracking), 2-corner quiet metadata, Lucide 1.5px strokes only when needed.
- Motion (Framer Motion): Vertical blur-roll digit transitions (340ms cubic-bezier(0.22,1,0.36,1)), spring warning pill entrance (stiffness 420, damping 32).
```

---

## 02 · 半雾折射 (`Frosted Horizon`)

**参考原型**：Gabriel Seica (`27654242` Weather Widget Concept)

```text
[Style 02: Frosted Horizon · 半雾折射]
- Visual DNA: Gabriel Seica (27654242) sculptural luminous orb bisected horizontally by a 50%-height frosted optical glass veil.
- Optical Waveguide Rule: ZERO opaque black backgrounds. Cards use translucent ceramic pearl glass rgba(255,255,255,0.82) with backdrop-filter: blur(26px) saturate(145%).
- Signature Optical Layering:
  * Upper Chamber: 60fps flowing caustic sphere (warm solar gold for weather, coral-amber for focus timer, emerald for budget; or full-bleed photo for news/video).
  * Lower Veil (50% height): linear-gradient(180deg, rgba(255,255,255,0.46), rgba(255,255,255,0.78)) + backdrop-filter: blur(30px) saturate(150%) + crisp 1px solid rgba(255,255,255,0.92) top glass lip + subtle SVG optical grain.
- Concentric Radii: Outer card 34px; segmented track 14px / active white slider 11px; bottom 4-day pill 14px; inner media 16px.
- Typography & Ink: Deep charcoal #18191D primary, cool slate #7B808C muted, bold 54–62px tabular temperature (-0.045em).
- Motion (Framer Motion): Shared layoutId spring pills (stiffness 420, damping 32) + vertical blur-roll temperature conversion.
```

---

## 03 · 虹彩空间 (`Iridescent Spatial`)

**参考原型**：Levi Wilson for QClay (`24480872` Weather Widget)

```text
[Style 03: Iridescent Spatial · 虹彩空间]
- Visual DNA: Levi Wilson for QClay (24480872) translucent coral-to-lavender-to-sky spatial acrylic floating over live environmental depth.
- Optical Waveguide Rule: ZERO opaque black backgrounds. Card surface: linear-gradient(144deg, rgba(235,152,162,0.50), rgba(154,148,212,0.44) 50%, rgba(102,168,228,0.50)) + backdrop-filter: blur(30px) saturate(155%) + 1px specular border rgba(255,255,255,0.45).
- Signature Layout Grammar:
  * Ultra-light (weight 200) 76px hero readout paired with compact location header & frosted H/L pill.
  * Vertical rotated right-edge status rail (writing-mode: vertical-rl, rotate 180deg) keeping hero open.
  * Nested 3-column frosted summary capsule (rounded-[18px], bg-white/20) + 4 floating circular 54px frosted hourly orbs underneath.
- Concentric Radii: Outer 34px, nested capsule 18px, media thumbs 18px, circular orbs 9999px.
- Icons: Crisp uniform Lucide 1.4px white outline icons.
```

---

## 04 · 精密光学 (`Precision Optical HUD · P-01`)

**参考原型**：Nothing / Teenage Engineering × 无黑底光学波导 HUD

```text
[Style 04: Precision Optical HUD · 精密光学 P-01]
- Visual DNA: Teenage Engineering / Nothing OS reimagined for additive light optical waveguides (matching LEGO / P-01 transparent hardware).
- Optical Waveguide Rule: ZERO opaque black card slabs! Use luminous frosted crystal glass rgba(252,253,255,0.74–0.78) + backdrop-filter: blur(26px) saturate(135%) + crisp 1px white border rgba(255,255,255,0.85).
- Color Discipline: Strictly monochrome ink (#14161A primary, #5C626E technical mono labels) + ONE single hardware signal accent: #FF4F00 (active status dot, °C/°F unit, NOW sparkline node, live timecode, active LED segments, storm banner).
- Concentric Radii: Strictly unified outer 24px, inner thumbs/banners 12px, LED segments 3px, progress tracks rounded-full — zero stray sharp square corners.
- Typography: JetBrains Mono for indices (01/02/03), telemetry, clocks, and hero numerals; Inter for crisp headlines.
- Structure: Dashed engineering section headers (1px dashed rgba(20,22,26,0.14)), subtle 14px dot-matrix background on weather instrument, 14-segment LED bars for focus & budget.
```

---

## 05 · 静谧杂志 (`Quiet Swiss Editorial`)

**参考原型**：Flighty × Swiss Optical Alabaster

```text
[Style 05: Quiet Swiss Editorial · 静谧杂志]
- Visual DNA: Flighty restraint meets Swiss spatial print typography on translucent optical paper glass.
- Optical Waveguide Rule: ZERO opaque black backgrounds. Surface: warm translucent alabaster glass rgba(252,249,244,0.78–0.82) + backdrop-filter: blur(28px) + 1px solid rgba(255,255,255,0.85).
- Palette: Warm espresso ink #1B1A17, stone-gray metadata #756F63, hairline rules rgba(27,26,23,0.10), single warm bronze accent #B5763B for active indicator/alerts.
- Typography: Instrument Serif for oversized 68px temperature and lead editorial headlines; Inter for crisp metadata & tabular metrics.
- Concentric Radii: Outer 26px, inner photography 14px (slightly desaturated 0.86x for visual calm).
```

---

## 06 · 天幕 × 精密 (`Hybrid Flagship 01+04`)

**参考原型**：`01` 天幕体积云天气 + `04` 精密光学功能窗口（新闻 / 视频 / 日程 / 番茄 / 预算）

```text
[Style 06: Hybrid Flagship (01 Atmosphere Weather + 04 Precision Optical P-01)]
- Design Philosophy: Pair emotional atmospheric weather (01) with ultra-legible precision hardware utility surfaces (04) under ONE unified geometry system.
- Optical Waveguide Rule: ZERO opaque black backgrounds anywhere inside the glasses.
- Unified Concentric Geometry (CRITICAL): ALL cards share outer border-radius 28px!
  * Framed Celestial Weather Arc: 28px outer white optical rim / 6px padding / 22px concentric inner sky.
  * Precision Crystal Utility Cards (News, Video, Calendar, Pomodoro, Budget): 28px outer / 16px padding / 14px inner media & banners / rounded-full progress bars.
- Weather Surfaces (Board + Weather Window): Diana Larussa volumetric storm clouds & lightning canvas + solid #F5BC42 storm alert pill + Algirdas sweeping celestial sun/moon orbital arc.
- Functional Surfaces (News, Video, Calendar, Pomodoro, Budget): Frosted crystal HUD rgba(252,253,255,0.76) + blur(26px), JetBrains Mono dashed headers (WIRE / MEDIA / AGENDA / FOCUS / BUDGET), numbered indices (01/02/03), 14-segment LED bars, single hardware accent #FF4F00.
- Motion: Framer Motion springs (stiffness 420, damping 32) + blur-roll numerals + 60fps Canvas weather shaders.
```

---

## 07 · Vision Pro 原生 (`Apple visionOS Native`)

**参考原型**：Apple visionOS Human Interface Guidelines · 纯净中性空间玻璃

```text
[Style 07: Apple Vision Pro Native · visionOS HIG]
- Visual DNA: Authentic Apple visionOS native spatial glass — strictly ACHROMATIC neutral translucent glass (NO rainbow gradient tint, NO dark navy, NO opaque black!).
- Optical Waveguide Rule: ZERO opaque black backgrounds. Primary glass window/card: linear-gradient(145deg, rgba(255,255,255,0.30) 0%, rgba(255,255,255,0.18) 100%) + backdrop-filter: blur(44px) saturate(185%).
- Signature Specular Rim: box-shadow: inset 0 1px 0.5px rgba(255,255,255,0.72), inset 0 0 0 1px rgba(255,255,255,0.28), 0 22px 50px rgba(18,26,44,0.16).
- Nested Elevated Platters & Gaze Highlight: Inner panels use rgba(255,255,255,0.16) with subtle 1px border rgba(255,255,255,0.24); interactive pills lift & brighten to rgba(255,255,255,0.32) on hover/focus (emulating eye-gaze specular highlight).
- Signature Chrome: Floating bottom translucent Ornament navigation pill (Weather / News / Video / Focus) with spring active white capsule + centered frosted window grabber bar (96px × 5px, rounded-full, bg-white/55).
- Concentric Radii: Outer glass cards 32px, inner platters/thumbs 20px, all interactive buttons & ornaments rounded-full (9999px).
- Typography: Crisp vibrant white (#FFFFFF) with subtle optical legibility shadow, SF Pro / Inter clean geometric scale, tabular numerals, uniform Lucide 1.5px strokes.
```

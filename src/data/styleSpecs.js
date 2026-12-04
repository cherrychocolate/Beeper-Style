export const STYLE_SPECS = [
  {
    id: 'atmosphere',
    code: 'ATMOSPHERE',
    name: '01 天幕轨迹',
    ref: 'Diana Larussa (27774887 + Missing U) × Algirdas (25236836)',
    summary:
      '把传统“图标 + 边框 + 一堆标签”彻底拿掉，改用整幅流动大气天幕、60fps 体积云闪电与宽幅天体轨道弧直接表达气象与时间。非天气卡采用无黑底透光磨砂玻璃，暴雨态自动弹出实心琥珀预警胶囊。',
    radiusRule: '外圆角 34px · 天体框外 34px / 框 7px / 内 27px · 内胶囊 18px',
    pros: [
      '情绪与状态一眼直达：晴空蔚蓝、黄昏琥珀、满月暮蓝、暴雨闪电 + 实心预警胶囊',
      '视频卡复刻 Missing U 极简波形 + 全出血光学遮罩，沉浸消费感极强',
      '全画布无黑底、无角落发光球，彻底消除车机 / MP4 廉价感',
    ],
    watch: [
      '晴日天幕饱和度较高，在强光户外波导实景下需控制不透明度避免遮挡视线',
      '多卡并排时建议仅天气主卡使用彩色天幕，其余卡片保持无色磨砂玻璃以拉开层次',
    ],
    tags: ['全幅体积云天幕', '天体轨道光弧', '实心琥珀暴雨胶囊', 'Missing U 波形播放卡'],
    promptRules: `[Style 01: Atmosphere Optical · 天幕轨迹]
- Visual DNA: Full-bleed atmospheric sky canvas (Diana Larussa 27774887) + sweeping luminous celestial orbital arc (Algirdas 25236836) + Missing U minimal waveform media card.
- Optical Waveguide Rule: ZERO opaque pure black (#000) anywhere inside the glasses. Non-weather surfaces use luminous translucent glass rgba(255,255,255,0.22–0.28) with backdrop-filter: blur(28px) saturate(145%).
- Color & State System:
  * Calm Day: linear-gradient(174deg, rgba(94,178,248,0.90), rgba(28,114,232,0.94)) + drifting volumetric cumulus clouds.
  * Evening: slate-violet to golden-apricot sunset gradient + glowing sun orb along orbital arc.
  * Storm Alert: luminous deep slate-indigo sky + intermittent double-strike pale-gold lightning flash + spring-animated solid amber warning pill (#F5BC42, dark ink #1A1508).
- Concentric Radii: Outer cards 34px; framed orbital card 34px outer / 7px off-white bezel / 27px inner; nested controls 18px or full pill (9999px).
- Typography & Icons: Inter / Plus Jakarta Sans, 68–84px regular tabular hero numerals (-0.045em tracking), 2-corner quiet metadata, Lucide 1.5px strokes only when needed.
- Motion (Framer Motion): Vertical blur-roll digit transitions (340ms cubic-bezier(0.22,1,0.36,1)), spring warning pill entrance (stiffness 420, damping 32).`,
  },
  {
    id: 'horizon',
    code: 'HORIZON',
    name: '02 半雾折射',
    ref: 'Gabriel Seica (27654242 Weather Widget Concept)',
    summary:
      '极高辨识度的“上半 60fps 流体光球 + 下半 50% 水平高磨砂玻璃遮罩”光学折射隐喻：上清下雾，光球在玻璃切线处柔和弥散，配合 Framer Motion 弹簧滑动的 °C/°F 与四日胶囊分段条。',
    radiusRule: '外圆角 34px · 分段外槽 14px / 滑块 11px · 日期激活胶囊 14px',
    pros: [
      '雕塑感流体光球 + 真实 backdrop-filter 水平切线折射，单卡辨识度全场最高',
      '一套光学语法可自然贯穿全系统：天气太阳球、专注珊瑚红球、预算翡翠球、媒体半雾阅读层',
      '全套浅白透光陶瓷玻璃底，完全符合眼镜内零黑底约束',
    ],
    watch: [
      '浅白高覆盖磨砂面在户外强光下占比偏大，实景透视场景下建议保持 75–82% 透光率',
      '视觉重心较饱满，适合 2×1 主卡和独立功能窗口，信息极密的列表需精简层级',
    ],
    tags: ['50% 水平磨砂折射面', '60fps 流体光球', '弹簧 °C/°F 滑块', '触感胶囊分段'],
    promptRules: `[Style 02: Frosted Horizon · 半雾折射]
- Visual DNA: Gabriel Seica (27654242) sculptural luminous orb bisected horizontally by a 50%-height frosted optical glass veil.
- Optical Waveguide Rule: ZERO opaque black backgrounds. Cards use translucent ceramic pearl glass rgba(255,255,255,0.82) with backdrop-filter: blur(26px) saturate(145%).
- Signature Optical Layering:
  * Upper Chamber: 60fps flowing caustic sphere (warm solar gold for weather, coral-amber for focus timer, emerald for budget; or full-bleed photo for news/video).
  * Lower Veil (50% height): linear-gradient(180deg, rgba(255,255,255,0.46), rgba(255,255,255,0.78)) + backdrop-filter: blur(30px) saturate(150%) + crisp 1px solid rgba(255,255,255,0.92) top glass lip + subtle SVG optical grain.
- Concentric Radii: Outer card 34px; segmented track 14px / active white slider 11px; bottom 4-day pill 14px; inner media 16px.
- Typography & Ink: Deep charcoal #18191D primary, cool slate #7B808C muted, bold 54–62px tabular temperature (-0.045em).
- Motion (Framer Motion): Shared layoutId spring pills (stiffness 420, damping 32) + vertical blur-roll temperature conversion.`,
  },
  {
    id: 'iridescent',
    code: 'IRIDESCENT',
    name: '03 虹彩空间',
    ref: 'Levi Wilson for QClay (24480872) × Iridescent Glass',
    summary:
      '珊瑚粉→熏衣草紫→天蓝的虹彩透光亚克力玻璃，搭配超细 `200` 字重大数字、右侧竖排状态字、内嵌半透明三栏胶囊以及底部 4 枚悬浮圆形磨砂小时球，与 Kai 虹彩底座天然同源。',
    radiusRule: '外圆角 34px · 内嵌胶囊 18px · 缩略图 18px · 悬浮圆盘 54px 正圆',
    pros: [
      '在暮光与晴日实景透视下空间纵深感极强，环境光影会自然折射进卡片与圆盘中',
      '右侧竖排状态字释放主视觉留白，内嵌三栏透光胶囊让次要指标轻盈不拥挤',
      '与 Lego OS 现有的 Kai 虹彩玻璃语言一脉相承',
    ],
    watch: [
      '偏梦幻轻盈的艺术调性，在强背光实景下需保留 44–50% 渐变不透明度与细微文字阴影保证清晰度',
      '若追求更中性的系统级克制感，可对比 07 Vision Pro 原生风格',
    ],
    tags: ['虹彩亚克力渐变玻璃', '右侧竖排状态字', '内嵌三栏胶囊', '悬浮圆形磨砂小时球'],
    promptRules: `[Style 03: Iridescent Spatial · 虹彩空间]
- Visual DNA: Levi Wilson for QClay (24480872) translucent coral-to-lavender-to-sky spatial acrylic floating over live environmental depth.
- Optical Waveguide Rule: ZERO opaque black backgrounds. Card surface: linear-gradient(144deg, rgba(235,152,162,0.50), rgba(154,148,212,0.44) 50%, rgba(102,168,228,0.50)) + backdrop-filter: blur(30px) saturate(155%) + 1px specular border rgba(255,255,255,0.45).
- Signature Layout Grammar:
  * Ultra-light (weight 200) 76px hero readout paired with compact location header & frosted H/L pill.
  * Vertical rotated right-edge status rail (writing-mode: vertical-rl, rotate 180deg) keeping hero open.
  * Nested 3-column frosted summary capsule (rounded-[18px], bg-white/20) + 4 floating circular 54px frosted hourly orbs underneath.
- Concentric Radii: Outer 34px, nested capsule 18px, media thumbs 18px, circular orbs 9999px.
- Icons: Crisp uniform Lucide 1.4px white outline icons.`,
  },
  {
    id: 'nothing',
    code: 'OPTICAL P-01',
    name: '04 精密光学',
    ref: 'Nothing / Teenage Engineering · 无黑底光波导 HUD',
    summary:
      '彻底摒弃纯黑底块！改用高透磨砂水晶玻璃 + 精密点阵网格 + 虚线工程分割 + JetBrains Mono 等宽读数 + 全局唯一硬件信号橙 (#FF4F00)，与白色透明电路板机身 LEGO / P-01 浑然一体。',
    radiusRule: '外圆角 24px · 内图与告警条 12px · LED 分段 3px · 进度条全圆',
    pros: [
      '信息扫读效率全场最高：等宽编号（01/02/03）、时间码播放器、14 段 LED 专注与预算表盘一目了然',
      '高透浅水晶底 + 深石墨字，在任何实景背景下都具备极强户外可读性与零黑底光学一致性',
      '与 LEGO / P-01 透明工业外壳及 #FF4F00 硬件实体键形成绝对品牌辨识度',
    ],
    watch: [
      '整体偏向精密理性工具感，若希望天气保留情绪氛围，推荐直接看 06 融合方案（01 天气 + 04 精密窗口）',
    ],
    tags: ['高透水晶玻璃 HUD', '精密点阵与虚线', '唯一硬件橙 #FF4F00', '14 段 LED 仪表'],
    promptRules: `[Style 04: Precision Optical HUD · 精密光学 P-01]
- Visual DNA: Teenage Engineering / Nothing OS reimagined for additive light optical waveguides (matching LEGO / P-01 transparent hardware).
- Optical Waveguide Rule: ZERO opaque black card slabs! Use luminous frosted crystal glass rgba(252,253,255,0.74–0.78) + backdrop-filter: blur(26px) saturate(135%) + crisp 1px white border rgba(255,255,255,0.85).
- Color Discipline: Strictly monochrome ink (#14161A primary, #5C626E technical mono labels) + ONE single hardware signal accent: #FF4F00 (active status dot, °C/°F unit, NOW sparkline node, live timecode, active LED segments, storm banner).
- Concentric Radii: Strictly unified outer 24px, inner thumbs/banners 12px, LED segments 3px, progress tracks rounded-full — zero stray sharp square corners.
- Typography: JetBrains Mono for indices (01/02/03), telemetry, clocks, and hero numerals; Inter for crisp headlines.
- Structure: Dashed engineering section headers (1px dashed rgba(20,22,26,0.14)), subtle 14px dot-matrix background on weather instrument, 14-segment LED bars for focus & budget.`,
  },
  {
    id: 'editorial',
    code: 'EDITORIAL',
    name: '05 静谧杂志',
    ref: 'Flighty × Swiss Optical Alabaster',
    summary:
      '去掉所有花哨视觉元素，用无黑底暖白透光纸感磨砂玻璃、Instrument Serif 优雅衬线大数字与 1px 极细秩序线建立“静谧奢华”的空间阅读体验，久戴零炫光、零疲劳。',
    radiusRule: '外圆角 26px · 内摄影图 14px · 统一细腻留白节奏',
    pros: [
      '长文本阅读（实时新闻、日程摘要、预算账单）体验最舒适耐看，接近纸质杂志的沉静质感',
      '暖白亚麻透光底 + 深咖炭墨文字 + 唯一暖古铜点缀 (#B5763B)，柔和不刺眼',
      '不挑背景环境，实景透视与室内光影下都稳定高级',
    ],
    watch: [
      '风格偏沉静克制，第一眼科技感不如 01 天幕、04 精密光学或 07 Vision Pro 原生强烈',
    ],
    tags: ['暖白透光纸感玻璃', 'Instrument Serif 衬线大字', '1px 瑞士秩序线', '暖古铜点缀 #B5763B'],
    promptRules: `[Style 05: Quiet Swiss Editorial · 静谧杂志]
- Visual DNA: Flighty restraint meets Swiss spatial print typography on translucent optical paper glass.
- Optical Waveguide Rule: ZERO opaque black backgrounds. Surface: warm translucent alabaster glass rgba(252,249,244,0.78–0.82) + backdrop-filter: blur(28px) + 1px solid rgba(255,255,255,0.85).
- Palette: Warm espresso ink #1B1A17, stone-gray metadata #756F63, hairline rules rgba(27,26,23,0.10), single warm bronze accent #B5763B for active indicator/alerts.
- Typography: Instrument Serif for oversized 68px temperature and lead editorial headlines; Inter for crisp metadata & tabular metrics.
- Concentric Radii: Outer 26px, inner photography 14px (slightly desaturated 0.86x for visual calm).`,
  },
  {
    id: 'hybrid',
    code: 'HYBRID 01+04',
    name: '06 天幕 × 精密',
    ref: '01 天幕天气 + 04 精密光学（新闻 / 视频 / 日程 / 番茄 / 预算）',
    summary:
      '你指定的黄金融合方案：天气卡与天气窗口保留 01 的体积云天幕、天体轨道弧与暴雨琥珀预警，情绪拉满；新闻、视频、日程、番茄与预算全部采用 04 无黑底高透水晶精密 HUD + #FF4F00 信号橙，并用全系 28px 同心圆角统一整机几何。',
    radiusRule: '全系外圆角统一 28px · 天体框内 22px · 内图与条块 14px 严格同心',
    pros: [
      '兼得 01 天气的“诗意气候表现力”与 04 工具窗口的“极速扫读与硬件一体感”',
      '彻底打通圆角体系：把 01 与 04 统一收敛到 28px 外圆角 / 14px 内圆角，融为原生一体系统',
      '全屏无黑底：天幕发光 + 水晶透光玻璃，在真实光波导眼镜上对比度与美感平衡最佳',
    ],
    watch: [
      '看板顶部同时存在彩色天幕与水晶白卡，实景环境下需保持天幕圆角和间距克制，避免抢走右侧媒体卡焦点',
    ],
    tags: ['01 天幕体积云天气', '04 精密光学功能窗', '28px 全系同心圆角', '唯一信号橙 #FF4F00'],
    promptRules: `[Style 06: Hybrid Flagship (01 Atmosphere Weather + 04 Precision Optical P-01)]
- Design Philosophy: Pair emotional atmospheric weather (01) with ultra-legible precision hardware utility surfaces (04) under ONE unified geometry system.
- Optical Waveguide Rule: ZERO opaque black backgrounds anywhere inside the glasses.
- Unified Concentric Geometry (CRITICAL): ALL cards share outer border-radius 28px!
  * Framed Celestial Weather Arc: 28px outer white optical rim / 6px padding / 22px concentric inner sky.
  * Precision Crystal Utility Cards (News, Video, Calendar, Pomodoro, Budget): 28px outer / 16px padding / 14px inner media & banners / rounded-full progress bars.
- Weather Surfaces (Board + Weather Window): Diana Larussa volumetric storm clouds & lightning canvas + solid #F5BC42 storm alert pill + Algirdas sweeping celestial sun/moon orbital arc.
- Functional Surfaces (News, Video, Calendar, Pomodoro, Budget): Frosted crystal HUD rgba(252,253,255,0.76) + blur(26px), JetBrains Mono dashed headers (WIRE / MEDIA / AGENDA / FOCUS / BUDGET), numbered indices (01/02/03), 14-segment LED bars, single hardware accent #FF4F00.
- Motion: Framer Motion springs (stiffness 420, damping 32) + blur-roll numerals + 60fps Canvas weather shaders.`,
  },
  {
    id: 'visionos',
    code: 'VISIONOS NATIVE',
    name: '07 Vision Pro 原生',
    ref: 'Apple visionOS Human Interface Guidelines · 纯净中性空间玻璃',
    summary:
      '严格还原 Apple Vision Pro 原生空间材质：去掉任何彩色渐变滤镜与黑底，采用纯粹无色中性透光玻璃（blur 44px + 185% 饱和度提亮）、标志性银白镜面高光描边、原生悬浮胶囊按钮、凝视高亮反馈以及窗口底部经典的 Ornament 悬浮导航胶囊与 Home 指示条。',
    radiusRule: '主窗口 32px · 内嵌 Platter 20px · 控件与底部 Ornament 全圆胶囊',
    pros: [
      '最纯正、最耐看的“无色空间光学玻璃”，100% 尊重背后真实世界光影，绝不偏色',
      '标志性双层玻璃高光描边 + 底部悬浮 Ornament 导航条 + 白色拖拽横条，一眼 Apple 空间计算原生感',
      '所有主流服务（天气、新闻、视频、日程、番茄、预算）在纯中性玻璃下视觉高度一致，扩展性最强',
    ],
    watch: [
      '无色玻璃在极亮白色强背光实景下需要依赖微弱文字光晕（text-shadow）与内层 Platter 保证对比度',
      '视觉表达偏克制纯净，若需要更强烈的硬件个性或气候氛围，可叠加 01 的天气光效或 06 融合方案',
    ],
    tags: ['无色中性空间玻璃', '银白镜面高光描边', '底部 Ornament 悬浮条', 'Apple HIG 同心 Platter'],
    promptRules: `[Style 07: Apple Vision Pro Native · visionOS HIG]
- Visual DNA: Authentic Apple visionOS native spatial glass — strictly ACHROMATIC neutral translucent glass (NO rainbow gradient tint, NO dark navy, NO opaque black!).
- Optical Waveguide Rule: ZERO opaque black backgrounds. Primary glass window/card: linear-gradient(145deg, rgba(255,255,255,0.30) 0%, rgba(255,255,255,0.18) 100%) + backdrop-filter: blur(44px) saturate(185%).
- Signature Specular Rim: box-shadow: inset 0 1px 0.5px rgba(255,255,255,0.72), inset 0 0 0 1px rgba(255,255,255,0.28), 0 22px 50px rgba(18,26,44,0.16).
- Nested Elevated Platters & Gaze Highlight: Inner panels use rgba(255,255,255,0.16) with subtle 1px border rgba(255,255,255,0.24); interactive pills lift & brighten to rgba(255,255,255,0.32) on hover/focus (emulating eye-gaze specular highlight).
- Signature Chrome: Floating bottom translucent Ornament navigation pill (Weather / News / Video / Focus) with spring active white capsule + centered frosted window grabber bar (96px × 5px, rounded-full, bg-white/55).
- Concentric Radii: Outer glass cards 32px, inner platters/thumbs 20px, all interactive buttons & ornaments rounded-full (9999px).
- Typography: Crisp vibrant white (#FFFFFF) with subtle optical legibility shadow, SF Pro / Inter clean geometric scale, tabular numerals, uniform Lucide 1.5px strokes.`,
  },
];

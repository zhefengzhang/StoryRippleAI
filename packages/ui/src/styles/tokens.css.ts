/** M5 从 `packages/ui/src/styles/tokens.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·搬迁判据见对账）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 纸墨主题令牌与纸面（样式第一件·拼在最前·改主题只改这一件）。
   概念照旧平台（tools/web/ink.css）：一张在黄昏光线下摊开的宣纸——层级靠墨的浓淡而不是靠框线与颜色；
   朱印只落在「你现在看的那一处」；底＝宣纸·字＝浓墨·地平线余晖从页面底部打上来。主题只一档，没有切换。
   其余样式件只用这一件里声明过的变量（没声明过的 var 会被 ci:arch-css 拦下）。 */
atLegacy(':root', {
    vars: {
        '--bg': '#f1ece1',
        '--layer': '#ece6da',
        '--layer2': '#e6dfd1',
        '--layer3': '#ded5c6',
        '--line': 'rgba(58, 50, 40, 0.16)',
        '--line2': 'rgba(58, 50, 40, 0.3)',
        '--ink': '#2a251f',
        '--ink2': '#524a40',
        '--ink3': '#6f6656',
        '--accent': '#7a4f80',
        '--seal': '#b8402c',
        '--amber': '#8f5a1e',
        '--dusk': '#e0a35a',
        '--accent-soft': 'rgba(184, 64, 44, 0.09)',
        '--on': '#faf6ee',
        '--info': '#3f6285',
        '--ok': '#37704c',
        '--warn': '#96651c',
        '--todo': '#a8433a',
        '--park': '#7c7367',
        '--violet': '#6b5a93',
        '--wash': 'rgba(42, 37, 31, 0.05)',
        '--wash2': 'rgba(42, 37, 31, 0.09)',
        '--glow': 'rgba(226, 152, 74, 0.2)',
        '--glow2': 'rgba(150, 96, 140, 0.1)',
        '--shade': 'rgba(60, 48, 32, 0.18)',
        '--grain': '#3a3226',
        '--grain-op': '0.035',
        '--grain-blend': 'multiply',
        '--serif': "'Songti SC', 'Source Han Serif SC', 'Noto Serif SC', 'SimSun', Georgia, 'Times New Roman', serif",
        '--sans': "'Segoe UI', 'Microsoft YaHei UI', 'PingFang SC', system-ui, sans-serif",
        '--mono': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        '--fs1': '11px',
        '--fs2': '13px',
        '--fs3': '16px',
        '--fs4': '19px',
        '--fs6': '23px',
        '--detsyn': '1.3',
        '--s1': '4px',
        '--s2': '8px',
        '--s3': '12px',
        '--s4': '16px',
        '--s5': '24px',
        '--r1': '4px',
        '--r2': '7px',
        '--r3': '11px',
        '--topbar-h': '66px',
        '--surface': 'var(--layer)',
        '--surface-2': 'var(--layer2)',
        '--ink-soft': 'var(--ink2)',
        '--error': 'var(--todo)',
        '--font': 'var(--sans)',
        '--radius': '2px',
        '--gap': 'var(--s3)',
        '--field': '#faf6ee',
        '--tint-ok': 'rgba(55, 112, 76, 0.12)',
        '--line-ok': 'rgba(55, 112, 76, 0.42)',
        '--tint-warn': 'rgba(150, 101, 28, 0.13)',
        '--line-warn': 'rgba(150, 101, 28, 0.42)',
        '--tint-todo': 'rgba(168, 67, 58, 0.1)',
        '--line-todo': 'rgba(168, 67, 58, 0.42)',
        '--tint-accent': 'rgba(122, 79, 128, 0.12)',
        '--line-accent': 'rgba(122, 79, 128, 0.42)',
        '--focus-ring': 'rgba(122, 79, 128, 0.22)',
        '--seal-soft': 'rgba(184, 64, 44, 0.1)',
        '--seal-mark': 'rgba(184, 64, 44, 0.17)',
        '--seal-line': 'rgba(184, 64, 44, 0.55)',
    },
    /* 纸与墨：三档纸＋两道墨痕 */
    /* 朱印、暖色与状态点 */
    /* 伏笔这一类事件节点的颜色：偏紫的灰，图上与七类实体色都分得开。 */
    /* 字：正文与梗概用墨笔衬线·元信息用无衬线小字·读数用等宽 */
    /* 梗概字号乘子（默认比全局字号大 30%·显示控制里的 A−/A＋ 调这一档） */
    /* 间距与圆角：控件走方角细墨边·不堆阴影 */
    /* 顶栏高（右侧抽屉从它下面起·不压在顶栏上）：默认值兜底·壳起来后由 `shell/topBarHeight.ts` 量到真高写回根元素 */
    /* 仓内样式件已在用的名字在这一层指向纸墨（不在别处另定一套值） */
    /* 输入底与状态底色：靠墨的浓淡分档（不靠颜料） */
    /* 点中那一处的两档：朱印底（比 --seal-soft 重一档·纸面上看得出落点）与朱印框 */
});
/* 地平线余晖：底下一层暖光往上渐隐（在纸与内容之间·不拦截点击） */
atLegacy('body::before', {
    content: "''",
    position: 'fixed',
    inset: '0',
    zIndex: '0',
    pointerEvents: 'none',
    background: 'radial-gradient(120% 62% at 50% 116%, var(--glow) 0%, var(--glow2) 38%, transparent 70%)',
});
/* 宣纸纤维：一层极淡的颗粒压在一切之上（旧平台同一张纹理·9px 一格） */
atLegacy('body::after', {
    content: "''",
    position: 'fixed',
    inset: '0',
    zIndex: '999',
    pointerEvents: 'none',
    opacity: 'var(--grain-op)',
    mixBlendMode: 'var(--grain-blend)',
    backgroundSize: '9px 9px',
    backgroundImage:
        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='9'%3E%3Crect width='1' height='1' x='2' y='1' fill='%23000' opacity='.5'/%3E%3Crect width='1' height='1' x='6' y='3' fill='%23000' opacity='.35'/%3E%3Crect width='1' height='1' x='1' y='7' fill='%23000' opacity='.45'/%3E%3Crect width='1' height='1' x='4' y='5' fill='%23000' opacity='.3'/%3E%3C/svg%3E\")",
});
atLegacy('::selection', {
    background: 'rgba(184, 64, 44, 0.22)',
    color: 'var(--ink)',
});
/* 壳的两块都在余晖之上（否则暖光会盖住内容）——原本列在这里的 `.desk-main`／`.desk-status` 已删（零产出者）。 */
atLegacy('.top,\n.railrow', {
    position: 'relative',
    zIndex: '1',
});
/* 字该落在哪：拍梗概、批注引文、Markdown 文档走墨笔衬线；
   元信息、按钮、表格读数走无衬线（等宽只在指纹与时刻这类机器读数上）。
   正文面的段正文（原本列在这里的 `.prose-text`）随 M4 迁到 `body/prose.css.ts`——
   类名换成编译期哈希后，这条字面量选择器再也匹配不上。 */
atLegacy('.prefs-text,\n.md-body', {
    fontFamily: 'var(--serif)',
});

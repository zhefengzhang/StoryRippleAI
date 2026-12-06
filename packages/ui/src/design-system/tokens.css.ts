/** 设计令牌＝全仓颜色与几何标尺的唯一真源（`tokens` 层）。
 *
 *  ## 为什么是「契约 + 一份全局主题」而不是一堆散落的 `style()`
 *  `createGlobalThemeContract()` 先声明**名字与结构**，再由 `createGlobalTheme(':root', …)` 填值。
 *  两件事各归各的：结构变＝编译期类型错；值变＝只改一处。样式件里通过 `tokens.color.ink` 这类
 *  符号引用（编译成 `var(--ink)`），CodeGraph 因此能连出「组件 ↔ 令牌」的静态边。
 *
 *  ## 源码写 sRGB、产物出 OKLCH（`toOklch()`）
 *  值是 `toOklch('#f1ece1')` 而不是 `'oklch(0.944 0.0156 86.43)'`：编辑器认得出这个色值
 *  （色块 + 拾色器），改颜色就是改那一处，不必先开换算器。产出仍是 OKLCH，往下派生
 *  （提亮／压暗／降饱和）在感知空间里算。转换与回程校验见 `./color.ts`。
 *
 *  为什么值是 OKLCH：L 是感知亮度、C 是感知彩度，调深一档只动 L，色相不漂。
 *  实测仓里 44 个颜色 sRGB → OKLCH → sRGB **逐通道误差 0**，所以这次换代不改任何一屏的观感。
 *
 *  ## 命名口径
 *  契约里的值就是**真实的 CSS 变量名**（`'--layer2'` 而不是 `layer2`）——`createGlobalThemeContract`
 *  认字符串值当变量名。这样 `tokens.color.layer2` 编出来就是 `var(--layer2)`，与老样式件（`legacy-unmigrated` 层）
 *  引用的名字**逐字相同**，两套系统共用同一批变量、不必改名。
 *
 *  ## 用法
 *  ```ts
 *  import { tokens } from '@ui/design-system/tokens.css';
 *  export const card = style({ background: tokens.color.layer, padding: tokens.space.s3 });
 *  ```
 *  限制：**这是全仓唯一写颜色字面量的地方**。别处出现 `#rrggbb`／`rgba(…)`／`oklch(…)` 都算错
 *  （老样式件里的那批随 M5 一起退出，不在此列）。
 */
import { createGlobalTheme, createGlobalThemeContract } from '@vanilla-extract/css';
import { toOklch } from '@ui/design-system/color';
import { tokens as tokensLayer } from '@ui/design-system/layers.css';

/** 契约：值＝真实 CSS 变量名（`--layer2` 这类数字后缀照原样，不做 camelCase→kebab 的机械转换）。 */
const contract = createGlobalThemeContract({
    color: {
        bg: '--bg',
        layer: '--layer',
        layer2: '--layer2',
        layer3: '--layer3',
        line: '--line',
        line2: '--line2',
        ink: '--ink',
        ink2: '--ink2',
        ink3: '--ink3',
        accent: '--accent',
        accentSoft: '--accent-soft',
        seal: '--seal',
        sealSoft: '--seal-soft',
        sealMark: '--seal-mark',
        sealLine: '--seal-line',
        on: '--on',
        amber: '--amber',
        dusk: '--dusk',
        violet: '--violet',
        wash: '--wash',
        wash2: '--wash2',
        glow: '--glow',
        glow2: '--glow2',
        shade: '--shade',
        grain: '--grain',
        info: '--info',
        ok: '--ok',
        warn: '--warn',
        todo: '--todo',
        park: '--park',
        field: '--field',
        tintOk: '--tint-ok',
        lineOk: '--line-ok',
        tintWarn: '--tint-warn',
        lineWarn: '--line-warn',
        tintTodo: '--tint-todo',
        lineTodo: '--line-todo',
        tintAccent: '--tint-accent',
        lineAccent: '--line-accent',
        focusRing: '--focus-ring',
        /** 伏笔三态的信号色（`shell-legacy-1.css` 里那三个原色：绿／黄／红）。 */
        goalOk: '--goal-ok',
        goalWarn: '--goal-warn',
        goalTodo: '--goal-todo',
        /** 别名令牌：旧平台散在几份逐字节件里的「同一件事第二个名字」·从 M5-5 起收进契约·
         *  值一律指向上面那个真名（不写第二份色值）。引用面已经很大（`noteRows`／`fetchFailure`／
         *  `bookPop`／`panelParts` 等屏件都在用），改名会改观感·所以保留名字、只把定义收拢到一处。 */
        surface: '--surface',
        surface2: '--surface-2',
        inkSoft: '--ink-soft',
        error: '--error',
        font: '--font',
    },
    /** 纸墨质感与阅读排版的几个系数（旧 `:root` 里的零散常量）。 */
    texture: {
        grainOp: '--grain-op',
        grainBlend: '--grain-blend',
        detSyn: '--detsyn',
    },
    font: {
        serif: '--serif',
        sans: '--sans',
        mono: '--mono',
    },
    space: {
        s1: '--s1',
        s2: '--s2',
        s3: '--s3',
        s4: '--s4',
        s5: '--s5',
    },
    radius: {
        r1: '--r1',
        r2: '--r2',
        r3: '--r3',
    },
    /** 不跟字号档位的微件标尺（外壳、顶栏、右栏一律这一组）。 */
    size: {
        topbarH: '--topbar-h',
        radius: '--radius',
        gap: '--gap',
    },
});

/** 主题值。 */
createGlobalTheme(':root', contract, {
    '@layer': tokensLayer,
    color: {
        bg: toOklch('#f1ece1'),
        layer: toOklch('#ece6da'),
        layer2: toOklch('#e6dfd1'),
        layer3: toOklch('#ded5c6'),
        line: toOklch('#3a3228', 0.16),
        line2: toOklch('#3a3228', 0.3),
        ink: toOklch('#2a251f'),
        ink2: toOklch('#524a40'),
        ink3: toOklch('#6f6656'),
        accent: toOklch('#7a4f80'),
        accentSoft: toOklch('#b8402c', 0.09),
        seal: toOklch('#b8402c'),
        sealSoft: toOklch('#b8402c', 0.1),
        sealMark: toOklch('#b8402c', 0.17),
        sealLine: toOklch('#b8402c', 0.55),
        on: toOklch('#faf6ee'),
        amber: toOklch('#8f5a1e'),
        dusk: toOklch('#e0a35a'),
        violet: toOklch('#6b5a93'),
        wash: toOklch('#2a251f', 0.05),
        wash2: toOklch('#2a251f', 0.09),
        glow: toOklch('#e2984a', 0.2),
        glow2: toOklch('#96608c', 0.1),
        shade: toOklch('#3c3020', 0.18),
        grain: toOklch('#3a3226'),
        info: toOklch('#3f6285'),
        ok: toOklch('#37704c'),
        warn: toOklch('#96651c'),
        todo: toOklch('#a8433a'),
        park: toOklch('#7c7367'),
        field: toOklch('#faf6ee'),
        tintOk: toOklch('#37704c', 0.12),
        lineOk: toOklch('#37704c', 0.42),
        tintWarn: toOklch('#96651c', 0.13),
        lineWarn: toOklch('#96651c', 0.42),
        tintTodo: toOklch('#a8433a', 0.1),
        lineTodo: toOklch('#a8433a', 0.42),
        tintAccent: toOklch('#7a4f80', 0.12),
        lineAccent: toOklch('#7a4f80', 0.42),
        focusRing: toOklch('#7a4f80', 0.22),
        goalOk: toOklch('#7fd6a4'),
        goalWarn: toOklch('#f0c37a'),
        goalTodo: toOklch('#f2a1a1'),
        // 别名：指向上面的真名·不写第二份值（改一个色只改那一处）。
        surface: 'var(--layer)',
        surface2: 'var(--layer2)',
        inkSoft: 'var(--ink2)',
        error: 'var(--todo)',
        font: 'var(--sans)',
    },
    texture: {
        grainOp: '.035',
        grainBlend: 'multiply',
        detSyn: '1.3',
    },
    font: {
        // 字体栈里的引号用双引号：里面含单引号字族名时不必转义（eslint 的 singlequote 只管代码字符串字面量）。
        serif: '"Songti SC", "Source Han Serif SC", "Noto Serif SC", "SimSun", Georgia, "Times New Roman", serif',
        sans: '"Segoe UI", "Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif',
        mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    },
    space: {
        s1: '4px',
        s2: '8px',
        s3: '12px',
        s4: '16px',
        s5: '24px',
    },
    radius: {
        r1: '4px',
        r2: '7px',
        r3: '11px',
    },
    size: {
        topbarH: '66px',
        radius: '2px',
        gap: '12px',
    },
});

/** 令牌的读取面（样式件只用这一份，不碰 `contract` 本身）。 */
export const tokens = contract;

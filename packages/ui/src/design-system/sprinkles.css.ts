/** 受限原子工具（`utilities` 层）：只放**跨组件复用、且不带语义**的那几条排版原子。
 *
 *  ## 为什么不是又一个 Tailwind
 *  这里只允许「布局位置」这一类**不会让人猜语义**的原子：怎么排、排多开、对齐哪边。
 *  颜色、字号、圆角一律走 `tokens.*` 与组件自己的 `style()`——那三样一旦做成原子，
 *  同一个视觉决定就会散成十几处 `className`，改主题时找不到真源。
 *
 *  ## 为什么用 `@vanilla-extract/sprinkles` 而不是手写一堆 `style()`
 *  它把「属性 → 取值」收成一张受约束的表：想写 `gap: '13px'` 会**编译期报错**，只有表里那几档可选。
 *  这正是「受限」的意思——原子工具最容易失控的地方就是取值无限膨胀。
 *
 *  ## 用法
 *  ```ts
 *  import { atoms } from '@ui/design-system/sprinkles.css';
 *  const bar = atoms({ display: 'flex', gap: 's2', alignItems: 'center' });
 *  ```
 *  限制：**只写布局**。要颜色／字号／边框，回组件自己的 `style()`。
 */
import { createSprinkles, defineProperties } from '@vanilla-extract/sprinkles';
import { tokens } from '@ui/design-system/tokens.css';
import { utilities as utilitiesLayer } from '@ui/design-system/layers.css';

const spacing = {
    none: '0',
    s1: tokens.space.s1,
    s2: tokens.space.s2,
    s3: tokens.space.s3,
    s4: tokens.space.s4,
    s5: tokens.space.s5,
} as const;

const layout = defineProperties({
    '@layer': utilitiesLayer,
    properties: {
        display: ['none', 'block', 'flex', 'inline-flex', 'grid'],
        flexDirection: ['row', 'column'],
        flexWrap: ['nowrap', 'wrap'],
        alignItems: ['stretch', 'flex-start', 'center', 'flex-end', 'baseline'],
        justifyContent: ['flex-start', 'center', 'flex-end', 'space-between'],
        gap: spacing,
        padding: spacing,
        paddingTop: spacing,
        paddingBottom: spacing,
        paddingLeft: spacing,
        paddingRight: spacing,
        marginTop: spacing,
        marginLeft: spacing,
        minWidth: ['0'],
        minHeight: ['0'],
        overflow: ['visible', 'auto', 'hidden'],
    },
    shorthands: {
        paddingX: ['paddingLeft', 'paddingRight'],
        paddingY: ['paddingTop', 'paddingBottom'],
    },
});

/** 原子工具的读取面。 */
export const atoms = createSprinkles(layout);

/** 原子工具接受的属性集（组件侧要转发参数时用它取类型）。 */
export type Atoms = Parameters<typeof atoms>[0];

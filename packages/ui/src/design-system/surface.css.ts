/** 屏的内容根与外壳的三种表面契约（`surface` 层）。
 *
 *  ## 三种表面，用 `data-fs-scope` 属性表达
 *  - `content`：**屏内容根**（`#body`、文档抽屉 `#det`）。字号档在这里生效：`--fs-scale` 从 `--fsstep` 求值。
 *    **每个作用域边界重新求值**，所以内容区里再嵌套一层内容容器不会叠乘（CSS 变量继承的是计算值）。
 *  - `fixed`：**固定岛**——内容区里刻意不跟字号的那一块（阅读页 `.rd-page` 自带字号三档）。
 *  - 外壳（顶栏／左栏／右栏／底栏／屏头）**什么都不挂**，`--fs-scale` 保持 `:root` 的 1。
 *
 *  ## 为什么是属性而不是导出的类名
 *  内容根有两处：`#body` 由壳在 `ui.ts` 里现建，`#det` 写死在 `index.html` 里。后者拿不到编译期
 *  生成的 hash 类名——只能靠属性选择器。所以契约就定成属性，TS 侧用 `Surface.content` 拿值
 *  （不是裸字符串），静态 HTML 侧写 `data-fs-scope="content"`，两边同一个词。
 *
 *  ## 为什么用 `container-type` 给内容根
 *  内容区里的浮层要按「内容区有多宽」而不是「窗口有多宽」定位（抽屉打开时右栏让位、正文变窄的情形）。
 *  `container-type: inline-size` 是唯一的开启方式。**风险已排除**：Chrome 158 实测
 *  `container-type: inline-size` 的容器**不捕获** `position: fixed` 后代（fixed 子元素仍相对视口 `{10,10}`；
 *  同组 `contain: layout` 阳性对照被捕获到 `{410,390}`）。现有 21 处 fixed 弹层一处都不用改。
 *  **只加 `container-type`、不要顺带加 `contain`**——后者会真的捕获 fixed。
 *
 *  ## 与老样式的关系
 *  这一份接管 `fontScale.css` 里原来那三条作用域开关（`legacy-unmigrated` 层里的同名规则被 `surface` 层压过，
 *  已从那件里删掉，不留两份）。`--fs1…--fs6` 与语义标尺仍在 `fontScale.css`，随 M5 一起迁进来。
 */
import { globalStyle } from '@vanilla-extract/css';
import { surface as surfaceLayer } from '@ui/design-system/layers.css';

/** 三种表面的属性值（DOM 侧写 `dataset.fsScope = Surface.content`，不写裸字符串）。 */
export const Surface = {
    content: 'content',
    fixed: 'fixed',
} as const;

/** `data-fs-scope` 的属性名（与上面三个值配对使用）。 */
export const fsScopeAttr = 'data-fs-scope';

/** 出厂值：`--fsstep` 与 `--fs-scale` 都是 1（脚本起来前就是正确值，不会有一帧跳字）。 */
globalStyle(':root', {
    '@layer': {
        [surfaceLayer]: {
            vars: {
                '--fsstep': '1',
                '--fs-scale': '1',
            },
        },
    },
});

/** 内容根：字号档在此求值一次；同时是容器查询的参照框。 */
globalStyle(`[${fsScopeAttr}='${Surface.content}']`, {
    '@layer': {
        [surfaceLayer]: {
            vars: {
                '--fs-scale': 'var(--fsstep, 1)',
            },
            containerType: 'inline-size',
        },
    },
});

/** 固定岛：字号钉回 1（内容区里的例外块）。 */
globalStyle(`[${fsScopeAttr}='${Surface.fixed}']`, {
    '@layer': {
        [surfaceLayer]: {
            vars: {
                '--fs-scale': '1',
            },
        },
    },
});

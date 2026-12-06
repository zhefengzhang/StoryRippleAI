/** 台面那一列的滚动宿主与两处小控件（`components` 层）——M6-2·B 段从旧层搬出来的三个单一归属族。
 *
 *  ## 搬的是什么
 *  - `.dscroll`＝台面列表的滚动宿主（旧 `legacy-fine-print.css.ts` 里**写了两遍**·后者压前者·
 *    所以生效值是 `flex:1 1 auto` 那一版还是 `flex:1` 那一版？实测按产物先后取**后者**：
 *    `flex:1／minHeight:0／overflow:auto`；前者多出的 `position/zIndex/background` 被后面那条
 *    没写到的属性继续生效（CSS 是逐属性覆盖·不是整条覆盖）·所以这里合成一份＝两者并集按后覆盖。
 *  - `.dpen`＝剧情面卡上那枚「改这一项」的小笔钮（挂法 `class="act dpen"`·与共用类 `.act` 同挂）。
 *  - `.ctxbar`＝文档编辑抽屉顶部那条上下文行（`desk/deskEditSheet.ts`）。
 *
 *  ## 为什么这一族可以搬、别的不行
 *  判据是实盘的（`tmp/m5/ownership.mts`）：条目只落在**一份**过渡件里、挂点只在**一个**功能域——
 *  同层没有别的规则压它或被它压，所以「按生效值合成一份」不会改变胜负。
 *  反过来 `act`/`kv`/`stbtn` 那些散在 4～6 份过渡件、跨 2～6 个域的族，胜负靠同层先后＋特异性，
 *  搬走就要连带搬压它的规则，成本高（见 `docs/ui-rebuild-m6-plan.md` §5）。
 *
 *  限制：`.dpen` 压的是共用类 `.act`（不换）·所以这里用「符号＋共用类字面量」接着写。 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 台面列表的滚动宿主（旧 `.dscroll`·两条同名规则按产物先后合成）。 */
export const faceScroll = style({
    '@layer': {
        [componentsLayer]: {
            flex: '1',
            minHeight: '0',
            overflow: 'auto',
            position: 'relative',
            zIndex: '0',
            background: 'var(--bg)',
        },
    },
});

/** 卡上那枚小笔钮（旧 `.dpen`·与共用类 `.act` 同挂）。
 *  〔不能照搬旧声明〕旧的 `.dpen` 与 `.act` 同在旧层·按产物先后叠出生效值：`.act` 在后·
 *  所以 `padding:4px 10px`／`border`／`font-size`／`color`／`background` 这几项**生效的是 `.act` 那一套**·
 *  不是 `.dpen` 写的 `1px 4px`。搬到 `components` 层后本件会压过旧层的 `.act`·照搬就把钮改小了
 *  （实测 desk 面因此差 1.1%）。所以这里只留不冲突的项：`width`／`opacity`／`lineHeight`·
 *  共有项交给 `.act`。hover 同理：只留 `opacity`·`borderColor`／`color` 由 `.act:hover` 给。 */
/** 卡上那枚小笔钮（旧 `.dpen`·与共用类 `.act` 同挂）。
 *  〔不能照搬旧声明·已实测〕旧的 `.dpen` 写的是 `fontSize: 10px`·但它在旧层里被更后的规则盖掉·
 *  盘上生效值是 `font-size: 12px`（来自 `.act` 的 `var(--fs1)`）＋`line-height: 16.8px`·钮高 20.8px。
 *  本件挂在 `components` 层·会压过旧层的 `.act`·照搬 `10px` 就把钮改到 18px（实测 desk 面因此差 1.1%）。
 *  所以这里**不写 fontSize**·让 `.act` 那一套接着给；`padding`／`width`／`opacity`／`lineHeight` 在旧版
 *  本就是 `.dpen` 胜·照旧写。hover 的 `borderColor`／`color` 同理由 `.act:hover` 给。 */
export const penBtn = style({
    '@layer': {
        [componentsLayer]: {
            opacity: '.45',
            width: '22px',
            padding: '1px 4px',
            lineHeight: '1.4',
        },
    },
    selectors: {
        '&:hover': {
            opacity: '1',
        },
    },
});

/** 文档编辑抽屉顶部那条上下文行（旧 `.ctxbar`）。 */
export const ctxBar = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: 'var(--s2)',
            alignItems: 'center',
            padding: 'var(--s2) var(--s4)',
            borderBottom: '1px solid var(--line)',
            fontSize: 'var(--fs1)',
            color: 'var(--ink3)',
            flexWrap: 'wrap',
        },
    },
});

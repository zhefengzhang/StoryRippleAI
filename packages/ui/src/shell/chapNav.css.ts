/** 左栏章表下面那枚「下一处未结」钮（`components` 层）——M5-4 换符号：旧 `.jump`（1 条·在 `styles/shell-sess-mgr.css.ts`）。
 *
 *  ## 这一刀顺手解掉一个同名撞车
 *  旧层 `.jump` 是这枚钮的布局（上间距＋通栏＋左对齐）；而台面 `desk/deskSelect.ts` 的 `flashRow`
 *  也往行上贴 `jump` 作**落点动画的状态短名**（`&.jump { animation: jumpmark … }` 已写在
 *  `deskBeats.css.ts`／`deskProse.css.ts` 里）。两者同名不同用·全靠特异性区分·是个隐雷。
 *  这一刀把钮那一族换成符号后·`jump` 这个字面量只剩「状态短名」一种含义。
 *
 *  ## 按生效值合成
 *  实测（1440 资产面）生效值＝`margin-top:12px`（`--s3`）、`width:100%`、`text-align:left`·与声明一致·
 *  没有别的层压它。钮的基础外观由同元素上的共用类 `.act` 给（`.act` 按口径不换·在字面量账的 sharedWidget 里）·
 *  所以挂法写成「`.act` 字面量＋符号」。 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 「下一处未结」那一枚（旧 `.jump`·DOM 上是 `#jumpnext`·id 不换）。 */
export const jumpNext = style({
    '@layer': {
        [componentsLayer]: {
            marginTop: 'var(--s3)',
            width: '100%',
            textAlign: 'left',
        },
    },
});

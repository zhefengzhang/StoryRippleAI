/** 资产卡抽屉自己的那一处档面微调（`components` 层）。
 *  前身是 `styles/assetsCard.css.ts` 里的 `#acbody > .md {padding-top:12px}`：卡面正文顶上留一口气，
 *  第一张事实条不贴着卡头那条线。
 *  为什么要连层一起搬：档面容器已换符号进 `components` 层（`docSheet` 给了 `padding: var(--s4)`），
 *  旧层那条按「层内先后」赢过本体的做法当场失效——**层序高于特异性**（见 `AGENTS.md`），
 *  只换类名不换层，这 12px 就丢了。`#acbody` 是宿主 id、不换。 */
import { globalStyle } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';
import { docSheet } from '@ui/design-system/docSheet.css';

globalStyle('#acbody > ' + docSheet, {
    '@layer': { [componentsLayer]: { paddingTop: '12px' } },
});

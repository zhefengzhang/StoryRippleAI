/** 虚拟列表的上下占位块（`components` 层）——共用件，产出者是 `common/virtualList.ts`。
 *
 *  M5-4 从 `styles/library.css.ts` 搬出来（那一件里其余规则是死规则·已删·见计划 §5）。
 *  只有一条：占位块不能被 flex 压缩到 0，否则窗口位置算错（旧平台实测踩过）。 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

export const pad = style({
    '@layer': { [componentsLayer]: { flex: '0 0 auto' } },
});

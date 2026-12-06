/** 右栏拖动中的那一态（`components` 层）——M6-2·B 段从旧层搬出。
 *
 *  单一归属判据（`tmp/m5/ownership.mts`）：条目只在一份过渡件、挂点只在 `shell/railResize.ts`
 *  （走 `draggingClass:` 这个配置字段·由 `spatial/resizeHandle.ts` 在拖动期间贴到宿主上）。
 *  拖动期把过渡关掉：否则每帧都在跑 `.25s` 的颜色过渡·手感像滞后。 */
import { globalStyle } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 拖动中标在 `body` 上的类名（配置字段递给通用拖动骨架·名字仍要全局可查·不换哈希）。
 *  这里保持字面量并写清真源在这一处：`railResize` 与 `resizeHandle` 都从这一份取。 */
export const draggingClass = 'ar-resizing';

globalStyle(`body.${draggingClass}`, {
    '@layer': {
        [componentsLayer]: {
            cursor: 'ew-resize',
            userSelect: 'none',
        },
    },
});

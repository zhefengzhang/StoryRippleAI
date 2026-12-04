/** 旧外壳基础 CSS（旧平台 `tools/platform_page.py` 里的样式串）拆成的两件之一——逐字节移植。
 *  这一段＝外壳的窄档自适应（几处 `@media`）。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */

/** 旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件——这一段装的是**抽屉里的取值格（说话人／说给谁／怎么说／台词）与梗概字号乘子**。
 *  由 `shell-legacy-2.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

atLegacy('.det .line .dlgval', {
    cursor: 'pointer',
    borderBottom: '1px dashed transparent',
});
atLegacy('.det .line .dlgval:hover', {
    borderBottomColor: 'var(--line2)',
});
atLegacy('.det .line .dlgpen', {
    opacity: '0',
    marginLeft: '2px',
    padding: '0 5px',
    fontSize: 'var(--fs1)',
});
atLegacy('.det .line:hover .dlgpen', {
    opacity: '1',
});
/* 详情面板的梗概那一格：默认比全局字号大 30%（--detsyn 乘子·面板里 A−/A＋ 调它·档位落 ncp:detsyn） */
atLegacy('.det .kv-syn>span', {
    fontSize: 'calc(var(--fs2)*var(--detsyn,1.3))',
    lineHeight: '1.75',
});
atLegacy('.det .kv-syn .inl', {
    fontSize: 'calc(var(--fs2)*var(--detsyn,1.3))',
    lineHeight: '1.6',
});

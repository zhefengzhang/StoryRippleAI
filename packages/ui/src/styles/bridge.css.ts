/** M5 从 `styles/bridge.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-unmigrated` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/** 过渡桥＝旧骨架已就位、屏内内容还没逐屏照旧 DOM 重画（S3–S7）时的少量规则。
 *  每对照完一屏就把对应的规则摘掉（进度见 `tmp/新平台UI对齐迁移-处理计划.md` §6.2）。
 *  只写旧样式没覆盖、又不让平台暂时用不了的部分。 */
/* 旧版把选章只放在工作台章条（`legacy-1.css:95`／`legacy-2.css:16` 把左栏章表在 desk 与非 desk 屏都收掉）。
   S3 给工作台补上章条、S5 给创作流程补上章条之前，各屏自己那份选章控件先留着——不然中途换不了章。 */
/* 屏内容器：旧样式给 `#body` 定了滚动与内边距，但新平台各屏自己带 `.panel` 卡片，
   过渡期让 `#body` 只做一层容器，不再各屏自己套一份外边距。 */
atLegacy('#body > .panel', {
    border: '0',
    background: 'transparent',
});

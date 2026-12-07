/** M5 从 `styles/shellChrome.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `globals` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass, hostId } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

/* 壳层 chrome 的紧凑档（新平台自己写的覆盖件·排在 `base.css` 之后、各屏功能件之前）。
   口径：只重定「已经存在的选择器」的尺寸与字号·不改结构、不新造类名；逐字节移植件
   （`shell-legacy-*.css`／`legacy-*.css`／`ink.css`）一个字节不动，同名选择器靠拼接顺序在这里覆盖。
   为什么单独一件：`base.css` 已到样式件软上限（600 行），壳层覆盖再往里塞就一路涨警告。 */
/* 顶栏那一行压矮（负责人 2026-11-29 定：品牌副题不用显示·顶栏与台面几条带都算低价值区·不该吃正文空间）。
   副题（`novel-creator · studio v1`）直接收掉：版本与屏名在屏头与底栏读数里都有·不靠它说事；
   窄档本来就在收（`legacy-1.css:15`），现在不分宽窄都收。顶栏高走 `--topbar-h`
   （由 `shell/topBarHeight.ts` 量真高写回）·抽屉与设置面板起点跟着走·不在这里写第二个数。 */
atLegacy(`#${hostId.brandSub}`, {
    display: 'none',
});

atLegacy(`.${hostClass.top}`, {
    padding: '6px 20px',
    gap: '14px',
});

atLegacy(`.${hostClass.brand} .${hostClass.mark}`, {
    width: '26px',
    height: '26px',
    fontSize: '14px',
});

atLegacy(`.${hostClass.brand} b`, {
    fontSize: 'var(--fs3)',
});

atLegacy(`.${hostClass.tabs} .tab`, {
    padding: '4px 11px',
});

atLegacy(`#${hostId.tools} .act`, {
    height: '24px',
});

/* `#tools .uictl` 与 `#tools .uictl .act` 已随 M5-4 迁进 `design-system/displayCtl.css.ts`：
   它们得跟已换符号的 `.uictl` 同层·否则会被层序打废。 */

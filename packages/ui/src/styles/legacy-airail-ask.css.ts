/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**右侧 AI 栏的交给会话：序号浮层、回执提醒、处理区、会话清单与绑定**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { createGlobalVar } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 序号详情浮层（旧 `.ar-qpop` 及 `[hidden]`）已随 M5-4 换符号迁进 `shell/quoteChip.css.ts`（`chipPop`）。 */
atLegacy('.aq-h', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '6px',
    flexWrap: 'wrap',
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
});
atLegacy('.aq-h b', {
    fontFamily: 'var(--mono)',
    color: 'var(--accent)',
    fontSize: 'var(--fs2)',
});
atLegacy('.aq-h em', {
    marginLeft: 'auto',
    fontStyle: 'normal',
    fontSize: '10px',
    padding: '1px 6px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    color: 'var(--ink3)',
    whiteSpace: 'nowrap',
});
atLegacy('.aq-q', {
    margin: '7px 0 5px',
    padding: '4px 8px',
    borderLeft: '2px solid var(--accent)',
    background: 'var(--layer3)',
    fontSize: 'var(--fs2)',
    lineHeight: '1.7',
    color: 'var(--ink2)',
    maxHeight: '96px',
    overflow: 'auto',
});
atLegacy('.aq-c', {
    fontSize: 'var(--fs2)',
    lineHeight: '1.75',
    color: 'var(--ink)',
    whiteSpace: 'pre-wrap',
    maxHeight: '150px',
    overflow: 'auto',
});
atLegacy('.aq-t', {
    marginTop: '6px',
    fontSize: '10px',
    color: 'var(--ink3)',
});
/* 旧「AI 回执提醒」（左上角一条条弹、带批注序号跳转）整族已删：`.ai-flash`、`.ai-flash-i`（含 `:hover`／
   `:focus-visible`／`b`／`> span`）、`.ai-flash-ids`、`.ai-flash-id`（含 `:hover`／`:focus-visible`）——
   按挂法搜（含 `apps/`）与页面实测都是 0；新平台里 AI 回执现在落在右栏与会话面，不再左上角弹。 */
atLegacy('.stale', {
    fontSize: 'var(--fs1)',
    color: 'var(--warn)',
    margin: '4px 0',
});
/* 「交给 AI」处理区：`--aiang` 这个全局变量**定义留在本件**（屏件 `shell/aiRail.css.ts` 里那圈
   conic 描边按名字引用它）；样式本体（`.ar-ai` 及 `::before`）已迁进屏件。 */
createGlobalVar('--aiang', { syntax: '<angle>', inherits: false, initialValue: '0deg' });
/* 旧栏「交给 AI」那一块（`.ar-ai` 与 `::before` 的 conic 描边）已随 M5-4 换符号迁进
   `shell/aiRail.css.ts`（`aiBlock`）：屏件按叠完的生效值写（`background:transparent`＋`border-top`
   取 `ink-rail` 在后头压过的值·不是本件的 `var(--layer2)`）。`globalKeyframes('aiang')` 保留。 */
/* `.ar-ai.wait::before` 已删（`wait` 零产出者、页面实测 0；`.ar-ai` 本身命中 1·保留）。 */
globalKeyframes('aiang', {
    to: {
        vars: {
            '--aiang': '360deg',
        },
    },
});
/* 旧栏里「交给谁」那一行（`.ar-sess` 及 `select`／`select:disabled`／`.act`）已删：零产出者、页面实测 0——
   会话绑定现在在 `shell/railSettings.ts` 与 `shell/aiRail.ts` 里、用另一套类名。
   本件剩下的标题行（`.ar-ai-h` 及 `b`）、刷新钮（`.ar-sf` 及 `svg`／`:hover`／`.on`／`.on svg`）、
   动作排（`.ar-acts`）与提示行（`.ar-hint`）已随 M5-4 换符号迁进 `shell/aiRail.css.ts`；
   `globalKeyframes('ar-spin')` 保留（屏件里按名字引用）。 */
globalKeyframes('ar-spin', {
    to: {
        transform: 'rotate(360deg)',
    },
});

atLegacy('.chip.new', {
    borderStyle: 'dashed',
    color: 'var(--accent)',
});

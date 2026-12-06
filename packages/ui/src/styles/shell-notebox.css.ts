/** 旧平台「划词批注框」那一族（旧 `tools/web/20-prose.js` 的 `NOTEBOX`·逐字节搬进来的过渡件）。
 *  使用时机：M5-4 换符号过程中·本件已清空——所有规则都迁进 `common/noteBox.css.ts`。
 *  限制：件留着（占位·不删文件）·`styles/legacy.ts` 那份 barrel 仍按原顺序引它·清空不影响层内先后。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* 划词批注框（旧 `.notebox` 及 `.nb-tag`／`.nb-quote`／`.nb-bind`／`textarea.inl` 及 `:focus`／
   `.nb-foot`／`.nb-keys`）已随 M5-4 换符号迁进 `common/noteBox.css.ts`：那一份按产物先后把
   `ink-rail`（纸上浮纸那一档：`--layer` 底、`--line2` 框、圆角 3px、`--shade` 阴影）与
   `ink-paper`（`.nb-quote` 的衬线字体）压过来的值合成一条写。产出者只有 `common/selectionNotePop.ts`。
   注：`.inl` 与框里那两枚 `.act` 钮是跨屏共用类·按口径不换。 */
void atLegacy;

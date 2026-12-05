/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**右侧 AI 栏里的批注行：状态标记、改后对照、方案与回复、各类引用**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 旧 AI 栏里的批注计数胶囊（`.ar-cnt` 及其 `hold`／`done`／`proc`／`todo`／`on` 那一组共 9 条）与批注行容器
   `.ar-list` 已删：全仓零产出者（按挂法搜与全仓字符串两种口径）·新平台的 AI 栏在 `shell/aiRail.ts`·不用这一套。 */
atLegacy('.ar-hint', {
    '@media': {
        '(max-height:640px)': {
            display: 'none',
        },
    },
});
atLegacy('#ar-in', {
    '@media': {
        '(max-height:640px)': {
            height: '46px',
        },
    },
});
/* 旧 AI 栏里的批注分组标题（`.ar-grp`）与批注行（`.nitem` 含 `hold`／`livehit`／`.act.rst`）已删：零产出者。 */
/* 旧 AI 栏里那一叠批注行内部结构（`ni-h`／`ni-id`／`ni-loc`／`ni-q`／`ni-c`／`ni-lab`／`ni-rec`／`ni-tog`／
   `ni-rc` 及其 `b`／`span`／`me`／`empty`／`em`／`ni-look`／`ni-after`／`ni-af-h`／`ni-af-t` 及其 `del`／`ins`／
   `ni-af-f` 一族／`ni-rr`／`ni-st`／`ni-acts`）共 24 条已删：全仓零产出者——新平台的批注行在批注屏
   （`notes/notesPanel.ts` 与 `common/noteRows.ts`）里画、用的是 `note-*` 那一套。 */
/* 会话引用（发送前排队）：默认只露批注序号，引文／正文悬浮或点开才看 */
atLegacy('.ar-quotes', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '4px',
    margin: '0 0 6px',
});
atLegacy('.ar-quotes:empty', {
    display: 'none',
});
atLegacy('.ar-q', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '2px',
    padding: '1px 3px 1px 4px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'var(--layer3)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink2)',
});
atLegacy('.ar-q b', {
    flex: 'none',
    fontFamily: 'var(--mono)',
    fontWeight: '600',
    color: 'var(--accent)',
    padding: '1px 4px',
    borderRadius: '999px',
    cursor: 'pointer',
    transition: 'background .12s',
});
atLegacy('.ar-q b:hover,.ar-q b.on', {
    background: 'var(--accent-soft)',
});
atLegacy('.ar-q b:focus-visible', {
    outline: '1px solid var(--accent)',
    outlineOffset: '1px',
});
atLegacy('.ar-q button', {
    flex: 'none',
    border: '0',
    background: 'transparent',
    padding: '0 3px',
    color: 'var(--ink3)',
    font: 'inherit',
    fontSize: '12px',
    lineHeight: '1',
    cursor: 'pointer',
});
atLegacy('.ar-q button:hover', {
    color: 'var(--ink)',
});
/* 「清空引用」（`.ar-qclr` 两条）与内容引用那一型（`.ar-q.atq` 三条）已删：全仓零产出者——
   `shell/quoteChip.ts` 只画 `.ar-q` 一种芯片，没有「多于一条时清空」与「内容引用」两种形态。 */

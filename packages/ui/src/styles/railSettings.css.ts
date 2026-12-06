/** M5 从 `styles/railSettings.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/** 右栏设置钮与弹出面板＝`shell/railSettings.ts` 的样子（新规则·不进逐字节移植件）。
 *  限制：令牌只用 `tokens.css` 已声明的 `var()`·不新写十六进制色；面板封顶 `380×520`（口径见 ts 头注）。 */
/* 右栏设置钮与面板那一族（旧 `.ar-set`／`.ar-setpop`／`.ar-set-top`／`.ar-set-h`／`.ar-set-note`／
   `.ar-set-grp*`／`.ar-set-row*`／`.ar-set-role`／`.ar-set-n`／`.ar-set-sid`／`.ar-set-cur`／`.ar-set-empty`／
   `.ar-set-ghost`／`.ar-set-scan-btn`）已随 M5-4 换符号整体迁进 `shell/railSettings.css.ts`。
   本件头注原本就写明这些是「新规则·不进逐字节移植件」·所以上层没有别的件在压它们·
   整族换层不改变胜负（与 `.bi-acts`／`.bi-ai` 那种靠特异性互压的闭环不同）。
   本件剩下的 `#ar-chat .ch-empty`、`.ar-quotes`、`#airail` 属别的族·仍留这里。 */

/* 对话流空态（上位后这一栏只剩对话·空态是它的第一屏）：
   旧规则是四行各自居中、断行零碎（`legacy-2.css:182`），窄栏里会甩出孤字。
   改成左对齐的一则引导：一句主句（衬线）＋几条小注，用行距与缩进分节奏。
   只改这一处的读感，不动消息气泡与引用芯片那几条（那几条要跟旧侧像素对齐）。 */
atLegacy('#ar-chat .ch-empty', {
    textAlign: 'left',
    padding: '16px 14px 18px',
    borderLeft: '2px solid var(--line)',
    margin: '6px 2px 0',
});

atLegacy('#ar-chat .ch-empty b', {
    display: 'block',
    fontFamily: 'var(--serif)',
    fontWeight: '400',
    fontSize: 'var(--fs2)',
    color: 'var(--ink2)',
    letterSpacing: '0.04em',
    marginBottom: '8px',
});

atLegacy('#ar-chat .ch-empty span', {
    display: 'block',
    fontSize: 'var(--fs1)',
    lineHeight: '1.85',
    color: 'var(--ink3)',
    paddingLeft: '10px',
    textIndent: '-10px',
});

atLegacy('#ar-chat .ch-empty > b + span', {
    marginBottom: '12px',
});

/* 引用芯片行封顶内滚（负责人 2026-11-29 定：底部那块不该自己变高·要能露出更多正文行）。
   为什么：芯片只往横向排（`legacy-1.css:224` 的 `flex-wrap:wrap`），引用一多「交给」那一块就一行一行长高，
   把右栏内容顶得比它自己那一格还高——整页被撑出可滚·正文面底下露出一条空白（拖一下栏宽芯片重新排、空白就没了）。
   现在：芯片多到三行就自己滚（横滚条本局不显·`legacy-1.css:22`），输入块不再长高；
   台面那一格跟着窗口高·正文面因此能多露几行。`overflow:hidden` 是兜底：栏里任何东西都不再能把版面撑高
   （芯片详情浮层 `.ar-qpop` 与设置面板 `.ar-setpop` 都是 `position:fixed`·挂 body·不受这一条影响）。
   2026-11-29 再收两档（负责人定：这一区还要更矮·再窄一半）：胶囊改小（尺寸在 `quoteChip.css`）＋封顶收到 48px，
   胶囊收小后大约两行——再多就自己滞。
   这一族芯片详情层只由点开（不再悬浮出），滞条就得看得见——不然多出来的引用没任何提示（负责人 2026-11-29 定）。
   样式照右栏设置面板会话那一串的先例（上面 `.ar-set-grp.sessions .ar-set-grp-b` 那三条）：
   6px 细条、`--line2` 圆角滞块、轨道透不占位；全局那条「不出滞条」（`legacy-1.css:22-23`）在这一格上摸回。
   只走 webkit 那三条（与会话那一串同一个写法）＋`scrollbar-width: auto` 把全局那条 `*{scrollbar-width:none}` 摸回来：
   Chrome 158 实测（`tmp/sb-test.mjs`）——不摸回来 webkit 三条完全不生效（占宽 0）；
   写 `thin` 会被 Chrome 换成自家细条（占 10px、圆角不生效）；`auto` 才是那条 6px 圆角条。
   `scrollbar-gutter: stable` 让没溢出时也不串位。 */
atLegacy('.ar-quotes', {
    maxHeight: 'min(48px, 8vh)',
    overflowY: 'auto',
    alignContent: 'flex-start',
    gap: '3px',
    paddingRight: '2px',
    scrollbarWidth: 'auto',
    scrollbarGutter: 'stable',
});

atLegacy('.ar-quotes::-webkit-scrollbar', {
    width: '6px',
    display: 'block',
});

atLegacy('.ar-quotes::-webkit-scrollbar-track', {
    background: 'transparent',
});

atLegacy('.ar-quotes::-webkit-scrollbar-thumb', {
    background: 'var(--line2)',
    borderRadius: '99px',
});

atLegacy('.ar-quotes::-webkit-scrollbar-thumb:hover', {
    background: 'var(--ink3)',
});

atLegacy('#airail', {
    overflow: 'hidden',
});

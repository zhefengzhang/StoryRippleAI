/** M5 从 `styles/desk.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-unmigrated` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });
}

/* 工作台三面（骨架／剧情／正文）的「点中」态。
   口径：朱印只落在你现在看的那一处（`tokens.css` 头注）——点一下卡或行就把这一条标出来，
        键盘走到哪一条也标同一处；跳转落点闪一下就自己退掉，不留在屏上。
   层叠：`legacy-*.css` 与 `ink.css` 是逐字节移植件（台账 §8 第 9 条·一个字节都不动），
        这一件在拼接表里排在它们最后，同名选择器以这里为准。 */
/* 可点卡／行的那一组交互态（旧 `.bitem` 与 `.pv-row` 同组写的六条：可点、悬停、选中、键盘焦点、
   跳转落点、加 reduced-motion 那条）已随 M5-4 换符号拆到两个屏件：
   卡侧 `desk/deskBeats.css.ts`（`beatCard`／`fillCard`）·行侧 `desk/deskProse.css.ts`（`paraRow`）。
   `globalKeyframes('jumpmark')` 留在本件（两个屏件都按名字引用它）。 */

globalKeyframes('jumpmark', {
    '0%': {
        outline: '2px solid var(--seal)',
        outlineOffset: '-2px',
        backgroundColor: 'var(--seal-soft)',
    },
    '55%': {
        outlineColor: 'var(--seal-line)',
    },
    '100%': {
        outline: '2px solid transparent',
        outlineOffset: '6px',
        backgroundColor: 'transparent',
    },
});

/* 卡上那一枚验收钮的墨绿（旧 `.bitem .bi-acts .act.on`）已补回 `desk/deskBeats.css.ts`：
   `.bitem` 换符号后本条按字面量写、在页面上命不中（实测旧 `.bitem`=0）·属于换符号时漏改的引用。 */

/* 骨架面逐拍行那一族（旧 `.sbk2-beats`）已随换符号迁进屏件·这里的旧字面量选择器不再命中：
   `.sbk2-beats > li.landed` 删除（网格多一列那条现在在 `desk/deskSkelRows.css.ts` 里按哈希类写）。
   下面 `.sbk2-jl` 两条不删：那一钮的类名按口径保持字面量（见 `desk/deskSkelView.ts`）。 */

atLegacy('.sbk2-jl', {
    border: '0',
    background: 'none',
    color: 'var(--ink3)',
    fontFamily: 'var(--mono)',
    fontSize: '11px',
    lineHeight: '1.5',
    padding: '0',
    borderRadius: '0',
    cursor: 'pointer',
    letterSpacing: '0.02em',
    borderBottom: '1px dashed var(--line2)',
    whiteSpace: 'nowrap',
});

atLegacy('.sbk2-jl:hover', {
    color: 'var(--seal)',
    borderBottomColor: 'var(--seal)',
});

/* 旧对比视图的列头（`.sbk2-cmp thead th[data-sbsel]` 及 `:hover`、以及选中态 `.th.on`）已随换符号退出·
   旧字面量不再命中（这一族现在在 `desk/deskSkel.css.ts` 里按哈希类写）。 */

/* 台面张力曲线带：带子的左右内缩量按正文列对齐——卡带 `.bitem` 与页签条 `.dtbar` 都是 26px·
   卡里的文字落在 26—1049；带子（含 SVG·带底那条 `.dcurve::after`·图例行）若用逐字节件里那个 22px
   就会两头都顶到文字列外（负责人 2026-11-24 报的那两条竖线）。本件在拼接表里排在逐字节件最后·
   这里只重定 `--cvpad` 一个值（`ink.css:126`／`legacy-1.css:430` 的原值不动）：带子 padding、
   图例行与底线（两处都读 `var(--cvpad)`）全跟着走·不写第二遍。 */
/* 曲线带的 `--cvpad: 26px`（本件在后压过 `ink-desk` 的 22px）已随 M5-4 迁进 `desk/deskCurve.css.ts`：
   图例行与底线（两处都读 `var(--cvpad)`）全跟着走·不写第二遍。 */

/* 台面几条「低价值 chrome」整体缩一档（负责人 2026-11-29 定：选章条／四面页签条／正文读数条吃掉了正文阅读区）。
   本件在拼接表里排在逐字节件（`legacy-1.css:297-337` 那几条）与 `ink.css` 最后·同名选择器以这里为准·原件一个字节不动。
   只收三条辅助带的内边距与字号·不动正文行本身（`.pv-row` 的内边距与字号是阅读面·不缩）。 */
atLegacy('.desk-head', {
    gap: '8px',
    padding: '4px 14px',
});

atLegacy('.chapstrip', {
    gap: '5px',
    padding: '1px 0',
});

/* 选章条胶囊那一族的补充项（旧 `.cchip`、`.cchip .cdot`）已随 M5-4 换符号迁进
   `desk/deskChaps.css.ts`：屏件按三份过渡件叠完的最终生效值写。 */

/* 面板栏那一族全部迁进 `desk/deskBar.css.ts` 了（旧 `.dtbar`、`.dtbar .dseg`、`.dtbar .dseg-b`、
   `.dtbar .act.ic` 及 `svg`、`.dtbar .dnote`）：按生效值写。
   注：图标钮那两条（`.act.ic` 及 `svg`）的**前缀也跟着换**了——`.act`／`.ic` 本身仍是共用类字面量
   （属「共用件」那一刀），但旧规则挂在 `.dtbar` 下·面板栏换符号后就命不到了（实测钮里的 svg 塔成空框·
   5.6%～6.0% 的屏差）；屏件里用「符号前缀＋共用类字面量」的 `globalStyle` 接着写。 */

/* 读数条那一族（旧 `.pv-layer`、`.pv-layer .act`）已随 M5-4 换符号迁进 `desk/deskProse.css.ts`：
   屏件按三份过渡件叠完的最终生效值写（`gap:8px`／`padding:5px 18px` 是 `desk.css` 在后头压过的值）。 */

/* 正文面排法收一档（负责人 2026-11-29 定：左列两项放同一列·把正文左侧的空间让给正文；
   右钮区三枚文字钮竖向堆叠：验收／看批注／修改·`＋` 删了）：
   逐字节件 `legacy-1.css:328` 那一行是三列 136px｜正文｜100px，左列里「第N段」与「☑ 已验收」横着排、
   一行放不下就换行，136px 全给了辅助信息。这里只改列宽与排法（一个字节不改原件）：
   左列收到 76px、竖着两行（上行＝段号＋锚拍·下行＝验收态），右钮区 90px、三枚竖排。
   实测 1075px 行宽下正文列 849px·左列让出 60px、右区收回 10px。 */
/* 正文屏段落行那一族（旧 `.pv-row`／`.pv-gut`／`.pv-l1`／`.pv-l2`／`.pv-acts`／`.pv-acts .pv-acc`／
   `.pv-acts .pv-edit`／`.pv-row:hover .pv-edit`／`.pv-nt-btn` 及 `:hover`）已随 M5-4 换符号迁进
   `desk/deskProse.css.ts`。本件剩下的那六条「`.bitem, .pv-row` 同组」规则仍写字面量·等 `.bitem` 那一刀
   两侧一起换成符号（只换一侧会当场断）。 */

/* 这一段挂着的待处理批注：数写在右区那枚「看批注」上，左列不再重复一遍。
   （`.pv-nt` 这条逐字节件里的样式在新排法下没有产出者·留着不挡事·不动它。） */
/* 右钮区三枚竖向堆叠（负责人 2026-11-29 定：验收／看批注／修改·同一档文字钮）。
   逐字节件那两条（`.pv-act` 悬停才显 `legacy-1.css:369-371`、`.pv-acc` 的虚线下划线 `:355-362`）
   一个字节不动：新排法不再用 `.pv-act` 这一族，`＋` 也已摘掉。 */

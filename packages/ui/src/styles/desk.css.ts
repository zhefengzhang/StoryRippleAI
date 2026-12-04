/** M5 从 `styles/desk.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 工作台三面（骨架／剧情／正文）的「点中」态。
   口径：朱印只落在你现在看的那一处（`tokens.css` 头注）——点一下卡或行就把这一条标出来，
        键盘走到哪一条也标同一处；跳转落点闪一下就自己退掉，不留在屏上。
   层叠：`legacy-*.css` 与 `ink.css` 是逐字节移植件（台账 §8 第 9 条·一个字节都不动），
        这一件在拼接表里排在它们最后，同名选择器以这里为准。 */
/* 可以点选的卡与行：指针先说明「点这里＝选中这一条」（卡内的按钮各自有自己的指针，不受影响） */
atLegacy('.bitem,\n.pv-row,\n.sbk2-beats > li', {
    cursor: 'pointer',
});

/* 悬停＝还没点中的那一层极淡的墨；已经点中的走朱印，不再叠这层 */
atLegacy(
    '.bitem:hover:not(.cur),\n.bitem.fill:hover:not(.cur),\n.pv-row:hover:not(.sel),\n.sbk2-beats > li:hover:not(.cur)',
    {
        backgroundColor: 'var(--wash)',
    }
);

/* 选中：左边一道朱印＋一层从左往右渐隐的暖底（旧版只有 3px 淡印，点下去看不出落点） */
atLegacy('.bitem.cur,\n.pv-row.sel,\n.sbk2-beats > li.cur', {
    backgroundColor: 'transparent',
    backgroundImage: 'linear-gradient(90deg, var(--seal-mark) 0%, rgba(184, 64, 44, 0.05) 38%, transparent 62%)',
    boxShadow: 'inset 4px 0 0 var(--seal)',
});

/* 键盘焦点：只给 :focus-visible（鼠标点不画框），免得点一下多出一圈墨框 */
atLegacy('.bitem:focus-visible,\n.pv-row:focus-visible,\n.sbk2-beats > li:focus-visible', {
    outline: '2px solid var(--focus-ring)',
    outlineOffset: '-2px',
});

/* 跳转落点：朱印框收一下、暖底退掉，自己消失（高亮不留在屏上） */
atLegacy('.bitem.jump,\n.pv-row.jump,\n.sbk2-beats > li.jump', {
    animation: 'jumpmark 1.5s ease-out 1',
});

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

atLegacy('.bitem.jump,\n    .pv-row.jump,\n    .sbk2-beats > li.jump', {
    '@media': {
        '(prefers-reduced-motion: reduce)': {
            animationDuration: '0.01s',
        },
    },
});

/* 卡上那一枚验收钮：生效态为「已验收」时给一点墨绿（旧版 `.act.on` 在卡里没有对应规则·按了看不出） */
atLegacy('.bitem .bi-acts .act.on', {
    color: 'var(--ok)',
    borderColor: 'var(--line-ok)',
});

/* 骨架面单看视图的逐拍行：落成过的多一枚「去剧情面」，网格跟着多一列 */
atLegacy('.sbk2-beats > li.landed', {
    gridTemplateColumns: '46px minmax(0, 1fr) auto auto',
    alignItems: 'center',
});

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

/* 对比视图：列头＝候选名，点一下就把那一份设为在看的那份（与单看的页签同一件事） */
atLegacy('.sbk2-cmp thead th[data-sbsel]', {
    cursor: 'pointer',
});

atLegacy('.sbk2-cmp thead th[data-sbsel]:hover', {
    color: 'var(--ink)',
});

atLegacy('.sbk2-cmp thead th.on', {
    boxShadow: 'inset 0 -2px 0 var(--seal)',
    color: 'var(--ink)',
});

/* 台面张力曲线带：带子的左右内缩量按正文列对齐——卡带 `.bitem` 与页签条 `.dtbar` 都是 26px·
   卡里的文字落在 26—1049；带子（含 SVG·带底那条 `.dcurve::after`·图例行）若用逐字节件里那个 22px
   就会两头都顶到文字列外（负责人 2026-11-24 报的那两条竖线）。本件在拼接表里排在逐字节件最后·
   这里只重定 `--cvpad` 一个值（`ink.css:126`／`legacy-1.css:430` 的原值不动）：带子 padding、
   图例行与底线（两处都读 `var(--cvpad)`）全跟着走·不写第二遍。 */
atLegacy('.dcurve', {
    vars: {
        '--cvpad': '26px',
    },
});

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

atLegacy('.cchip', {
    padding: '2px 9px',
    fontSize: 'var(--fs1)',
});

atLegacy('.cchip .cdot', {
    width: '5px',
    height: '5px',
    marginRight: '6px',
});

atLegacy('.cchip .ccnt', {
    marginLeft: '5px',
    minWidth: '13px',
    fontSize: '9.5px',
});

atLegacy('.dtbar', {
    rowGap: '4px',
    gap: '8px',
    padding: '5px 14px',
});

atLegacy('.dtbar .dseg', {
    borderRadius: '7px',
});

atLegacy('.dtbar .dseg-b', {
    padding: '3px 12px',
    minWidth: '46px',
});

atLegacy('.dtbar .act.ic', {
    width: '28px',
    height: '24px',
});

atLegacy('.dtbar .act.ic svg', {
    width: '15px',
    height: '15px',
});

atLegacy('.dtbar .dnote', {
    minHeight: '22px',
    gap: '5px',
    fontSize: 'var(--fs1)',
});

atLegacy('.pv-layer', {
    gap: '8px',
    padding: '5px 18px',
});

atLegacy('.pv-layer .act', {
    height: '24px',
    padding: '0 9px',
    fontSize: 'var(--fs1)',
});

/* 正文面排法收一档（负责人 2026-11-29 定：左列两项放同一列·把正文左侧的空间让给正文；
   右钮区三枚文字钮竖向堆叠：验收／看批注／修改·`＋` 删了）：
   逐字节件 `legacy-1.css:328` 那一行是三列 136px｜正文｜100px，左列里「第N段」与「☑ 已验收」横着排、
   一行放不下就换行，136px 全给了辅助信息。这里只改列宽与排法（一个字节不改原件）：
   左列收到 76px、竖着两行（上行＝段号＋锚拍·下行＝验收态），右钮区 90px、三枚竖排。
   实测 1075px 行宽下正文列 849px·左列让出 60px、右区收回 10px。 */
atLegacy('.pv-row', {
    gridTemplateColumns: '76px minmax(0, 1fr) 90px',
    gap: '8px',
    padding: '12px 16px',
});

atLegacy('.pv-gut', {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '2px',
    paddingTop: '2px',
});

/* 左列两行：上行＝段号＋锚拍、下行＝验收态（一行放不下就换行·不拿辅助信息撑行高） */
atLegacy('.pv-l1,\n.pv-l2', {
    display: 'flex',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: '6px',
    width: '100%',
    lineHeight: '1.45',
});

/* 这一段挂着的待处理批注：数写在右区那枚「看批注」上，左列不再重复一遍。
   （`.pv-nt` 这条逐字节件里的样式在新排法下没有产出者·留着不挡事·不动它。） */
/* 右钮区三枚竖向堆叠（负责人 2026-11-29 定：验收／看批注／修改·同一档文字钮）。
   逐字节件那两条（`.pv-act` 悬停才显 `legacy-1.css:369-371`、`.pv-acc` 的虚线下划线 `:355-362`）
   一个字节不动：新排法不再用 `.pv-act` 这一族，`＋` 也已摘掉。 */
atLegacy('.pv-acts', {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '4px',
});

atLegacy('.pv-acts .pv-acc', {
    flex: 'none',
});

/* 「修改」＝原来那枚 `✎`（`legacy-1.css:370` 的 25×26 方钮）改成与上两枚同一档的文字钮：
   走 `.pv-acc` 那套形状（虚线下划线小字），这里只把它常驻显出来（不跟着 hover 才清）·右缘对齐。 */
atLegacy('.pv-acts .pv-edit', {
    opacity: '1',
});

atLegacy('.pv-row:hover .pv-edit,\n.pv-row.sel .pv-edit', {
    color: 'var(--accent)',
    borderBottomColor: 'var(--accent)',
});

/* 段行上那枚「看批注」：形状照 `.pv-acc`（逐字节件 `legacy-1.css:355` 那套虚线下划线小字），
   只把颜色走 `--warn`（与左列那枚待批数同一档），不重定义钮本身。 */
atLegacy('.pv-nt-btn', {
    flex: 'none',
    border: '0',
    background: 'none',
    color: 'var(--warn)',
    fontSize: '11px',
    padding: '0',
    borderRadius: '0',
    cursor: 'pointer',
    letterSpacing: '0.03em',
    borderBottom: '1px dashed var(--line-warn)',
    lineHeight: '1.5',
    whiteSpace: 'nowrap',
});

atLegacy('.pv-nt-btn:hover', {
    color: 'var(--seal)',
    borderBottomColor: 'var(--seal-line)',
});

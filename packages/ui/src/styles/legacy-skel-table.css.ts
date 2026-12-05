/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**骨架对比表、张力条与评审台的宽度自适应（含 `.sbk2` 族那两块 `@container`）**这一段。
 *  由 `legacy-3.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 对比表：表格本体（`.sbk2-table` 一族）已随旧版死规则退出；`.sbk2-cmp` 只剩那段间距，已迁进
   `desk/deskSkel.css.ts`（`cmp`）。 */
/* `.sbk2-cmpsel` 三条已删（全仓零产出者·候选对比选择面未接）。 */ /* `.sbk2-table` 一族（8 条）已删：新平台的候选面不出表格形态·全仓零产出者（见计划 §5）。 */
/* 候选未落件那一块（`.sbk2-none`／`.sbk2-nw` 含 `>b`／`>span`／`code`、“两条路”那一栅 `.sbk2-two`、
   一张路一卡 `.sbk2-card`、贴文本那一块 `.sbk2-paste`／`.sbk2-pacts`／`.sbk2-prev`、意见行 `.sbk2-fb`）
   已迁进 `desk/deskSkel.css.ts`（`emptyWrap`／`emptyNote`／`twoCol`／`pathCard`／`paste`／`pasteActs`／
   `pastePrev`／`feedback`）。 */
/* `.sbk2-prevh`／`.sbk2-prow`（含 `>b`／`>span`／`>em`）／`.sbk2-err` 已删：这一族是「贴会话候选→解析预览」那条通道的
   预览行与报错行·而那条双写入口本版未接（`desk/deskSkelView.ts` 里只出禁点的 textarea／按钮·不产预览行）·
   全仓零产出者（口径见计划 §5）。`sbk2-paste`／`sbk2-pacts`／`sbk2-prev` 有产出者·归换符号那一刀。 */
/* 待形成面：发出的原文（折叠） */
atLegacy('.pch-sent', {
    marginTop: '12px',
    border: '1px solid var(--line)',
    borderRadius: '9px',
    background: 'var(--layer)',
    overflow: 'hidden',
});
atLegacy('.pch-sent>summary', {
    cursor: 'pointer',
    listStyle: 'none',
    padding: '8px 12px',
    fontSize: '10.5px',
    letterSpacing: '.04em',
    color: 'var(--ink3)',
});
atLegacy('.pch-sent>summary::-webkit-details-marker', {
    display: 'none',
});
atLegacy('.pch-sent>summary:hover', {
    color: 'var(--ink2)',
});
atLegacy('.pch-sent[open]>summary', {
    borderBottom: '1px solid var(--line)',
});
atLegacy('.pch-sent>.pch-pre', {
    maxHeight: '180px',
});
/* 张力读数 `.tq` 已迁进屏件（`tensionDots`）：本件里它写了两组——五段小条与后面改成的「一条 34px 墨轨」
   ·后者胜，所以屏件按墨轨写（`>i` 的填充宽＝`var(--w)`·底色 `--amber`·命中那一档改用 `--seal`）。 */
atLegacy('.sbk2-tens>.spark', {
    minWidth: '0',
    flex: '1 1 auto',
});
/* ---------- 评审台的宽度自适应 ----------
   断点不能看视口：右边常驻 420px 的批注栏，1440 的窗口里正文区只剩 ~960。
   所以按「评审台自己有多宽」判（container query），窗口再宽、栏一展开也不会挤成两栏窄条。 */
atLegacy('.sbk2', {
    containerType: 'inline-size',
});
atLegacy('.sbk2-body', {
    '@container': {
        '(max-width: 660px)': {
            gridTemplateColumns: 'minmax(0,1fr)',
        },
    },
});
atLegacy('.sbk2-d', {
    '@container': {
        '(max-width: 660px)': {
            borderLeft: '0',
            paddingLeft: '0',
            borderTop: '1px solid var(--line)',
            paddingTop: '13px',
        },
    },
});
atLegacy('.sbk2-list', {
    '@container': {
        '(max-width: 660px)': {
            flexDirection: 'row',
            overflowX: 'auto',
            paddingBottom: '2px',
        },
    },
});
atLegacy('.sbk2-c', {
    '@container': {
        '(max-width: 660px)': {
            flex: '0 0 auto',
            minWidth: '150px',
            maxWidth: '210px',
        },
    },
});
atLegacy('.sbk2-two', {
    '@container': {
        '(max-width: 660px)': {
            gridTemplateColumns: 'minmax(0,1fr)',
        },
    },
});
atLegacy('.sbk2-table thead th:first-child', {
    '@container': {
        '(max-width: 660px)': {
            width: '86px',
        },
    },
});
atLegacy('.sbk2-note', {
    '@container': {
        '(max-width: 460px)': {
            WebkitLineClamp: '3',
        },
    },
});
atLegacy('.sbk2-switch', {
    '@container': {
        '(max-width: 460px)': {
            marginLeft: '0',
        },
    },
});
atLegacy('.sbk2-cmp', {
    '@container': {
        '(max-width: 460px)': {
            overflowX: 'auto',
        },
    },
});
atLegacy('.sbk2-table', {
    '@container': {
        '(max-width: 460px)': {
            minWidth: '520px',
        },
    },
});
/* 待形成面的三段轨：按可用宽度自动折行（不写死 3 列） */
atLegacy('.pch-track', {
    gridTemplateColumns: 'repeat(auto-fit,minmax(186px,1fr))',
});
/* 张力墨轨的收尾：上面那条 `padding-top:8px` 会把 4px 高的轨道撑成 8px（border-box 下 padding 压不下去），
   内层填充因此恒为 0——这里把内边距清掉，并把「这一拍没给张力」画成一条短横而不是空轨。 */
atLegacy('.sbk2-beats .tq', {
    padding: '0',
    marginTop: '9px',
});
atLegacy('.sbk2-beats .tq.none', {
    width: 'auto',
    height: 'auto',
    background: 'none',
    color: 'var(--ink3)',
    fontSize: '10px',
    letterSpacing: '.06em',
});
/* 骨架面：已落成章的说明条（这一面只作回看） */
atLegacy('.sbk2-ro', {
    marginTop: '10px',
    padding: '8px 11px',
    borderLeft: '3px solid var(--ok)',
    borderRadius: '0 6px 6px 0',
    background: 'rgba(63,122,85,.07)',
    fontSize: '11px',
    lineHeight: '1.75',
    color: 'var(--ink2)',
});
/* 三个审查面并排：第三个「骨架」按钮别把整条撑高 */
atLegacy('.dtbar .dseg-b', {
    minWidth: '46px',
    padding: '5px 11px',
});
/* 评审台的头标（原 .sbk-badge 收进 sbk2 命名） */
atLegacy('.sbk2-badge', {
    flex: 'none',
    fontSize: '10.5px',
    lineHeight: '1.7',
    padding: '1px 9px',
    borderRadius: '999px',
    letterSpacing: '.04em',
    whiteSpace: 'nowrap',
    color: '#fff',
});
atLegacy('.sbk2-badge.warn', {
    background: 'var(--warn)',
});
atLegacy('.sbk2-badge.ok', {
    background: 'var(--ok)',
});

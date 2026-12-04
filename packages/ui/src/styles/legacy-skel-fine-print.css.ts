/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**小字债收尾、版面微调、详情行宽、AI 回话弹窗、草稿位**这一段。
 *  由 `legacy-3.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 小字债收尾（1440×900 一档口径）：生成件里 10–11px 的那一族抬到 12px——
   中文在 11px 以下读不出笔画，而这一面是天天读的（卡面副行·流程列小字·
   批注栏分组计数·选章与筛选芯片·状态条）。顶栏与工具钮同步到 12px：1440 有余量、不换行。
   放在文件末尾是为了压住上面那些更具体的 11px 规则；定稿后回写 platform_page.py 的 CSS 常量。 */
atLegacy('#status,#status b', {
    fontSize: '12px',
});
atLegacy('.act,.sbtn,.tab,.cchip,.chip', {
    fontSize: '12px',
});
atLegacy('.winhead .pill', {
    fontSize: '12px',
});
atLegacy('.bi-batch,.bi-fold span,.bi-fold b', {
    fontSize: '12px',
});
atLegacy('.fcol h4,.fcol h4 em,.trow .tk,.trow .tk em,#curstep,#flowopen,#acnt,#aview', {
    fontSize: '12px',
});
atLegacy('.ar-cnt,.ar-cnt b', {
    fontSize: '12px',
});
atLegacy('.ar-ai-h,.ar-ai-h span,#ar-bound,.ar-sess .act,.ar-hint', {
    fontSize: '12px',
});
atLegacy('body:not([data-win="desk"]):not([data-win="read"]) .winhead .pill', {
    fontSize: '12px',
});
atLegacy('.bkic', {
    fontSize: '12px',
});
atLegacy('body[data-win="assets"] .acard .s', {
    color: '#5c5344',
});
atLegacy('#agridinfo,.acard .s,.keys,.keys b,.keys code', {
    fontSize: '12px',
});
/* 看图判的三处版面（都不是行为）：
   1) 批注栏空时「交给会话」那块浮在半空：让批注区吃掉多余高度，会话块贴栏底，
      空的是列表区（条目一多就填上），不是栏底一块无来由的空白。
   2) 创作流程换行排后第二行被底栏切掉、又没有滚动线索（滚动条全局隐藏）：
      流程板底部一层渐隐，看不全的那一行看得见「还有」。
   3) 批的分隔太轻（最淡墨色＋虚线），而批是工作台的第一层分组。 */
atLegacy('body:not([data-rail="off"]) #airail > .ar-note:not(.off)', {
    flex: '1',
    minHeight: '0',
    display: 'flex',
    flexDirection: 'column',
});
/* 收起态下栏里任何一块都不参与版面（窄窗口里它们会把整页顶宽） */
atLegacy('body[data-rail="off"] #airail>*', {
    display: 'none',
});
atLegacy('body[data-win="flow"] .flowcols', {
    WebkitMaskImage: 'linear-gradient(180deg,#000 calc(100% - 34px),rgba(0,0,0,.28))',
    maskImage: 'linear-gradient(180deg,#000 calc(100% - 34px),rgba(0,0,0,.28))',
});
/* 骨架评审台（负责人 2026-11-19 三条标注）：
   1) 宽屏：1000px 居中卡在宽窗口只占四成，读起来像没适配——放开到 1460px，候选列 320px、
      详情列跟着走；长文行宽仍收在 78ch（一行拉到底反而更难读）。
   2) 看不全：梗概注（.sbk2-note）两行裁切去掉，全文摆出来；候选标题不再省略号。
   3) 字号与层级：这一面是逐字读的地方——面标题 17px、候选标题 19px、立论与事实 14px、
      逐拍 14/12.5px、标签与元数据 11–12px；胜负来源·章末断法·代价＝重点信息，用正墨色。
   4) 张力：候选卡上的小图与「峰 X」删掉（详情里那条张力说的是同一件事），
      逐拍张力点改用同一条朱红（var(--seal)）。
   放在文件末尾是为了压住上面更具体的旧规则；定稿后回写 platform_page.py 的 CSS 常量。 */
atLegacy('.sbk2', {
    maxWidth: '1780px',
    padding: '16px 22px 18px',
});
atLegacy('.sbk2-h>b', {
    fontSize: '17px',
});
atLegacy('.sbk2-h>em', {
    fontSize: '11px',
});
atLegacy('.sbk2-badge', {
    fontSize: '11.5px',
    padding: '2px 10px',
});
atLegacy('.sbk2-note', {
    display: 'block',
    WebkitLineClamp: '0',
    lineClamp: '0',
    overflow: 'visible',
    maxHeight: 'none',
    maxWidth: '88ch',
    fontSize: '13.5px',
    lineHeight: '1.9',
    color: 'var(--ink)',
});
atLegacy('.sbk2-ro', {
    fontSize: '12.5px',
});
atLegacy('.sbk2-body', {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1fr)',
    gap: '22px',
});
atLegacy('.sbk2-body', {
    '@media': {
        '(min-width:1700px)': {
            gridTemplateColumns: 'minmax(400px,32%) minmax(0,1fr)',
            alignItems: 'start',
        },
    },
});
atLegacy('.sbk2-side', {
    minWidth: '0',
});
atLegacy('.sbk2-side .sbk2-note', {
    maxWidth: 'none',
    fontSize: '13px',
    lineHeight: '1.85',
});
atLegacy('.sbk2-main', {
    minWidth: '0',
});
atLegacy('.sbk2-tabs', {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    margin: '14px 0 16px',
});
atLegacy('.sbk2-t', {
    minWidth: '46px',
    height: '30px',
    padding: '0 12px',
    border: '1px solid var(--line)',
    borderRadius: '8px',
    background: 'var(--on)',
    color: 'var(--ink2)',
    fontSize: '12.5px',
    fontWeight: '600',
    cursor: 'pointer',
});
atLegacy('.sbk2-t:hover', {
    borderColor: 'var(--seal)',
    color: 'var(--ink)',
});
atLegacy('.sbk2-t.on', {
    background: 'var(--seal)',
    borderColor: 'var(--seal)',
    color: '#fff',
});
atLegacy('.sbk2-t.picked', {
    borderColor: 'var(--seal)',
    color: 'var(--seal)',
});
atLegacy('.sbk2-t.on.picked', {
    color: '#fff',
});
/* 详情拉宽后行宽要收住：正文类区块按阅读带约束，表格与逐拍行可以铺满 */
atLegacy('.sbk2-angle', {
    maxWidth: '66ch',
});
atLegacy('.sbk2-f>span', {
    display: 'block',
    maxWidth: '74ch',
});
atLegacy('.sbk2-c>.tt', {
    fontSize: '13.5px',
    whiteSpace: 'normal',
    overflow: 'visible',
    textOverflow: 'clip',
});
atLegacy('.sbk2-c>.mt', {
    fontSize: '11px',
});
atLegacy('.sbk2-dh>h4', {
    fontSize: '19px',
});
atLegacy('.sbk2-dh>.met', {
    fontSize: '11.5px',
});
atLegacy('.sbk2-dh>.pk', {
    fontSize: '11px',
});
atLegacy('.sbk2-angle', {
    fontSize: '14px',
    lineHeight: '1.95',
    color: 'var(--ink)',
    maxWidth: '78ch',
});
atLegacy('.sbk2-facts', {
    gap: '8px',
});
atLegacy('.sbk2-f', {
    fontSize: '13.5px',
    lineHeight: '1.85',
});
atLegacy('.sbk2-f>i', {
    fontSize: '11px',
});
atLegacy('.sbk2-f>span', {
    color: 'var(--ink)',
});
atLegacy('.sbk2-terms>span', {
    fontSize: '11px',
});
atLegacy('.sbk2-tens>i,.sbk2-tens>em', {
    fontSize: '11px',
});
atLegacy('.sbk2-beats>li>b', {
    fontSize: '11px',
});
atLegacy('.sbk2-beats .bt', {
    fontSize: '14px',
});
atLegacy('.sbk2-beats .bs', {
    fontSize: '12.5px',
    lineHeight: '1.85',
});
atLegacy('.tq>i.on', {
    background: 'var(--seal)',
});
atLegacy('.sbk2-nobeat', {
    fontSize: '12.5px',
});
atLegacy('.sbk2-done', {
    fontSize: '12px',
});
atLegacy('.sbk2-confirm>b', {
    fontSize: '14px',
});
atLegacy('.sbk2-confirm>span', {
    fontSize: '12.5px',
    lineHeight: '1.85',
});
atLegacy('.sbk2-table', {
    fontSize: '13px',
});
atLegacy('.sbk2-table thead th', {
    fontSize: '11px',
});
atLegacy('.sbk2-table thead th>b', {
    fontSize: '11.5px',
});
atLegacy('.sbk2-table tbody th', {
    fontSize: '11px',
});
atLegacy('.sbk2-table tbody td', {
    lineHeight: '1.85',
});
atLegacy('.sbk2-nw>b', {
    fontSize: '14px',
});
atLegacy('.sbk2-nw>span', {
    fontSize: '12.5px',
    lineHeight: '1.85',
});
atLegacy('.sbk2-card>b', {
    fontSize: '13.5px',
});
atLegacy('.sbk2-card>p', {
    fontSize: '12.5px',
    lineHeight: '1.85',
});
atLegacy('.sbk2-prevh', {
    fontSize: '11px',
});
atLegacy('.sbk2-prow', {
    fontSize: '12.5px',
});
atLegacy('.sbk2-prow>b,.sbk2-prow>em', {
    fontSize: '11px',
});
atLegacy('.sbk2-prow>span', {
    whiteSpace: 'normal',
    overflow: 'visible',
    textOverflow: 'clip',
});
atLegacy('.sbk2-paste', {
    fontSize: '12.5px',
});
atLegacy('.sbk2-fb .inl', {
    fontSize: '13px',
});
atLegacy('.sbk2-err', {
    fontSize: '12.5px',
});
atLegacy('.bi-batch', {
    color: 'var(--ink2)',
    fontWeight: '600',
    borderBottom: '1px solid var(--line2)',
});
/* AI 回话的弹窗提醒（负责人 m03695）：只报谁回的、什么时候回的、回了一小段；不报改了什么 */
atLegacy('#aipops', {
    position: 'fixed',
    left: '50%',
    transform: 'translateX(-50%)',
    bottom: '16px',
    zIndex: '88',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    width: 'min(430px,86vw)',
    pointerEvents: 'none',
});
atLegacy('.aip', {
    pointerEvents: 'auto',
    background: 'var(--layer)',
    border: '1px solid var(--line2)',
    borderLeft: '3px solid var(--accent)',
    borderRadius: 'var(--r2)',
    boxShadow: '0 6px 22px rgba(0,0,0,.16)',
    padding: '9px 12px',
    color: 'var(--ink)',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs3)',
    animation: 'aipin .22s cubic-bezier(.2,.8,.2,1)',
});
atLegacy('.aip.out', {
    animation: 'aipout .22s forwards',
});
atLegacy('.aip-h', {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
});
atLegacy('.aip-h b', {
    flex: 'none',
    fontSize: 'var(--fs2)',
    letterSpacing: '.06em',
});
atLegacy('.aip-h span', {
    flex: '1',
    minWidth: '0',
    color: 'var(--ink2)',
    fontSize: 'var(--fs4)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy('.aip-x', {
    flex: 'none',
    background: 'none',
    border: 'none',
    padding: '0 2px',
    color: 'var(--ink3)',
    fontSize: '15px',
    lineHeight: '1',
    cursor: 'pointer',
});
atLegacy('.aip-x:hover', {
    color: 'var(--ink)',
});
atLegacy('.aip-t', {
    marginTop: '5px',
    lineHeight: '1.6',
    maxHeight: '5.2em',
    overflow: 'hidden',
});
atLegacy('.aip-f', {
    marginTop: '7px',
});
atLegacy('.aip-go', {
    background: 'none',
    border: 'none',
    padding: '0',
    color: 'var(--accent)',
    cursor: 'pointer',
    font: 'inherit',
    textDecoration: 'underline',
});
atLegacy('#aipops', {
    '@media': {
        '(max-width:860px)': {
            left: 'auto',
            right: '8px',
            top: '182px',
            bottom: 'auto',
            transform: 'none',
            width: 'min(320px,var(--railw))',
        },
    },
});
atLegacy('.aip-t', {
    '@media': {
        '(max-width:860px)': {
            maxHeight: '3.2em',
        },
    },
});
/* 窄一档：右栏窄、输入框占下半，弹窗改贴在栏顶上不压输入框 */
globalKeyframes('aipin', {
    from: {
        opacity: '0',
        transform: 'translateY(10px)',
    },
    to: {
        opacity: '1',
        transform: 'none',
    },
});
globalKeyframes('aipout', {
    to: {
        opacity: '0',
        transform: 'translateY(6px)',
    },
});
atLegacy('.ch-sys', {
    display: 'flex',
    gap: '8px',
    alignItems: 'baseline',
    margin: '-2px 0 12px',
    paddingLeft: '2px',
    fontFamily: 'var(--sans)',
    fontSize: 'var(--fs4)',
    color: 'var(--ink3)',
});
atLegacy('.ch-sys-a', {
    background: 'none',
    border: 'none',
    padding: '0',
    color: 'var(--accent)',
    cursor: 'pointer',
    font: 'inherit',
    textDecoration: 'underline',
});
atLegacy('.ch-sys span', {
    flex: 'none',
    opacity: '.72',
});
atLegacy('.aip,.aip.out', {
    '@media': {
        '(prefers-reduced-motion: reduce)': {
            animation: 'none',
        },
    },
});
/* 草稿位与「交给会话」的回执态（改版层 JS 在用、样式在这一块补齐）：
   有草稿的输入框＝底边一条朱砂细线；「接回上次草稿」＝一枚胶囊钮。
   等待项三种状态分开上色：中性＝已送到等它开始处理，warn＝真没发出去/没见它跑。 */
atLegacy('textarea.has-draft,input.has-draft', {
    boxShadow: 'inset 0 -2px 0 -1px var(--seal)',
});
atLegacy('.dchip', {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    margin: '0 0 6px',
    padding: '3px 10px',
    fontSize: '11px',
    color: 'var(--ink2)',
    background: 'var(--wash)',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    cursor: 'pointer',
});
atLegacy('.dchip:hover', {
    color: 'var(--ink)',
    borderColor: 'var(--seal)',
});
atLegacy('.bi-wait.bad', {
    color: 'var(--warn)',
});
atLegacy('#ar-bound.dead', {
    color: 'var(--warn)',
});
atLegacy('.plg-warn', {
    margin: '0 0 10px',
    padding: '8px 10px',
    borderRadius: '10px',
    fontSize: '12px',
    lineHeight: '1.7',
    color: 'var(--ink2)',
    background: 'var(--wash)',
    border: '1px solid var(--line2)',
});
atLegacy('.plg-warn b', {
    color: 'var(--warn)',
});

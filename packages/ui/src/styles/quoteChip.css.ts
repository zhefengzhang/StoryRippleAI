/** M5 从 `styles/quoteChip.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-unmigrated` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/* 会话引用浮层的编辑态（§4 O2）＋芯片胶囊那一档尺寸（2026-11-29 再收）：逐字节件 `legacy-1.css:242-251` 只给了只读那四段
   （`.ar-qpop`／`.aq-h`／`.aq-q`／`.aq-c`／`.aq-t`），这里只补「修改／保存」那一行与正文输入框——浮层壳、四段
   与钮（`.act-btn`）都不重定义一个字节。颜色只吃 `tokens.css` 里已声明过的令牌。 */
/* 批注引用胶囊收一档（负责人 2026-11-29 定：胶囊要更小、芯片区要更矮）：只调字号与内边距，
   形状／底色／圆角照 `legacy-1.css:226-231` 不动一个字节（那几行重定义不了·§8 逐字节件那条）。
   芯片上只剩 `#7` 这样的序号（章号在详情层头行里说），本来就没多少字，收一档不挤。 */
globalStyle('.ar-q', {
    '@layer': {
        [legacyUnmigrated]: {
            gap: '1px',
            padding: '0 2px 0 3px',
            fontSize: '10px',
        },
    },
});

globalStyle('.ar-q b', {
    '@layer': {
        [legacyUnmigrated]: {
            padding: '0 3px',
            fontSize: '10px',
        },
    },
});

globalStyle('.ar-q button', {
    '@layer': {
        [legacyUnmigrated]: {
            padding: '0 2px',
            fontSize: '11px',
        },
    },
});

/* 编辑态放宽：300px 写不下一段批注正文（这句「正文只由负责人改」要的是能整段重写）。
   摆位仍由 `shell/quotePop.ts` 夹在视口里，宽／高变了就重新量。 */
globalStyle('.ar-qpop.edit', {
    '@layer': {
        [legacyUnmigrated]: {
            width: 'min(420px, calc(100vw - 24px))',
            maxHeight: 'min(520px, 80vh)',
        },
    },
});

/* 正文输入框：沿用现成的 `.inl`（`shell-legacy-2.css:43`），这里只调行数与字号，让它贴住正文那一格的位置。 */
globalStyle('.aq-e', {
    '@layer': {
        [legacyUnmigrated]: {
            minHeight: '92px',
            fontSize: 'var(--fs2)',
            lineHeight: '1.7',
        },
    },
});

/* 底下那一行：只读态＝「修改」＋固定提示；编辑态＝「保存」「取消」＋键位说法。 */
globalStyle('.aq-acts', {
    '@layer': {
        [legacyUnmigrated]: {
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
            marginTop: '8px',
        },
    },
});

globalStyle('.aq-acts .act-btn', {
    '@layer': {
        [legacyUnmigrated]: {
            flex: 'none',
            fontSize: '11px',
            padding: '3px 9px',
        },
    },
});

/* 「删除」第二下的确认态：朱印描边＋淡朱底（与删书、其余屏那道「确认删?」同一档）。 */
globalStyle('.aq-acts .act-armed', {
    '@layer': {
        [legacyUnmigrated]: {
            borderColor: 'var(--seal)',
            background: 'var(--seal-soft)',
            color: 'var(--seal)',
        },
    },
});

/* 提示那句贴右：还是 `.aq-t`（逐字节件·10px 灰字），不另造第二套小字。 */
globalStyle('.aq-acts .aq-t', {
    '@layer': {
        [legacyUnmigrated]: {
            flex: '1 1 auto',
            marginTop: '0',
            textAlign: 'right',
        },
    },
});

/* 浮层里就地要说的一句话（正文清空／写回失败）——不只让屏底状态条一闪而过。 */
globalStyle('.aq-msg', {
    '@layer': {
        [legacyUnmigrated]: {
            marginTop: '7px',
            fontSize: 'var(--fs1)',
            lineHeight: '1.6',
            color: 'var(--warn)',
        },
    },
});

/* 写回 409 那道冲突条（`.conflict-bar` 在 `review.css`）插进浮层里：留白收紧、钮不撑破宽度。 */
globalStyle('.ar-qpop .conflict-bar', {
    '@layer': {
        [legacyUnmigrated]: {
            marginTop: '8px',
            padding: '6px 8px',
        },
    },
});

globalStyle('.ar-qpop .conflict-bar .act-btn', {
    '@layer': {
        [legacyUnmigrated]: {
            fontSize: '11px',
            padding: '3px 8px',
        },
    },
});

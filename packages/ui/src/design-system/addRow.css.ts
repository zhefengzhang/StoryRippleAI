/** 台面列表尾部那一行「＋ 新拍／＋ 新段」（`components` 层）——M5-4 换符号：旧 `.d-addrow` 一族（3 条）。
 *
 *  ## 为什么进设计系统而不是归某一屏
 *  同一行在两个面各产出一次：剧情面 `desk/deskBeats.ts`（「＋ 新拍」）与正文面 `desk/deskProse.ts`
 *  （「＋ 新段」），两处形状与文案口径完全一致（旧平台也是同一条规则喂两面）。按 M5-4 已定口径，
 *  跨面共用的微件进 `design-system/`（同 `.pill`／`.kbd`／`.mkdlg` 那一类），不复制两份。
 *
 *  ## 旧侧只有一份、不会跳件叠
 *  三条全在 `styles/legacy-ask-tab.css.ts` 里连着写（本体、`:hover`、`span`），没有别的层在压它们，
 *  所以本件按原文逐条搬（值不合成、不改一个字）。字号一条本来被 `fontScale` 的覆盖表压过吗——
 *  没有：表里没有 `.d-addrow`，本体的 13px／11px 就是生效值（现场 computed 证实）。
 *
 *  ## 不换的部分
 *  行上的 `data-newpara` 是点击接口（`desk/deskClick.ts` 按它分流），不是样式钩子（`data-newbeat` 随「＋ 新拍」已拆）；
 *  钮上的共用类没有（这一族自带 `border:0`／`font:inherit` 复位）。 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 那一整行（旧 `.d-addrow`：一条虚线分隔加一句「接着排／接着写」）。 */
export const addRow = style({
    '@layer': {
        [componentsLayer]: {
            display: 'flex',
            gap: '10px',
            alignItems: 'baseline',
            width: '100%',
            padding: '14px 26px',
            border: '0',
            borderTop: '1px dashed var(--line)',
            background: 'none',
            font: 'inherit',
            fontSize: '13px',
            color: 'var(--info)',
            cursor: 'pointer',
            textAlign: 'left',
        },
    },
    selectors: {
        '&:hover': { background: 'var(--wash)', color: 'var(--accent)' },
    },
});

/** 行里那句副文案（旧 `.d-addrow span`：「这一章接着排／接着写」）。 */
export const addRowHint = style({
    '@layer': { [componentsLayer]: { fontSize: '11px', color: 'var(--ink3)' } },
});

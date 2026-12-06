/** 剧情面那张表的骨架（`components` 层）——M6-2·B 段从旧层 `base.css.ts` 搬出来。
 *
 *  单一归属判据（`tmp/m5/ownership.mts`）：三条 `table.grid` 只在一份过渡件里、挂点只在 `plot/`
 *  （`beatsPanel.ts` 建表时挂）·同层没有别的规则压它。
 *  〔更正过一次〕我一度按静态判据怀疑这一族是死规则（找不到挂 `grid` 的 `<table>`）——实测挂点在
 *  `plot/beatsPanel.ts` 的 `el('table', { class: \`grid ${css.table}\` })`·它是活的。教训已写进
 *  `docs/ui-rebuild-m6-plan.md` §1：静态判「无挂点」是可靠下界，判「有挂点」不可靠。
 *
 *  ## 为什么用 `globalStyle` 而不是 `selectors`
 *  vanilla-extract 的 `style()` 第二参里，`selectors` 的键必须命中 `&`（如 `&:hover`、`${parent} &`），
 *  不接受 `th, td` 这种组合、也不接受 `& th` 这种后代写法（实测连报三次：`th, td`→`&th`→`& th` 都被拒）。
 *  所以本体走 `style()`、两条后代规则走 `globalStyle(符号＋标签)`——产出的选择器与旧的
 *  `table.grid th`／`table.grid td` 等价（`.哈希名 th`：类就挂在 `<table>` 上，后代必然是表头与单元格）。
 *  旧的「`th` 那条在 `th,td` 之后」这一先后靠**同一条 globalStyle 里把 th 的声明写全**保证，
 *  不再依赖两条规则的排列顺序。 */
import { globalStyle, style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 表格本体（旧 `table.grid`）。 */
export const table = style({
    '@layer': {
        [componentsLayer]: {
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '13px',
        },
    },
});

/** 表头与单元格的共有部分（旧 `table.grid th, table.grid td`）。 */
globalStyle(`${table} th, ${table} td`, {
    '@layer': {
        [componentsLayer]: {
            textAlign: 'left',
            padding: '6px 8px',
            borderBottom: '1px solid var(--line)',
            fontFamily: 'var(--mono)',
            fontSize: '12px',
        },
    },
});

/** 表头自己那一档（旧 `table.grid th`·排在上一条之后·这里把共有项也写全，不依赖排列顺序）。 */
globalStyle(`${table} th`, {
    '@layer': {
        [componentsLayer]: {
            textAlign: 'left',
            padding: '6px 8px',
            borderBottom: '1px solid var(--line)',
            fontFamily: 'var(--mono)',
            fontSize: '12px',
            color: 'var(--ink-soft)',
            fontWeight: '500',
        },
    },
});

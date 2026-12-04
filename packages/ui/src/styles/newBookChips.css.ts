/** M5 从 `styles/newBookChips.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-old` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/* 建书卡片里「＋ 自定义」钮与就地输入框（`ui/common/newBookChips.ts`·负责人 2026-11-28 定：分类与标签支持自定义添加）。
   颜色只吃 `tokens.css` 已声明的令牌；chip 一族沿用 `legacy-2.css:349-353` 的旧排法。 */
globalStyle('.nbk-chip.nbk-add', {
    '@layer': {
        [legacyOld]: {
            borderStyle: 'dashed',
            opacity: '0.72',
        },
    },
});

globalStyle('.nbk-chip.nbk-add:hover', {
    '@layer': {
        [legacyOld]: {
            opacity: '1',
        },
    },
});

globalStyle('.nbk-chips .nbk-addin', {
    '@layer': {
        [legacyOld]: {
            width: '104px',
            padding: '3px 10px',
            border: '1px solid var(--line2)',
            borderRadius: '999px',
            background: 'transparent',
            color: 'var(--ink2)',
            font: 'inherit',
            fontSize: '12px',
        },
    },
});

globalStyle('.nbk-chips .nbk-addin:focus', {
    '@layer': {
        [legacyOld]: {
            outline: 'none',
            borderColor: 'var(--accent)',
        },
    },
});

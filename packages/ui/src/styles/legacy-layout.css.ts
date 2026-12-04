/** 旧平台改版层手写件（旧 `layer.css`）拆成的三段之一——逐字节移植：拆段只为单文件行数，拼回来与旧件逐字节相同。
 *  这一段＝版面与顶栏／阅读宽度那一族规则。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */

/** 旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）里**版面口径与窄档让位（不钉一档、底部行、滚动条、body grid 列宽）**这一段。
 *  由 `legacy-1.css.ts` 按界面族切出（`scripts/split-legacy-css.mts`）：规则顺序与原文完全一致，
 *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-old` 层内的先后不变（同名压层不受影响）。
 *  挂 `legacy-old` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

/* 原型重放·改版层样式（手写件·`--replay` 不覆盖）。
   平台现行样式在 platform.css（生成件·逐字来自 tools/platform_page.py 的 CSS 常量）；
   这一份只写改版要改的东西：同选择器后写即覆盖，不改生成件。
   看现行界面＝地址加 ?base=1。 */
atLegacy(':root', {
    vars: {
        '--railw': 'clamp(320px,24vw,420px)',
        '--railtab': '34px',
    },
});
/* 版面口径（负责人 2026-11-20 定）：随窗口收窄，不钉一档，也不悬浮覆盖——会话栏永远占自己那一列，
   台面跟着变窄、文字重新换行、高度自己调。≥1200 栏 320—420；≤1180 收到 280—380；≤860 收到 250—300；
   ≤620 收到 220—260；≤860 开局收起（N 或右边竖标签拉开）。整页不横向滚。 */
atLegacy('body', {
    minWidth: '0',
});
/* 底部那一行不再显示（负责人 2026-11-20 定）：只放服务地址与键位提示，不值一行台面；键位照用。 */
atLegacy('footer.status', {
    display: 'none',
});
atLegacy(':root', {
    '@media': {
        '(max-width:1180px)': {
            vars: {
                '--railw': 'clamp(280px,26vw,380px)',
            },
        },
    },
});
atLegacy(':root', {
    '@media': {
        '(max-width:860px)': {
            vars: {
                '--railw': 'clamp(250px,42vw,300px)',
            },
        },
    },
});
atLegacy('.brand span', {
    '@media': {
        '(max-width:860px)': {
            display: 'none',
        },
    },
});
/* 窄档先把品牌副题收掉·顶栏少换一行 */
atLegacy('.top', {
    '@media': {
        '(max-width:860px)': {
            gap: '12px',
        },
    },
});
atLegacy(':root', {
    '@media': {
        '(max-width:620px)': {
            vars: {
                '--railw': 'clamp(220px,46vw,260px)',
            },
        },
    },
});
atLegacy('.ar-h>b', {
    '@media': {
        '(max-width:620px)': {
            display: 'none',
        },
    },
});
/* 栏窄到这份上：头部那行摆不下「AI 会话」四个字，先收掉它（入口在顶栏图标与页签上都还在） */
atLegacy('.ar-h', {
    '@media': {
        '(max-width:620px)': {
            gap: '6px',
        },
    },
});
/* 不显示滚动条（负责人 2026-11-18）：滚动照用·条不出现也不占位 */
atLegacy('*', {
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
});
atLegacy('*::-webkit-scrollbar', {
    width: '0',
    height: '0',
    display: 'none',
});
/* 适配：body 是 grid（单列）·列宽默认 auto 会被顶栏一行撑得比窗口宽（右侧栏就被顶到窗口外）
   → 列宽钉在视口内，顶栏与选章条各自内部滚 */
atLegacy('body', {
    gridTemplateColumns: 'minmax(0,1fr)',
});

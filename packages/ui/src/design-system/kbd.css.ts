/** 键位提示（`components` 层）——M5-4 换符号：旧 `.kbd` 一族闭环（3 条·散在 3 份过渡件）。
 *
 *  ## 按产物先后合成一份
 *  `shell-feedback.css.ts` 给本体（等宽、边框、圆角、内边、10px）→ `legacy-fine-print.css.ts` 在后把字号
 *  压成 12px → `ink-paper.css.ts` 最后把字体改成 `var(--sans)`（纸墨层不给微件用等宽）。
 *  三条叠完的生效值就是本件这一条：`--sans` 字体＋12px＋原来的边框圆角内边。**不是把三条原样搬进来**——
 *  那等于把「谁压谁」这件事继续留在旧层里（见 `docs/ui-rebuild-m5-plan.md` §2 与 `AGENTS.md` 的层序那条）。
 *
 *  ## `ink-paper` 那条是组合选择器
 *  原文是 `.winhead .stat,.chip,.stbtn,.act,.kbd,.dcurve-h,.cv-lab{font-family:var(--sans)}`。
 *  本轮只换 `.kbd` 这一段·所以把它从组合里拆出来单独写在这里（同一个声明·对拆出来的这一半结果不变）·
 *  其余成员仍留在旧层那一条里。`.chip`／`.stbtn`／`.act` 这些跨屏共用类按口径本轮不换。
 *
 *  ## 什么没换
 *  产出者只有 `shell/statusLine.ts`（底栏那一排键位提示）·它用命名空间导入·避免局部变量 `kbd` 与符号同名
 *  （这正是 `ci-arch` 的符号名冲突闸门拦的那一类）。 */
import { style } from '@vanilla-extract/css';
import { components as componentsLayer } from '@ui/design-system/layers.css';

/** 一枚键位（旧 `.kbd`）。 */
export const kbd = style({
    '@layer': {
        [componentsLayer]: {
            fontFamily: 'var(--sans)',
            border: '1px solid var(--line2)',
            borderRadius: '4px',
            padding: '0 5px',
            fontSize: '12px',
        },
    },
});

/** 建书／新章的流程模板取数（从 `features/book/register.ts` 拆出来：那一件拆前已过 400 行软上限）。
 *  使用时机：`writeBook` 排首章五件之前调 `flowTemplateOf(ctx)`，拿九步与落档八件事的模板喂给 `planBookCreate`。
 *  口径：先拿当前书最近一份流程件（章清单按章号降序·第一份）；当前书没有流程件（把一本书清空重写这类状态·
 *        新书第一本）就退到 `项目.json` 登记的 `flowTemplate` 模板件——九步与落档八件事都从它种（状态重置、
 *        证据清空由 `planBookCreate` 那一侧做）：不然新书的流程面只剩九个空列，而页面上又没有「加事务」的入口
 *        （`POST /api/flowstep` 只认已有的 tid）。两份都读不到＝空表·只摆九步（旧口径）。
 *  限制：只读不写；模板路径从登记来（§8.5·不在这里写死），缺件／不合契约都显性记一行日志再退。 */
import type { ChapterFlowFile, FlowStep } from '@contracts';
import { chapterFlowFileSchema } from '@contracts';
import type { ServerContext } from '@server/context';

/** 落档八件事的单条（取流程件那一格数组的元素类型·`readonly` 只能加在数组上）。 */
type FlowEight = ChapterFlowFile['archiveEight'][number];

/** 一份流程模板＝九步（带事务）＋落档八件事。 */
export interface FlowTemplate {
    readonly steps: readonly FlowStep[];
    readonly eight: readonly FlowEight[];
}

/** 取这一本书该用的流程模板（当前书的流程件 → 登记里的模板件 → 空表）。 */
export async function flowTemplateOf(ctx: ServerContext): Promise<FlowTemplate> {
    const newest = ctx.registry.chaptersOf('flow')[0];
    if (newest !== undefined) {
        try {
            const value = (await ctx.store.readKind('flow', newest)).value;
            return { steps: value.steps, eight: value.archiveEight };
        } catch {
            // 那一份读不出（缺件或不合契约）：往下退到登记里的模板件。
        }
    }
    const tplRel = ctx.handle.file.flowTemplate;
    if (tplRel === '') {
        return { steps: [], eight: [] };
    }
    try {
        const parsed = chapterFlowFileSchema.safeParse(await ctx.store.readJson(ctx.handle.absOf(tplRel)));
        if (!parsed.success) {
            ctx.logger.warn('流程模板件不合契约，建书只摆九步', { path: tplRel });
            return { steps: [], eight: [] };
        }
        ctx.logger.info('建书用登记里的流程模板件', { path: tplRel, steps: parsed.data.steps.length });
        return { steps: parsed.data.steps, eight: parsed.data.archiveEight };
    } catch (error) {
        ctx.logger.info('没有流程模板件，建书只摆九步', {
            path: tplRel,
            error: error instanceof Error ? error.message : String(error),
        });
        return { steps: [], eight: [] };
    }
}

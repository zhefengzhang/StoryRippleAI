/** 建书／新章的流程模板取数（从 `features/book/register.ts` 拆出来：那一件拆前已过 400 行软上限）。
 *  使用时机：`writeBook` 排首章五件之前、`createChapter` 排新章五件之前都调 `flowTemplateOf(ctx)`，
 *        拿十一歩与落档清单的模板喂给 `planBookCreate`／`planChapterCreate`。
 *  口径（负责人 2026-11-26 定）：**通用模板件（`平台登记.json` 登记的 `flowTemplate`）就是流程真源**——
 *        十一歩与落档清单都从它种（状态重置、证据清空由 `planBookCreate` 那一侧做），不拿某一章的流程件当源头：
 *        那样流程会随章漂移，而页面上又没有「加事务」的入口（`POST /api/flowstep` 只认已有的 tid）。
 *        模板件不在位才退到当前书最近一份流程件兑底（章清单按章号降序·第一份）；两份都读不到＝空表·只摆十一歩。
 *  限制：只读不写；模板路径从登记来（§8.5·不在这里写死），缺件／不合契约都显性记一行日志再退。 */
import type { ChapterFlowFile, FlowStep } from '@contracts';
import { chapterFlowFileSchema } from '@contracts';
import type { ServerContext } from '@server/context';

/** 落档清单的单条（取流程件那一格数组的元素类型·`readonly` 只能加在数组上）。 */
type FlowEight = ChapterFlowFile['archiveEight'][number];

/** 一份流程模板＝十一歩（带事务）＋落档清单。 */
export interface FlowTemplate {
    readonly steps: readonly FlowStep[];
    readonly eight: readonly FlowEight[];
}

/** 取这一本书该用的流程模板（登记里的通用模板件 → 当前书的流程件兑底 → 空表）。 */
export async function flowTemplateOf(ctx: ServerContext): Promise<FlowTemplate> {
    const tplRel = ctx.handle.file.flowTemplate;
    if (tplRel !== '') {
        try {
            const parsed = chapterFlowFileSchema.safeParse(
                await ctx.store.readJson(ctx.handle.absOfRegistered(tplRel))
            );
            if (parsed.success) {
                ctx.logger.info('建书／建章用登记里的通用流程模板件', {
                    path: tplRel,
                    steps: parsed.data.steps.length,
                });
                return { steps: parsed.data.steps, eight: parsed.data.archiveEight };
            }
            ctx.logger.warn('流程模板件不合契约，退到当前书的流程件兑底', { path: tplRel });
        } catch (error) {
            ctx.logger.info('没有流程模板件，退到当前书的流程件兑底', {
                path: tplRel,
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }
    const newest = ctx.registry.chaptersOf('flow')[0];
    if (newest !== undefined) {
        try {
            const value = (await ctx.store.readKind('flow', newest)).value;
            return { steps: value.steps, eight: value.archiveEight };
        } catch {
            // 那一份读不出（缺件或不合契约）：往下摆光十一歩。
        }
    }
    return { steps: [], eight: [] };
}

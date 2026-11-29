/** 流程切片＝流程件 → 十一歩 × 事务行（每行带实体指纹 `h`）× 汇总计数（纯装配·不读盘）。
 *  使用时机：`GET /api/flow` 的投影；页面按行显示与翻状态，计数在这一处算一次（界面不再自己数·§十七 3）。
 *  限制：`h` 只由事务本体算出（先把行拷出来再挂 `h`，不把投影字段喂进指纹）；
 *        行形状一次写全（§十七 6）；件里的 `chapter` 是章号裸值，章名由调用方给（§8.5 归一）。 */
import type { ChapterFlowFile, ChapterName, FlowSlice, FlowStepView, FlowTaskView } from '@contracts';
import { digest } from '@runtime/core';
import { flowTaskHash } from './flowTaskHash';

export interface FlowSliceSources {
    readonly chapter: ChapterName;
    readonly flow: ChapterFlowFile;
}

/** 装配本章流程切片。 */
export function assembleFlowSlice(sources: FlowSliceSources): FlowSlice {
    const steps: FlowStepView[] = [];
    let openTasks = 0;
    let unknownTasks = 0;
    let naTasks = 0;
    for (const step of sources.flow.steps) {
        const tasks: FlowTaskView[] = [];
        for (const task of step.tasks) {
            tasks.push({ ...task, h: flowTaskHash(task) });
            if (task.state === 'todo' || task.state === 'partial') {
                openTasks += 1;
            } else if (task.state === 'unknown') {
                unknownTasks += 1;
            } else if (task.state === 'na') {
                naTasks += 1;
            }
        }
        steps.push({ id: step.id, name: step.name, state: step.state, tasks });
    }
    return {
        chapter: sources.chapter,
        currentStep: sources.flow.currentStep,
        designState: sources.flow.designState,
        archived: sources.flow.archived,
        steps,
        openTasks,
        unknownTasks,
        naTasks,
        archiveEightCount: sources.flow.archiveEight.length,
        breakpointPath: sources.flow.breakpointRef?.path ?? '',
        tokenMismatch: sources.flow.tokenCheck?.mismatch ?? [],
        rev: digest(sources.flow),
    };
}

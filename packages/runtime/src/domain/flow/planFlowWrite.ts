/** 翻一条流程事务状态的规则（旧基线 `set_flowstep` 同口径·纯函数·不读盘不写盘）。
 *  使用时机：服务端读到流程件现值后调这里，再由写回管道落盘（原子写 LF＋写前备份＋留痕）。
 *  限制：状态只允许 `done/partial/todo/na/unknown`；`evidence` 不带＝不动（与旧基线一致）；
 *        改到哪条事务就在哪条上写 `updatedAt`，同时把件级 `updatedAt` 一起写（旧口径两件都写）；
 *        入参是**件里原物**（`readKindRaw`·没套契约默认值）：`steps` 与每步的 `tasks` 都可能整个没有，
 *        缺格按空表算（否则一次写回就 500，而不是「没有这条事务」）；
 *        找不到件／找不到事务＝回错误文本（由服务端折成 400·界面直接呈·禁静默）。 */
import type { ChapterFlowFile, FlowState, FlowTask } from '@contracts';

/** 写入计划：成功＝改后的整件与被改的那条事务；失败＝错误文本。 */
export type FlowWritePlan = { ok: true; file: ChapterFlowFile; task: FlowTask } | { ok: false; reason: string };

export interface FlowWriteInput {
    /** 流程件的项目内相对路径（错误文本里要报得出是哪一件）。 */
    readonly relPath: string;
    /** 流程件现值（缺件＝null）。 */
    readonly current: ChapterFlowFile | null;
    readonly tid: string;
    readonly state: FlowState;
    /** 要改的证据文本；`null`＝不改这一项。 */
    readonly evidence: string | null;
    /** 写入时刻（与旧基线同格式·`core/stamp` 给）。 */
    readonly at: string;
}

const flowStateValues: readonly string[] = ['done', 'partial', 'todo', 'na', 'unknown'];

/** 生成写入计划（不改传入对象·返回深拷出来的新件）。 */
export function planFlowWrite(input: FlowWriteInput): FlowWritePlan {
    if (input.current === null) {
        return { ok: false, reason: `没有该章流程件：${input.relPath}` };
    }
    if (!flowStateValues.includes(input.state)) {
        return { ok: false, reason: `state 非法：${input.state}` };
    }
    const steps = input.current.steps ?? [];
    const file: ChapterFlowFile = {
        ...input.current,
        steps: steps.map((step) => ({ ...step, tasks: (step.tasks ?? []).map((task) => ({ ...task })) })),
    };
    let hit: FlowTask | undefined;
    for (const step of file.steps) {
        hit = step.tasks.find((task) => task.tid === input.tid);
        if (hit !== undefined) {
            break;
        }
    }
    if (hit === undefined) {
        return { ok: false, reason: `没有该事务 id：${input.tid}` };
    }
    hit.state = input.state;
    if (input.evidence !== null) {
        hit.evidence = input.evidence;
    }
    hit.updatedAt = input.at;
    file.updatedAt = input.at;
    return { ok: true, file, task: hit };
}

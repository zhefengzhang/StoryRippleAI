/** 建书＝排一次「新书登记＋首章四件」的落盘计划（旧基线 `tools/viz_server.py:1084 _post_api_studio_book` 同口径）。
 *  使用时机：`POST /api/book` 的处理器（用例名 `writeBook`）。
 *  限制：纯函数（不碰盘）·`op` 只支持 `create`，`switch` 由处理器走另一条链（切书·P6）；
 *        书名不足 2 个字＝错（旧句「书名至少 2 个字」）；目录名＝把书名里的路径非法字符换成 `-`、截 40 字，
 *        取不出可用片段时退回 `book-<时刻>`；`id`＝`b-<片段>`；已登记过同一本书＝错（旧句「这本书的目录已存在（books/…）」·
 *        盘上已存在由处理器校同一句）；首章子件的形状与 `_guide` 行照旧基线一份不改。
 *        旧基线只种四件（剧情／骨架／正文／状态）——新平台多种一份流程件：不种就没有任何一屏能把九步建出来，
 *        台面「创作流程」面只能报「取不到这一章的流程件」（负责人 2026-11-23 判）；九步与事务从当前书最近一份流程件拿（模板在盘上·代码不再写一份）。 */
import type { BooksFile, FlowStep } from '@contracts';
import { stepNames } from '@contracts';

export interface BookCreatePlanInput {
    /** 书目登记件里原物（`readKindRaw`）。 */
    readonly current: BooksFile;
    readonly title: string;
    readonly meta?: Record<string, unknown> | undefined;
    /** 退回目录名用的时刻（本地分钟精度·与旧基线 `now()` 同格式）。 */
    readonly at: string;
    /** 九步模板＝当前书最近一份流程件的 `steps`（事务带 tid／title／owner·状态重置、证据清空）；空表＝只摆九步、不带事务。 */
    readonly flowTemplate?: readonly FlowStep[] | undefined;
}

export interface BookSeed {
    /** 相对项目根的落盘路径（`<书目录>/章节创作/第1章×.json`）。 */
    readonly relPath: string;
    readonly value: Record<string, unknown>;
}

export interface BookCreatePlan {
    /** 非空＝这一笔落不下去（400／409 由调用侧按旧文案折状态码）。 */
    readonly error: string;
    readonly id: string;
    readonly dir: string;
    readonly slug: string;
    readonly firstChapter: string;
    /** 排好的新书目登记（追加这一本并把 `cur` 指过去·旧基线同口径）。 */
    readonly next: BooksFile;
    readonly seeds: readonly BookSeed[];
}

const firstChapter = '第1章';

/** 章件开头的 `_guide` 键（旧基线里给创作侧看的写入方提示）：键名不是标识符·用计算键写进去（命名基线只管标识符）。 */
const guideKey = '_guide';

/** 书目里书的目录名：非法字符换 `-`、截 40 字（旧基线 `re.sub(...).strip('-')[:40]` 同口径）。 */
export function bookSlug(title: string, at: string): string {
    const flat = title
        .trim()
        .replace(/[\\/:*?"<>| ]+/g, '-')
        .replace(/^-+/, '')
        .replace(/-+$/, '')
        .slice(0, 40);
    return flat === '' ? `book-${at}` : flat;
}

/** 首章四件的形状（照旧基线一份不改·`_guide` 行是给创作侧看的写入方提示）。 */
function firstChapterSeeds(dir: string, flowTemplate: readonly FlowStep[], at: string): BookSeed[] {
    const base = `${dir}/章节创作`;
    return [
        {
            relPath: `${base}/${firstChapter}剧情.json`,
            value: {
                [guideKey]: '本章剧情件：scenes/beats 与本章要点；写入方＝剧情总监。',
                chapter: firstChapter,
                designState: true,
                schemaVersion: 4,
                scenes: [{ id: '1', label: '批1', name: '', time: '', beats: [] }],
            },
        },
        {
            relPath: `${base}/${firstChapter}骨架.json`,
            value: {
                [guideKey]: '本章骨架件：候选与选型；写入方＝剧情总监（候选）与负责人（选型）。',
                schemaVersion: 1,
                chapter: firstChapter,
                options: [],
                choice: null,
                batches: [],
            },
        },
        {
            relPath: `${base}/${firstChapter}正文.json`,
            value: {
                [guideKey]: '本章正文件：paras 按文档顺序（pid／t／h）；写入方＝作家会话。',
                schemaVersion: 1,
                chapter: firstChapter,
                title: '',
                paras: [],
                stats: { chars: 0, paras: 0, dlg: 0, inner: 0 },
            },
        },
        {
            relPath: `${base}/${firstChapter}状态.json`,
            value: {
                [guideKey]: '本章状态件：断点令牌 token 与落档读数；写入方＝剧情总监。',
                schemaVersion: 1,
                chapter: firstChapter,
                token: { beats: 0, delivered: 0, chars: 0, paras: 0 },
                openItems: [],
                review: [],
                weakSpots: [],
                mechCheck: {},
                authorFixed: [],
                lessons: [],
                alerts: [],
            },
        },
        { relPath: `${base}/${firstChapter}流程.json`, value: flowSeedValue(firstChapter, flowTemplate, at) },
    ];
}

/** 新章的流程件：九步与事务从模板拿（模板在盘上·代码不再写一份），状态一律回 `todo`、证据清空。
 *  没模板时退到 `stepNames` 那九步不带事务——流程面还是摆得出九列，不至于报「取不到流程件」。 */
function flowSeedValue(chapter: string, template: readonly FlowStep[], at: string): Record<string, unknown> {
    const steps: readonly FlowStep[] =
        template.length > 0
            ? template
            : stepNames.map((name, index) => ({ id: index + 1, name, state: 'todo' as const, tasks: [] }));
    return {
        [guideKey]:
            '本章流程件：九步流程及其事务（steps 每步 tasks 带 tid／title／state／owner／evidence）、currentStep、archiveEight。写入方＝负责人（页面九步窗）。',
        schemaVersion: 2,
        chapter,
        designState: true,
        archived: false,
        currentStep: 1,
        steps: steps.map((step) => ({
            id: step.id,
            name: step.name,
            state: 'todo',
            tasks: step.tasks.map((task) => ({
                tid: task.tid,
                title: task.title,
                state: 'todo',
                owner: task.owner,
                evidence: '',
            })),
        })),
        archiveEight: [],
        updatedAt: at,
    };
}

/** 排一次建书：登记追加＋`cur` 指过去＋首章五件（落盘由处理器做）。 */
export function planBookCreate(input: BookCreatePlanInput): BookCreatePlan {
    const empty: BookCreatePlan = {
        error: '',
        id: '',
        dir: '',
        slug: '',
        firstChapter,
        next: input.current,
        seeds: [],
    };
    const title = input.title.trim();
    if (title.length < 2) {
        return { ...empty, error: '书名至少 2 个字' };
    }
    const slug = bookSlug(title, input.at);
    const dir = `books/${slug}`;
    const id = `b-${slug.slice(0, 40)}`;
    if (input.current.books.some((book) => book.dir === dir || book.id === id)) {
        return { ...empty, error: `这本书的目录已存在（${dir}）` };
    }
    const row = {
        id,
        title,
        dir,
        meta: input.meta ?? {},
    };
    return {
        error: '',
        id,
        dir,
        slug,
        firstChapter,
        next: { ...input.current, cur: id, books: [...input.current.books, row] },
        seeds: firstChapterSeeds(dir, input.flowTemplate ?? [], input.at),
    };
}

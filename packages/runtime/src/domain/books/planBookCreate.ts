/** 建书＝排一次「新书登记＋首章四件」的落盘计划（旧基线 `tools/viz_server.py:1084 _post_api_studio_book` 同口径）。
 *  使用时机：`POST /api/book` 的处理器（用例名 `writeBook`）。
 *  限制：纯函数（不碰盘）·`op` 只支持 `create`，`switch` 由处理器走另一条链（切书·P6）；
 *        书名不足 2 个字＝错（旧句「书名至少 2 个字」）；目录名＝把书名里的路径非法字符换成 `-`、截 40 字，
 *        取不出可用片段时退回 `book-<时刻>`；`id`＝`b-<片段>`；已登记过同一本书＝错（旧句「这本书的目录已存在（books/…）」·
 *        盘上已存在由处理器校同一句）；首章子件的形状与 `_guide` 行照旧基线一份不改。
 *        旧基线只种四件（剧情／骨架／正文／状态）——新平台多种一份流程件：不种就没有任何一屏能把九步建出来，
 *        台面「创作流程」面只能报「取不到这一章的流程件」（负责人 2026-11-23 判）；九步与事务从当前书最近一份流程件拿（模板在盘上·代码不再写一份）；
 *        当前书没有流程件（把一本书清空重写这类状态）就退到 `平台登记.json` 登记的 `flowTemplate` 模板件·落档八件事同源。
 *        建书目录可由 `dir` 指定（§4 Q(a)·2026-11-26 判）：只认项目根内的相对路径·不许 `..`／绝对路径／盘符；
 *        空＝沿用 `books/<书名>`。`id` 仍按书名生成（目录改名不改 id 规则）。 */
import type { BenchmarkBook, BooksFile, ChapterFlowFile, CreationModeInput, FlowStep } from '@contracts';
import { normalizeCreationMode, stepNames } from '@contracts';

export interface BookCreatePlanInput {
    /** 书目登记件里原物（`readKindRaw`）。 */
    readonly current: BooksFile;
    readonly title: string;
    readonly meta?: Record<string, unknown> | undefined;
    /** 退回目录名用的时刻（本地分钟精度·与旧基线 `now()` 同格式）。 */
    readonly at: string;
    /** 九步模板＝当前书最近一份流程件的 `steps`（事务带 tid／title／owner·状态重置、证据清空）；空表＝只摆九步、不带事务。 */
    readonly flowTemplate?: readonly FlowStep[] | undefined;
    /** 落档八件事模板＝同一份模板件里的 `archiveEight`（条数与标题按它种·状态重置、证据清空）；空表＝新章这一格为空。 */
    readonly flowTemplateEight?: readonly FlowEight[] | undefined;
    /** 建书时指定的**父目录**（系统文件夹窗口选来的那个目录）：书目录建在它下面·以书名命名。
     *  空＝父目录是项目内的 `books`（旧口径 `books/<书名>`）。工作区之内或之外都行（§4 Q(a)·2026-11-26 判）。 */
    readonly dir?: string | undefined;
    /** 创作模式（原创／二创／穿越／重生·中文存·负责人 2026-11-28 定）·卡片上选的·随书目那一行落（每本书一份·旧英文写法进来当场归一成中文）。 */
    readonly creationMode?: CreationModeInput | undefined;
    /** 对标书籍（书名＋本机那份书档）·同样随那一行落。 */
    readonly benchmarks?: readonly BenchmarkBook[] | undefined;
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

/** 落档八件事的单条（模板与种子都用它）：取流程件那一格数组的元素类型（`readonly` 只能加在数组上）。 */
type FlowEight = ChapterFlowFile['archiveEight'][number];

/** 章件开头的 `_guide` 键（旧基线里给创作侧看的写入方提示）：键名不是标识符·用计算键写进去（命名基线只管标识符）。
 *  正文那一件不带这一行（负责人 2026-11-28 定：正文只存文字本体，写入形状见 `reference/章件格式.md` 与契约）。 */
const guideKey = '_guide';

/** 正文件不带 `_guide`：正文只存文字本体（负责人 2026-11-28 定）。写入形状（`pid`／`t`／`h` 三格、`stats` 两格）
 *  写在契约与 `reference/章件格式.md` 里——件里不再自背一段说明书，也不再提台词／心理标记那几格（已退）。 */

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

/** 首章六件加本书世界观（照旧基线一份不改·`_guide` 行是给创作侧看的写入方提示）：
 *  剧情／骨架／正文／状态／流程＋本章伏笔账（`{chapter}伏笔.json`·§5 第 12 条·空 `rows` 起步）
 *  ＋世界观（`世界观.json`·一本书一份·机制公理层·v2 事实档形状·字段齐全空着）。
 *  建章走同一份 `chapterSeeds`（不另写一套·两处落盘同一把尺）。 */
function chapterSeeds(
    chapter: string,
    dir: string,
    flowTemplate: readonly FlowStep[],
    flowTemplateEight: readonly FlowEight[],
    at: string
): BookSeed[] {
    const base = `${dir}/章节创作`;
    return [
        {
            relPath: `${base}/${chapter}剧情.json`,
            value: {
                [guideKey]: '本章剧情件：scenes/beats 与本章要点；写入方＝剧情总监。',
                chapter,
                designState: true,
                schemaVersion: 4,
                scenes: [{ id: '1', label: '批1', name: '', time: '', beats: [] }],
            },
        },
        {
            relPath: `${base}/${chapter}骨架.json`,
            value: {
                [guideKey]: '本章骨架件：候选与选型；写入方＝剧情总监（候选）与负责人（选型）。',
                schemaVersion: 1,
                chapter,
                options: [],
                choice: null,
                batches: [],
            },
        },
        {
            relPath: `${base}/${chapter}正文.json`,
            value: {
                schemaVersion: 1,
                chapter,
                title: '',
                paras: [],
                stats: { chars: 0, paras: 0 },
            },
        },
        {
            relPath: `${base}/${chapter}状态.json`,
            value: {
                [guideKey]: '本章状态件：断点令牌 token 与落档读数；写入方＝剧情总监。',
                schemaVersion: 1,
                chapter,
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
        {
            relPath: `${base}/${chapter}流程.json`,
            value: flowSeedValue(chapter, flowTemplate, flowTemplateEight, at),
        },
        {
            relPath: `${base}/${chapter}伏笔.json`,
            value: {
                [guideKey]:
                    '本章伏笔账：rows 每条带 id（F-N·本章内唯一）／content／setup／progress／state（open／advancing／closed／voided）。写入方＝剧情总监（落条目）与负责人（页面翻状态）。',
                schemaVersion: 1,
                chapter,
                rows: [],
                updatedAt: at,
            },
        },
    ];
}

/** 本书世界观种子（v2 事实档形状·字段齐全·值都空着·`_guide` 行是给创作侧看的写入方提示）。
 *  字段照 `factDocSchema`：`voice`／`limits`／`knowledge` 三段文本·`appears`／`acts`／`cites` 进图的三族边·
 *  `facts` 一条一节·`openQuestions` 未给保护区·缺了哪个字段屏上就没哪一格（负责人 2026-11-26：留空没事·字段要有）。 */
function worldviewSeed(dir: string): BookSeed {
    return {
        relPath: `${dir}/世界观.json`,
        value: {
            [guideKey]:
                '本书世界观（机制公理层）：facts 一条一节·key 带节号。写入方＝剧情总监（落机制）与负责人（页面改）。',
            schemaVersion: 1,
            docType: 'fact',
            id: '世界观',
            type: 'ruleset',
            name: '世界观',
            aliases: [],
            firstChapter: '',
            visibility: 'written',
            appears: [],
            acts: [],
            cites: [],
            facts: [],
            openQuestions: [],
            voice: '',
            limits: '',
            knowledge: '',
            sourcePath: '',
            sectionsCovered: [],
            note: '机制公理层：facts 一条一节·key 带节号。',
        },
    };
}

/** 新章的流程件：九步与事务从模板拿（模板在盘上·代码不再写一份），状态一律回 `todo`、证据清空。
 *  落档八件事同这一份模板拿（同一把尺：只留 id／title、状态重置、证据清空）。
 *  没模板时退到 `stepNames` 那九步不带事务——流程面还是摆得出九列，不至于报「取不到流程件」。 */
function flowSeedValue(
    chapter: string,
    template: readonly FlowStep[],
    eight: readonly FlowEight[],
    at: string
): Record<string, unknown> {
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
        archiveEight: eight.map((item) => ({ id: item.id, title: item.title, state: 'todo' as const, evidence: '' })),
        updatedAt: at,
    };
}

/** 目录名里不许出现的字符（盘上落不下来的那批：`< > : " | ? *`）。盘符那一段不算·它是路径的一部分。 */
const illegalDirChars = /[<>:"|?*]/;

/** 段名里有没有控制字符（码位 0–31：盘上与 JSON 都不认）。 */
function hasControlChar(segment: string): boolean {
    for (const char of segment) {
        const code = char.codePointAt(0) ?? 0;
        if (code < 32) {
            return true;
        }
    }
    return false;
}

/** 目录的判定：绝对路径（系统文件夹窗口选来的·工作区内外都行）或项目内相对路径，都行。
 *  返回 `{ dir }`＝通过（`dir` 已归一）；返回 `{ error }`＝不通过（文案说清是哪个值不对）。 */
function checkBookDir(raw: string): { dir: string; error: string } {
    const trimmed = raw.trim();
    if (trimmed === '') {
        return { dir: '', error: '' };
    }
    const isAbs = /^[A-Za-z]:[\\/]/.test(trimmed) || trimmed.startsWith('/') || trimmed.startsWith('\\');
    const body = trimmed.replace(/[\\/]+$/, '');
    const segments = body.split(/[\\/]/);
    // 盘符那一段（`D:`）是路径的一部分·不算非法字符·也不当目录名的一部分。
    const hasDrive = /^[A-Za-z]:$/.test(segments[0] ?? '');
    for (const [index, segment] of segments.entries()) {
        if (segment === '') {
            if (isAbs) {
                continue;
            }
            return { dir: '', error: `目录「${trimmed}」里有空的一段（路径不能出现连续分隔符或空段）` };
        }
        if (segment === '.' || segment === '..') {
            return { dir: '', error: `目录「${trimmed}」里有「${segment}」这一段——路径里不该有它` };
        }
        if (hasDrive && index === 0) {
            continue;
        }
        if (illegalDirChars.test(segment) || hasControlChar(segment)) {
            return { dir: '', error: `目录「${trimmed}」里的「${segment}」含盘上不能用的字符` };
        }
    }
    if (isAbs) {
        // 绝对路径（文件夹窗口选来的）一律归成正斜杠：Windows 弹窗回的是反斜杠，
        // 再和代码里拼的 `/` 接起来就是 `D:\Work\Git/仙管所` 这种混写（书目里真出过）。
        // 落盘与解析同一把尺：登记里只存正斜杠形，读侧（`absOfBook`／`useBook`）本来就两种都认。
        return { dir: body.replace(/[\\/]+/g, '/'), error: '' };
    }
    return { dir: segments.join('/'), error: '' };
}

/** 排一次建书：登记追加＋`cur` 指过去＋首章六件（落盘由处理器做）。 */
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
    const asked = checkBookDir(input.dir ?? '');
    if (asked.error !== '') {
        return { ...empty, error: asked.error };
    }
    // `dir` 是**父目录**（系统文件夹窗口选来的那个目录）：书目录在它下面·以书名命名。
    // 不选＝父目录是项目内的 `books`·书目录是 `books/<书名>`（旧口径一份不改）。
    const parent = asked.dir === '' ? 'books' : asked.dir.replace(/\/+$/, '');
    const dir = `${parent}/${slug}`;
    const id = `b-${slug.slice(0, 40)}`;
    if (input.current.books.some((book) => book.dir === dir)) {
        return { ...empty, error: `这本书的目录已存在（${dir}）` };
    }
    if (input.current.books.some((book) => book.id === id)) {
        return { ...empty, error: `已经有一本同名书了（${title}）——换个书名，或指定别的目录` };
    }
    const row = {
        id,
        title,
        dir,
        meta: input.meta ?? {},
        creationMode: normalizeCreationMode(input.creationMode ?? '原创'),
        benchmarks: [...(input.benchmarks ?? [])],
    };
    return {
        error: '',
        id,
        dir,
        slug,
        firstChapter,
        next: { ...input.current, cur: id, books: [...input.current.books, row] },
        seeds: [
            ...chapterSeeds(firstChapter, dir, input.flowTemplate ?? [], input.flowTemplateEight ?? [], input.at),
            worldviewSeed(dir),
        ],
    };
}

/** 建一章（负责人 2026-11-26 定：不再走会话请求·页面点「＋ 新章」直接按常见新章流程落六件）。
 *  章名自动排下一个号（`第N章`·从已有章号里数·不再默认造序章）；落盘与建书首章同一份 `chapterSeeds`。 */
export interface ChapterCreatePlanInput {
    /** 当前书的目录（相对项目根·或库外绝对路径）。 */
    readonly dir: string;
    /** 已有的章名清单（扫盘现算·用来数下一个号）。 */
    readonly existing: readonly string[];
    readonly flowTemplate?: readonly FlowStep[] | undefined;
    readonly flowTemplateEight?: readonly FlowEight[] | undefined;
    readonly at: string;
}

export interface ChapterCreatePlan {
    readonly error: string;
    readonly chapter: string;
    readonly seeds: readonly BookSeed[];
}

/** 下一个章名：`第N章` 取现有最大 N＋1；没有编号章从 1 起。 */
export function nextChapterName(existing: readonly string[]): string {
    let max = 0;
    for (const name of existing) {
        const hit = /^第(\d+)章$/.exec(name.trim());
        if (hit !== null) {
            max = Math.max(max, Number(hit[1]));
        }
    }
    return `第${max + 1}章`;
}

export function planChapterCreate(input: ChapterCreatePlanInput): ChapterCreatePlan {
    const chapter = nextChapterName(input.existing);
    if (input.existing.includes(chapter)) {
        return { error: `这一章已经在盘上了（${chapter}）`, chapter: '', seeds: [] };
    }
    return {
        error: '',
        chapter,
        seeds: chapterSeeds(chapter, input.dir, input.flowTemplate ?? [], input.flowTemplateEight ?? [], input.at),
    };
}

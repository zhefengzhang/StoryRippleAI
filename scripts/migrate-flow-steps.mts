/** 把存量章级流程件对齐到 `templates/流程模板.json`（步序改了以后跑这一件·方案与验收＝`docs/flow-steps-plan.md`）。
 *  做四件事：① 旧件先挪进 `<备份目录>/流程重种/<书目录名>/` 归档（不销毁·可撤销）；
 *  ② 已有的账按**步名与事务标题对齐**平移：改名不改义的步与事务走别名表，翻过的状态与证据一字不改跟着走；
 *  ③ 模板里新增的步（旧件没有对应步）按规则插：它后面第一个对得上的旧步已经翻过＝插 `na`（不适用·那一关在旧流程里没走过），
 *     还没走到＝插 `todo`；
 *  ④ `schemaVersion` 取模板现值、`updatedAt` 刷成本时刻，`archiveEight` 按模板换标题、状态按 id 保住，其余键与键序原样带过。
 *  使用时机：`node scripts/migrate-flow-steps.mts [--project <平台仓根>] [--book <书目录>] [--dry-run]`。
 *  限制：只动「步数或事务号与模板对不上」的件，已经对上的跳过（可反复跑）；
 *        模板里没有的旧步与旧事务不带走，逐条报出来（旧件在归档里拿得回）；
 *        落盘照件里原有排版（缩进／末尾换行／换行种类），脚本侧不引 runtime（同 `migrate-review-inline.mts` 的做法）。 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

interface FlowTask {
    tid: string;
    title: string;
    state: string;
    owner: string;
    evidence: string;
    updatedAt?: string;
}

interface FlowStep {
    id: number;
    name: string;
    state: string;
    tasks: FlowTask[];
}

interface FlowEight {
    id: string;
    title: string;
    state: string;
    evidence: string;
}

interface JsonStyle {
    indent: number;
    trailingNewline: boolean;
    eol: '\n' | '\r\n';
}

/** `平台登记.json` 里这一脚本要用的三样（其余键不管）。 */
interface RegistryFile {
    flowTemplate?: string;
    backup?: string;
    books?: { dir?: string }[];
}

/** 旧步名 → 模板步名：改名不改义、或整步并进别处的，都在这张表里说清（不在代码里猜）。
 *  **表的目标列必须是模板里现存的步名**（跑之前用 `--dry-run` 看「落下的旧事务」应为 0）——
 *  目标名随模板改过一次就得跟着改，否则旧账默默落不进来（2026-12-10 踩过：12 份里 3 份丢了 21 条事务）。 */
const stepAliases: ReadonlyArray<readonly [string, string]> = [
    // 十二歩 → 十三歩：偏好迭代那一轮从骨架单独一轮改成「骨架与剧情」合轮。
    ['修缮迭代章节创作偏好（骨架轮）', '修缮迭代章节创作偏好（骨架与剧情轮）'],
    // 十三歩 → 十一歩：两步删掉、骨架轮改名、入档与剧情产出并成一步。
    ['修缮迭代章节创作偏好（骨架与剧情轮）', '修缮迭代章节创作偏好（骨架轮）'],
    ['剧情设计', ''],
    ['负责人验收剧情', ''],
    ['正文入档并回改设计件', '正文入档·回改设计件·生成章节剧情'],
    ['生成章节剧情', '正文入档·回改设计件·生成章节剧情'],
];

/** 旧事务标题 → 模板事务标题（同一条账换个说法·状态跟着走）。
 *  同样：目标必须是模板里现存的标题；目标写空串＝这一条旧账不要了（模板里删了对应的事），跑完会报在「落下」里。 */
const taskAliases: ReadonlyArray<readonly [string, string]> = [
    // 十三歩时代的正文那一拍（改名的两版都要收）。
    ['一次成稿（按选定骨架拍＋已验收世界观口径）', '按已验收剧情件逐拍一次成稿（第N章正文.json）'],
    [
        '按已验收剧情件逐拍一次成稿（第N章正文.json）',
        '读已验收骨架＋已验收世界观，在脑内把骨架修缮成可直接执笔的内容（不另落剧情设计件），再分批写正文（第N章正文.json）',
    ],
    // 偏好迭代的那一条（骨架轮先改过一次名）。
    ['方向·胜法·代价偏好落偏好档', '方向·胜法·代价与逐拍取舍偏好落偏好档'],
    ['方向·胜法·代价与逐拍取舍偏好落偏好档', '方向·胜法·代价与骨架取舍偏好落偏好档'],
    // 剧情件相关那几条：十三歩时代分在「按正文回改」与「生成章节剧情」两步，现在并进第⑪步。
    [
        '按已入档正文反推逐拍落 第N章剧情.json（paraIds 锚段）',
        '章节剧情产出：按验收过关的正文反推逐拍、定稿落 第N章剧情.json（与 11-2 一并做·只记实际发生的事）',
    ],
    [
        '剧情件按正文回改（补 paraIds 锚段·拍与实际发生对齐·不另设验收）',
        '世界观.json 回改＋本章相关设计件按正文回改转定稿（剧情件补 paraIds 锚段·骨架与状态件跟着对齐）',
    ],
    [
        '五库回写＋世界观.json 回改＋设计件转定稿',
        '世界观.json 回改＋本章相关设计件按正文回改转定稿（剧情件补 paraIds 锚段·骨架与状态件跟着对齐）',
    ],
    [
        '世界观.json 回改＋本章相关设计件按正文回改转定稿（剧情件补 paraIds 锚段·骨架与状态件跟着对齐）',
        '世界观.json 回改＋本章相关设计件按正文回改转定稿（骨架与状态件跟着对齐）',
    ],
    // 已退役的事（模板里没有）：明说不要了，跑完会报在「落下」里。
    ['机械核对值（style_check.py --compare）', ''],
    ['可视化同步', ''],
    ['图谱同步（本章覆盖进图）', ''],
];

/** 按表换算一个名字（不在表里就原样回）。 */
/** 按表换算一个名字（不在表里就原样回）。
 *  表的左边可以写“上一版的名字”：这里会沿链一直查到没有再能换算的为止（最多 8 跳，防写错成环卡死）。
 *  查到空串＝这一条已退役（模板里没有对应的事），调用侧会把它归入“落下”。 */
function aliasOf(table: ReadonlyArray<readonly [string, string]>, key: string): string {
    let current = key;
    for (let hop = 0; hop < 8; hop += 1) {
        let next: string | null = null;
        for (const [from, to] of table) {
            if (from === current) {
                next = to;
                break;
            }
        }
        if (next === null) {
            return current;
        }
        if (next === '') {
            return '';
        }
        current = next;
    }
    return current;
}

function flagValue(name: string): string | null {
    const argv = process.argv.slice(2);
    const index = argv.indexOf(name);
    if (index >= 0) {
        return argv[index + 1] ?? null;
    }
    const inline = argv.find((item) => item.startsWith(`${name}=`));
    return inline === undefined ? null : inline.slice(name.length + 1);
}

/** 样式探测与渲染＝`packages/runtime/src/infra/atomicWriteLf.ts` 同一口径的最小版（脚本侧不引 runtime）。 */
function detectJsonStyle(text: string): JsonStyle {
    const lines = text.split('\n');
    let indent = 0;
    for (let i = 1; i < lines.length; i += 1) {
        const line = lines[i] ?? '';
        const spaces = line.length - line.trimStart().length;
        if (line.trim() !== '' && spaces > 0) {
            indent = spaces;
            break;
        }
    }
    const crlf = (text.match(/\r\n/g) ?? []).length;
    const bareLf = (text.match(/(?<!\r)\n/g) ?? []).length;
    return {
        indent: indent > 0 && indent <= 8 ? indent : lines.length > 1 ? 2 : 0,
        trailingNewline: text.endsWith('\n'),
        eol: crlf > 0 && crlf >= bareLf ? '\r\n' : '\n',
    };
}

function renderJson(value: unknown, style: JsonStyle): string {
    const text = JSON.stringify(value, null, style.indent);
    const withTail = style.trailingNewline ? `${text}\n` : text;
    return style.eol === '\r\n' ? withTail.replace(/\n/g, '\r\n') : withTail;
}

/** 写也要原子（D-31）：同名临时件＋rename，半截的流程件会让下一次读直接崩。 */
async function writeAtomic(absPath: string, text: string): Promise<void> {
    const temp = `${absPath}.tmp`;
    await writeFile(temp, text, 'utf8');
    renameSync(temp, absPath);
}

/** 本地分钟精度时刻（与平台侧 `nowStamp()` 同格式·件里 `updatedAt` 用它）。 */
function nowStamp(): string {
    const d = new Date();
    const p = (n: number): string => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** 模板步名（含别名换算）：旧步按这一把尺对到模板步上。 */
function templateNameOf(stepName: string): string {
    return aliasOf(stepAliases, stepName);
}

/** 模板与现件对不对得上：步数＋步号＋事务号三样全一致才算对上（对不上的才迁）。 */
function matchesTemplate(steps: readonly FlowStep[], template: readonly FlowStep[]): boolean {
    if (steps.length !== template.length) {
        return false;
    }
    for (let i = 0; i < steps.length; i += 1) {
        const mine = steps[i];
        const want = template[i];
        if (mine === undefined || want === undefined || mine.id !== want.id) {
            return false;
        }
        const mineTids = (mine.tasks ?? []).map((task) => task.tid).join(',');
        const wantTids = (want.tasks ?? []).map((task) => task.tid).join(',');
        if (mineTids !== wantTids) {
            return false;
        }
    }
    return true;
}

/** 多条旧步并到同一条模板步时，步级状态取「走得最远」的那一条。 */
function strongest(states: readonly string[]): string {
    if (states.includes('done')) {
        return 'done';
    }
    if (states.includes('partial')) {
        return 'partial';
    }
    if (states.includes('unknown')) {
        return 'unknown';
    }
    if (states.includes('na')) {
        return 'na';
    }
    return 'todo';
}

interface AlignReport {
    /** 模板里没有、被落下的旧步与旧事务（逐条报出来·旧件在归档里拿得回）。 */
    dropped: string[];
    /** 插进去并标了 `na` 的模板步号。 */
    naSteps: number[];
    carriedTasks: number;
    carriedMarks: number;
}

/** 按名对齐一份流程件：状态与证据跟着走，模板新增的按规则插，对不上的旧账报出来。 */
function alignToTemplate(
    current: Record<string, unknown>,
    template: Record<string, unknown>,
    at: string
): { value: Record<string, unknown>; report: AlignReport } {
    const oldSteps = (current['steps'] ?? []) as FlowStep[];
    const templateSteps = (template['steps'] ?? []) as FlowStep[];
    const report: AlignReport = { dropped: [], naSteps: [], carriedTasks: 0, carriedMarks: 0 };
    /** 模板步名 → 对到它的旧步（可能多条·合并情形）。 */
    const oldByName = new Map<string, FlowStep[]>();
    for (const step of oldSteps) {
        const key = templateNameOf(step.name);
        const list = oldByName.get(key) ?? [];
        list.push(step);
        oldByName.set(key, list);
    }
    /** 先把「插进步」的 na／todo 判出来：看它后面第一个对得上号的模板步有没有翻过账。 */
    const insertedState = new Map<number, string>();
    for (let i = 0; i < templateSteps.length; i += 1) {
        const step = templateSteps[i];
        if (step === undefined || oldByName.has(step.name)) {
            continue;
        }
        let state = 'todo';
        for (let j = i + 1; j < templateSteps.length; j += 1) {
            const next = templateSteps[j];
            if (next === undefined || !oldByName.has(next.name)) {
                continue;
            }
            const carried = (oldByName.get(next.name) ?? []).flatMap((one) => one.tasks ?? []);
            if (carried.some((task) => task.state !== 'todo')) {
                state = 'na';
            }
            break;
        }
        insertedState.set(step.id, state);
        if (state === 'na') {
            report.naSteps.push(step.id);
        }
    }
    /** 旧事务按「标题（含别名）」排队，模板按序取第一条没被占用的。 */
    const pool = new Map<string, FlowTask[]>();
    for (const step of oldSteps) {
        for (const task of step.tasks ?? []) {
            const key = aliasOf(taskAliases, task.title);
            const list = pool.get(key) ?? [];
            list.push(task);
            pool.set(key, list);
        }
    }
    const steps: FlowStep[] = templateSteps.map((step) => {
        const matchedOld = oldByName.get(step.name) ?? [];
        const tasks = (step.tasks ?? []).map((task) => {
            const key = aliasOf(taskAliases, task.title);
            const queue = pool.get(key);
            const mine = queue === undefined ? undefined : queue.shift();
            if (mine !== undefined) {
                report.carriedTasks += 1;
                if (mine.state !== 'todo' || (mine.evidence ?? '') !== '') {
                    report.carriedMarks += 1;
                }
                return { ...mine, tid: task.tid, title: task.title, owner: task.owner || mine.owner };
            }
            const state = insertedState.get(step.id) ?? 'todo';
            return { tid: task.tid, title: task.title, state, owner: task.owner, evidence: '' };
        });
        const state =
            matchedOld.length > 0
                ? strongest(matchedOld.map((one) => one.state))
                : (insertedState.get(step.id) ?? 'todo');
        return { id: step.id, name: step.name, state, tasks };
    });
    for (const queue of pool.values()) {
        for (const left of queue) {
            report.dropped.push(`${left.tid}·${left.title}`);
        }
    }
    const oldEight = (current['archiveEight'] ?? []) as FlowEight[];
    const templateEight = (template['archiveEight'] ?? []) as FlowEight[];
    const oldEightById = new Map(oldEight.map((item) => [item.id, item]));
    const next: Record<string, unknown> = { ...current };
    next['schemaVersion'] = template['schemaVersion'] ?? 5;
    next['steps'] = steps;
    next['archiveEight'] = templateEight.map((item) => {
        const mine = oldEightById.get(item.id);
        return mine === undefined
            ? { id: item.id, title: item.title, state: 'todo', evidence: '' }
            : { ...mine, title: item.title };
    });
    next['updatedAt'] = at;
    return { value: next, report };
}

/** 旧件归档：`<备份目录>/流程重种/<书目录名>/<文件名>`（同名不覆盖·撞了就加序号）。
 *  备份目录可能跟书不在同一个盘（书在 D:、数据家在 C:）——`rename` 跳盘会 `EXDEV`，
 *  那一步改成「先复制再删原件」（复制成功才删真件·不留半截的归档）。 */
function archiveOld(backupRoot: string, bookName: string, fileName: string, absPath: string): string {
    const dir = path.join(backupRoot, '流程重种', bookName);
    mkdirSync(dir, { recursive: true });
    let target = path.join(dir, fileName);
    for (let n = 1; existsSync(target); n += 1) {
        target = path.join(dir, `${fileName}.${n}`);
    }
    try {
        renameSync(absPath, target);
    } catch (error) {
        const code = (error as { code?: string }).code;
        if (code !== 'EXDEV') {
            throw error;
        }
        copyFileSync(absPath, target);
        unlinkSync(absPath);
    }
    return target;
}

async function main(): Promise<number> {
    const project = path.resolve(flagValue('--project') ?? path.resolve(import.meta.dirname, '..'));
    const dryRun = process.argv.includes('--dry-run');
    const registryPath = path.join(project, '平台登记.json');
    if (!existsSync(registryPath)) {
        console.error(`没有平台登记件：${registryPath}`);
        return 2;
    }
    const registry = JSON.parse(readFileSync(registryPath, 'utf8')) as RegistryFile;
    const templatePath = path.resolve(registry.flowTemplate ?? path.join(project, 'templates/流程模板.json'));
    if (!existsSync(templatePath)) {
        console.error(`流程模板件不在：${templatePath}`);
        return 2;
    }
    const template = JSON.parse(readFileSync(templatePath, 'utf8')) as Record<string, unknown>;
    const templateSteps = (template['steps'] ?? []) as FlowStep[];
    const backupRoot = path.resolve(registry.backup ?? path.join(project, 'tmp/备份'));
    const picked = flagValue('--book');
    const bookDirs =
        picked === null
            ? (registry.books ?? [])
                  .map((row) => (row.dir ?? '').trim())
                  .filter((dir) => dir !== '' && dir !== '.')
                  .map((dir) => path.resolve(dir))
            : [path.resolve(picked)];
    if (bookDirs.length === 0) {
        console.error('登记里没有书目录（`books[].dir` 全空）·用 --book 指一本');
        return 2;
    }
    const at = nowStamp();
    let moved = 0;
    let same = 0;
    const droppedAll: string[] = [];
    const naAll: string[] = [];
    for (const bookDir of bookDirs) {
        const createDir = path.join(bookDir, '章节创作');
        if (!existsSync(createDir)) {
            console.log(`跳过（没有 章节创作/）：${bookDir}`);
            continue;
        }
        const bookName = path.basename(bookDir);
        const files = readdirSync(createDir).filter((name) => /流程\.json$/.test(name) && name !== '流程模板.json');
        for (const name of files) {
            const absPath = path.join(createDir, name);
            const text = readFileSync(absPath, 'utf8');
            const style = detectJsonStyle(text);
            let current: Record<string, unknown>;
            try {
                current = JSON.parse(text) as Record<string, unknown>;
            } catch (error) {
                console.log(`跳过（读不出 json）：${absPath}·${String(error)}`);
                continue;
            }
            if (matchesTemplate((current['steps'] ?? []) as FlowStep[], templateSteps)) {
                same += 1;
                continue;
            }
            const { value, report } = alignToTemplate(current, template, at);
            for (const tid of report.dropped) {
                droppedAll.push(`${name}·${tid}`);
            }
            for (const id of report.naSteps) {
                naAll.push(`${name}·第${id}步`);
            }
            if (dryRun) {
                console.log(
                    `会迁：${absPath}（${templateSteps.length} 步·平移 ${report.carriedTasks} 项事务、其中已翻 ${report.carriedMarks} 项` +
                        (report.naSteps.length > 0 ? `·新插的步标不适用 ${report.naSteps.join('、')}` : '') +
                        '）'
                );
                moved += 1;
                continue;
            }
            const archivedTo = archiveOld(backupRoot, bookName, name, absPath);
            await writeAtomic(absPath, renderJson(value, style));
            moved += 1;
            console.log(
                `已迁：${absPath}（旧件归档 ${archivedTo}·平移 ${report.carriedTasks} 项事务、其中已翻 ${report.carriedMarks} 项` +
                    (report.naSteps.length > 0 ? `·新插的步＝不适用 ${report.naSteps.join('、')}` : '') +
                    '）'
            );
        }
    }
    console.log(
        `${dryRun ? '试跑（未落盘）' : '落盘完成'}：迁 ${moved} 份·已对上的 ${same} 份` +
            (naAll.length > 0 ? `·标不适用 ${naAll.length} 处` : '') +
            (droppedAll.length > 0 ? `·落下的旧事务 ${droppedAll.length} 条（${droppedAll.join('、')}）` : '')
    );
    return 0;
}

void main()
    .then((code) => {
        process.exitCode = code;
    })
    .catch((error: unknown) => {
        console.error(`迁移失败：${String(error)}`);
        process.exitCode = 1;
    });

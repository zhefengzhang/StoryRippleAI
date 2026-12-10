/** 登记件与空模板件的生成共用件（内容侧·从 `init-project.mts` 拆出：装载契约的方式两个 caller 各管各的）。
 *  使用时机：`scripts/init-project.mts`（开发 CLI·契约走 `contracts-loader` 现场出码）与
 *            `scripts/init-home.mts`（发布首启初始化·直接 import `@contracts`·经第七条流水线打成自包含 `dist/init-home.mjs`）。
 *  限制：这一份不装载契约——资产模板那份（`factTemplateDoc()` 的结果）由 caller 取来传参，别在这里引 `contracts-loader`；
 *        写一律原子（同名临时件＋rename·D-31）：半截的 `平台登记.json` 会让下一次启动读不动登记。 */
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

export interface DataFileRow {
    kind: string;
    dir: string;
    file: string;
    /** `file`＝只认目录的直接子文件（默认）；`tree`＝这一棵子树内同载体的档都算这一类（watcher 才递归监听）。 */
    scope?: 'file' | 'tree';
    /** 书级行＝按当前书目录解析（契约 `dataFileEntrySchema.book`·资产库每本书一份）。 */
    book?: boolean;
    carrier: 'json' | 'md';
    role: '真源' | '派生';
    owner: string;
    writeApi?: string;
    note?: string;
}

/** 登记行＝只认 json 生态的数据件（md 载体已退出登记与读链）。
 *  路径写法：章件是 `章节创作/第18章正文.json` 这样的平铺文件，`{chapter}` 占位＝章名（`第18章`／`序章`）。 */
export const dataFileRows: readonly DataFileRow[] = [
    {
        kind: 'skeleton',
        dir: '章节创作',
        file: '{chapter}骨架.json',
        carrier: 'json',
        role: '真源',
        owner: '剧情总监（候选）与负责人（选型）',
        writeApi: 'POST /api/skeleton',
        note: '选型与撤回只页面同源；候选落件（旧基线 op=options 的兵底通道）未迁',
    },
    {
        kind: 'design',
        dir: '章节创作',
        file: '{chapter}剧情.json',
        carrier: 'json',
        role: '真源',
        owner: '剧情总监',
        writeApi: 'POST /api/design/beat',
        // 页面只改字面字段（标题／梗概／张力／在场）与台词原句（另一条＝POST /api/design/dialogue）；加拍／删拍／删句归剧情总监
        note: '负责人在剧情面详情抽屉里改字面与台词（只页面同源·锁＝整拍指纹 409）；结构改动（加拍／删拍／删台词句）不在页面上做；剧情件不种·第⑥步剧情设计落件·第⑬步按正文补锚',
    },
    {
        kind: 'body',
        dir: '章节创作',
        file: '{chapter}正文.json',
        carrier: 'json',
        role: '真源',
        owner: '作家会话与负责人（页面就地改）',
        writeApi: 'POST /api/para',
        note: '页面就地改一段或删一段（只页面同源·带段内容指纹做 409·改后重算段指纹与章级统计·并自动撑销该段的验收判定——判定内联在这一段上）',
    },
    {
        kind: 'flow',
        dir: '章节创作',
        file: '{chapter}流程.json',
        carrier: 'json',
        role: '真源',
        owner: '负责人（页面十一歩）',
        writeApi: 'POST /api/flowstep',
    },
    {
        kind: 'state',
        dir: '章节创作',
        file: '{chapter}状态.json',
        carrier: 'json',
        role: '真源',
        owner: '剧情总监（落档）与平台（alerts）',
    },
    {
        kind: 'note',
        dir: '章节创作',
        file: '{chapter}批注.json',
        carrier: 'json',
        role: '真源',
        owner: '负责人（页面）与插件划选',
        writeApi: 'POST /api/note/status',
        // 五条写回口都在新平台上（翻状态／改正文／新建／删除／改绑）·会话上报那条仍在旧基线。
        note: '翻状态＝POST /api/note/status·改正文＝POST /api/note/edit·新建＝POST /api/note·删除＝POST /api/note/delete·改绑＝POST /api/note/bind·回复＝POST /api/note/reply',
    },
    {
        kind: 'sessreq',
        dir: 'tmp/平台数据',
        file: '会话请求.json',
        carrier: 'json',
        role: '真源',
        owner: '平台',
        writeApi: 'POST /api/sessreq',
    },
    {
        kind: 'noteSession',
        dir: 'tmp/平台数据',
        file: '会话分区.json',
        carrier: 'json',
        role: '真源',
        owner: '插件上报＋页面写分工标签',
        writeApi: 'POST /api/sessions/bind',
        // 插件上报口（旧 `POST /api/sessions` 全量替清单）要到 P5 插件 TS 化时迁；页面这一侧只写绑定与批注改绑。
        note: '旧 REGISTRY 名＝note-session；页面写绑定＝POST /api/sessions/bind·批注改绑＝POST /api/note/bind（在批注件里）',
    },
    // 验收行退役（判定内联进剧情件 `beats[].review` 与正文件 `paras[].review`，不再单独摆一张件）。
    // 书目行退役（`书目.json` 与登记件功能定义重合·并入本件的 `cur`/`books` 段）；
    // 偏好行退役（同日定：`章节创作偏好.json` 归书籍项目侧·平台不登记不持有·页面只渲染、数据按当前书目录读）。
    {
        kind: 'foreshadow',
        dir: '章节创作',
        file: '{chapter}伏笔.json',
        carrier: 'json',
        role: '真源',
        owner: '剧情总监（落条目）与负责人（页面翻状态）',
        writeApi: 'POST /api/foreshadow',
        note: '一章一份（不再用跳章 md 表）：翻状态／改条目文本／删一行只页面同源·带那一行的指纹做 409·只改那一条其余原样',
    },
    {
        kind: 'asset',
        dir: '资产库',
        file: '一X一档.json',
        // 五库的真源在子树里（`资产库/<库>/<区>/<档>.json`），不标 `tree` 就会被当成「目录的直接子文件」（B-03）。
        scope: 'tree',
        // 每本书一份：这一行按当前书目录解析。
        book: true,
        carrier: 'json',
        role: '真源',
        owner: '各库归属会话',
        note: '五库三区·一物一档：创作事实档（旧形状按 `assetDocSchema` 校·新写的 v2 事实档按 `factDocSchema` 校·通用模板在 角色库/候选/资产模板.json·建书时补缺）',
    },
];

/** 命令行取旗标值（`--name 值` 或 `--name＝值` 两种写法·两个 CLI 共用）。 */
export function flagValue(name: string): string | null {
    const argv = process.argv.slice(2);
    const index = argv.indexOf(name);
    if (index >= 0) {
        return argv[index + 1] ?? null;
    }
    const inline = argv.find((item) => item.startsWith(`${name}=`));
    return inline === undefined ? null : inline.slice(name.length + 1);
}

/** 通用偏好模板：与建书注入共用 `templates/章节创作偏好.json` 这一份真源。 */
function defaultPrefsFile(): Record<string, unknown> {
    const templateAbs = path.resolve(import.meta.dirname, '..', 'templates', '章节创作偏好.json');
    return JSON.parse(readFileSync(templateAbs, 'utf8')) as Record<string, unknown>;
}

/** 建初始工程时要落的模板件（只补缺的）：不在位，偏好屏与伏笔屏开屏就是「数据件不存在」。
 *  形状照契约（`prefsFileSchema`／`chapterForeshadowFileSchema`／`factDocSchema`）·`updatedAt` 留空串（谁写谁负时刻）。
 *  章级件里除伏笔外都由建书那一笔种（`packages/runtime/src/domain/books/planBookCreate.ts` 的首章五件）：
 *  这里落的是**项目根**那一份（没有书时章件就在项目根的 `章节创作/` 下·单书期口径）。
 *  偏好与伏笔那两份的形状只能照契约拄（脚本侧不引 `@runtime`）；资产模板那一份不拄：
 *  `assetTemplate` 由 caller 从契约那张「类型→词条」真源表现取（`factTemplateDoc()`）·与建书那条链同一份。 */
export function templateFiles(
    assetTemplate: Record<string, unknown>
): readonly { rel: string; value: Record<string, unknown> }[] {
    return [
        {
            rel: '章节创作偏好.json',
            value: defaultPrefsFile(),
        },
        {
            rel: '章节创作/第1章伏笔.json',
            value: {
                schemaVersion: 1,
                chapter: '第1章',
                rows: [],
                updatedAt: '',
            },
        },
        {
            rel: '世界观.json',
            value: {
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
        },
        {
            // 五库通用的资产模板（内容从契约那张真源表生成·与 `features/book/projectScaffold.ts` 同一份·建书时也只补缺）。
            rel: '资产库/角色库/候选/资产模板.json',
            value: assetTemplate,
        },
    ];
}

/** 资产库脚手架目录（五库三区·空目录不落档也有地方写新卡）。 */
export const assetScaffoldDirs: readonly string[] = ['角色库', '种族库', '组织库', '场景库', '道具库'].flatMap((lib) =>
    ['已入文', '待入文', '候选'].map((area) => `资产库/${lib}/${area}`)
);

/** 登记件里的路径写法：创作工程根（`--project`）下按项目根相对写（`章节创作/`·`tmp/平台数据`）；
 *  平台仓那一份（`--platform-home`）按仓根绝对路径写平台账——登记件住在仓根、`--project` 也指仓根，
 *  绝对写法让旧登记件直接改个住处也能读（同一份内容不重写）。
 *  `templatesDir`（只 homeMode 吃）＝流程模板所在目录：发布包把它指到**包内** `templates/`（模板随包走·不埋数据家）；
 *  不给＝照旧落住处自己的 `templates/`（开发仓那份）。 */
export function renderProjectFile(rootAbs: string, homeMode: boolean, templatesDir?: string): string {
    const name = path.basename(rootAbs);
    const home = rootAbs.split(path.sep).join('/').replace(/\/+$/, '');
    const platformDir = homeMode ? `${home}/tmp/平台数据` : 'tmp/平台数据';
    const body = {
        schemaVersion: 1,
        id: name,
        name,
        dataFiles: dataFileRows.map((row) => {
            const entry: Record<string, unknown> = {
                kind: row.kind,
                dir: row.dir === 'tmp/平台数据' ? platformDir : row.dir,
                file: row.file,
                carrier: row.carrier,
                role: row.role,
                owner: row.owner,
            };
            if (row.scope !== undefined) {
                entry.scope = row.scope;
            }
            if (row.book === true) {
                entry.book = true;
            }
            if (row.writeApi !== undefined) {
                entry.writeApi = row.writeApi;
            }
            if (row.note !== undefined) {
                entry.note = row.note;
            }
            return entry;
        }),
        // 书目段（旧 `书目.json` 并入登记件）：新建时从空开始·`cur` 等建书那一笔指过去。
        cur: '',
        books: [],
        // 平台自己的账（事件留痕／会话分区／会话请求／备份）都落在登记件住处的 `tmp/` 下（不进版本库）。
        events: homeMode ? `${home}/tmp/事件` : '可视化/事件',
        // 建书／新章的十一歩与落档清单模板：当前书没有流程件时退到这一份（件不在盘上＝只摆十一歩）。
        // 平台仓那一份指向仓内版本化的 `templates/流程模板.json`（流程真源跟着平台仓走·不埋在创作目录里）。
        flowTemplate: homeMode
            ? `${(templatesDir ?? `${home}/templates`).split(path.sep).join('/').replace(/\/+$/, '')}/流程模板.json`
            : '可视化/流程模板.json',
        backup: homeMode ? `${home}/tmp/备份` : 'tmp/备份',
    };
    return `${JSON.stringify(body, null, 2)}\n`;
}

/** 写登记件（已存在且不 `--force`＝不动）·回「这次写没写」。写也要原子（D-31）。 */
export async function writeRegistryFile(
    target: string,
    rootAbs: string,
    force: boolean,
    homeMode: boolean,
    templatesDir?: string
): Promise<boolean> {
    if (existsSync(target) && !force) {
        return false;
    }
    const temp = `${target}.tmp`;
    await writeFile(temp, renderProjectFile(rootAbs, homeMode, templatesDir), 'utf8');
    await rename(temp, target);
    return true;
}

/** 落空模板件（只补缺的·已存在一律不动）·回这次落了哪几份与清单。写法与登记件同一口径。 */
export async function writeTemplates(
    rootAbs: string,
    assetTemplate: Record<string, unknown>
): Promise<{ created: string[]; all: string[] }> {
    for (const rel of assetScaffoldDirs) {
        await mkdir(path.join(rootAbs, rel), { recursive: true });
    }
    const rows = templateFiles(assetTemplate);
    const created: string[] = [];
    for (const one of rows) {
        const targetAbs = path.join(rootAbs, one.rel);
        if (existsSync(targetAbs)) {
            continue;
        }
        await mkdir(path.dirname(targetAbs), { recursive: true });
        const temp = `${targetAbs}.tmp`;
        await writeFile(temp, `${JSON.stringify(one.value, null, 2)}\n`, 'utf8');
        await rename(temp, targetAbs);
        created.push(one.rel);
    }
    return { created, all: rows.map((one) => one.rel) };
}

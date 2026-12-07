/** StoryGraph 的档根扫描器＝资产屏与 `/api/asset` 认得的第二个「档根」：宿主根上的试点目录，
 *  与**当前书目录**下的五库 `已入文`（v2 事实档）。
 *  事件层（剧情／正文／伏笔）不在档根里：它由 `graphChapterDocs.ts` 直读真源、内存里拼，不落任何件。
 *  使用时机：`GET /api/assets`（清单里并进试点那 9 份）与 `GET /api/asset`（点开取全文并按契约校形状）。
 *  限制：**不进 `平台登记.json` 的 `dataFiles`**——登记是数据件的真源，`npm run audit:data` 按登记逐份对平。 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { assetDocSchema, chapterDocSchema, docTypeOf, factDocSchema } from '@contracts';
import type { AssetArea, AssetDoc, AssetIndexRow, AssetLib, ChapterDoc, FactDoc, LegacyEntityDoc } from '@contracts';
import type { ProjectHandle } from '@runtime/infra';
import { loadChapterDocsFromBook } from './graphChapterDocs';

/** 试点根（相对项目根·`实验/storygraph-试点/`）。 */
const pilotRoot = '实验/storygraph-试点';

/** 资产清单里这两列在试点行上的取值：不是真的「五库三区」，用两个新词把它们隔出来。 */
const pilotLib: AssetLib = '故事图谱';
const pilotArea: AssetArea = '序章试点';

/** 一个要扫的试点目录：`facts/` 与 `chapters/` 各一棵。 */
export interface StoryGraphRoot {
    /** 目录（相对项目根·posix）。 */
    rel: string;
    /** 目录里 json 档的 sort 序（照文件名，同样输入同样输出）。 */
    order: number;
}

/** `loadStoryGraphInputs` 的三份输入（角色档只喂图·不进资产清单）。 */
export interface StoryGraphInputs {
    facts: FactDoc[];
    chapters: ChapterDoc[];
    characters: LegacyEntityDoc[];
}

export const storyGraphRoots: readonly StoryGraphRoot[] = [
    { rel: `${pilotRoot}/facts`, order: 0 },
    { rel: `${pilotRoot}/chapters`, order: 1 },
];

/** 角色档根＝旧形状那 18 份（顶层是 `lib`／`area`／`sections`·没有 `facts`／`appears`）。
 *  **只读 `已入文` 这一棵**：`待入文`／`候选` 不进图（图谱准入只收已入文／世界观／剧情／伏笔）。
 *  它不在 `storyGraphRoots` 里：那两棵还管资产清单与世界观名单，这一棵只喂图；根按**当前书目录**给。 */
const characterRootRel = '资产库/角色库/已入文';

/** 五库的 `已入文` 那五棵＝v2 事实档（`docType:'fact'`）进图的根（模板件在 `候选`·不进图）。
 *  准入只收已入文：`待入文` 是已设计未出场、`候选` 是外部素材与提案（§4 F 口径）。
 *  这些是**当前书目录内**的相对路径（资产库每本书一份）。 */
const assetFactRootRels: readonly string[] = (['角色库', '种族库', '组织库', '场景库', '道具库'] as const).map(
    (lib) => `资产库/${lib}/已入文`
);

/** 世界观那一屏读的档名（负责人 2026-11-26 定：读**当前书目录**下的这一份·不再读试点目录）。 */
export const worldFileName = '世界观.json';

/** 这一份是不是某本书的世界观档：按档名认（路径可以是项目内相对写法，也可以是书建在库外时的绝对写法）。 */
export function isWorldDocPath(rel: string): boolean {
    const posix = rel
        .split(/[\\/]+/)
        .filter(Boolean)
        .join('/')
        .replace(/^[./]+/, '');
    return posix === worldFileName || posix.endsWith(`/${worldFileName}`);
}

/** 试点目录的绝对前缀（`GET /api/asset` 的读范围判据·与 `资产库/` 并列）。
 *  五库三区的 json 也算这一族（负责人 2026-11-26 定：资产档按 v2 事实档形状写·按条改走 `POST /api/factdoc`）：
 *  卡面读侧不靠这一条（`readAssetCard` 本来就认 `资产库/` 前缀），这一条管的是按条改的闸门与文库单文读的分支。 */
export function isStoryGraphPath(rel: string): boolean {
    const posix = rel
        .split('\\')
        .join('/')
        .replace(/^[./]+/, '');
    return (
        posix.startsWith(`${pilotRoot}/`) ||
        isWorldDocPath(posix) ||
        (posix.startsWith('资产库/') && posix.endsWith('.json'))
    );
}

/** 这一族档落在哪（卡面读·按条改·文库单文读共用这一口）：`资产库/` 开头的按**当前书目录**解析
 *  （负责人 2026-11-27 定：资产库每本书一份），其余（试点目录、库外书的世界观绝对写法）按项目句柄解析。
 *  越界＝抛错，调用方折 403。 */
export function absOfGraphDocPath(handle: ProjectHandle, rel: string): string {
    const posix = rel
        .split('\\')
        .join('/')
        .replace(/^[./]+/, '');
    return posix.startsWith('资产库/') ? handle.bookFileOf(posix) : handle.absOf(rel);
}

function handleRel(abs: string, rootAbs: string): string {
    return abs
        .slice(rootAbs.length)
        .replace(/^[\\/]+/, '')
        .split(path.sep)
        .join('/');
}

/** 试点目录里的 json 档（不递归：试点数据是平铺的 9 份 + 1 份）。 */
function filesOf(dirAbs: string): string[] {
    if (!existsSync(dirAbs)) {
        return [];
    }
    try {
        return readdirSync(dirAbs, { withFileTypes: true })
            .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
            .map((entry) => path.join(dirAbs, entry.name))
            .sort();
    } catch {
        return [];
    }
}

/** 一棵目录里的 json 档（**递归**：角色库下面可能还有子目录）。同样输入同样输出。 */
function filesOfTree(dirAbs: string): string[] {
    let entries;
    try {
        entries = readdirSync(dirAbs, { withFileTypes: true });
    } catch {
        return [];
    }
    const out: string[] = [];
    for (const entry of entries) {
        const abs = path.join(dirAbs, entry.name);
        if (entry.isDirectory()) {
            out.push(...filesOfTree(abs));
        } else if (entry.isFile() && entry.name.endsWith('.json')) {
            out.push(abs);
        }
    }
    return out.sort();
}

/** 尽力从旧形状档的 `meta` 里取「入文范围」那行的第一个章坐标（`chapter:0`＝序章）；取不到给空串。 */
function firstChapterOf(doc: AssetDoc): string {
    for (const one of doc.meta) {
        if (!one.key.includes('入文')) {
            continue;
        }
        const cite = one.cites[0];
        if (cite !== undefined) {
            return cite.chapter === 0 ? '序章' : `第${cite.chapter}章`;
        }
    }
    return '';
}

/** 角色档（旧形状）→ 图里的最小身份：只出节点与出场边，`sections` 不转 facts（那是另一件独立的活）。
 *  这些档没有别名表，所以 `aliases` 给空（不拿 `subtitle`／`category` 凑——那是给人读的文本）。 */
export function listStoryGraphCharacters(bookAbs: string): LegacyEntityDoc[] {
    const out: LegacyEntityDoc[] = [];
    for (const abs of filesOfTree(path.join(bookAbs, characterRootRel))) {
        const raw = jsonOf(abs);
        const parsed = assetDocSchema.safeParse(raw);
        if (!parsed.success) {
            continue;
        }
        const doc = parsed.data;
        out.push({
            id: doc.id,
            name: doc.title,
            type: 'character',
            aliases: [],
            firstChapter: firstChapterOf(doc),
            sourcePath: doc.sourcePath,
        });
    }
    return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** 这本书资产库里的实体名集合（文件名去扩展＝id·一份档一个实体）：写回口拿它拦「关系指向没建档的对方」。
 *  三区都算（已入文／待入文／候选）：关系指向一张还没入文的卡是正常创作。 */
export function assetIdsOfBook(bookAbs: string): Set<string> {
    const out = new Set<string>();
    for (const lib of ['角色库', '种族库', '组织库', '场景库', '道具库']) {
        for (const area of ['已入文', '待入文', '候选']) {
            for (const abs of filesOfTree(path.join(bookAbs, `资产库/${lib}/${area}`))) {
                const base = path.basename(abs);
                out.add(base.slice(0, base.length - '.json'.length));
            }
        }
    }
    return out;
}

/** 一份 json 档的解析结果（读不出＝null·不是对象也算 null）。 */
function jsonOf(abs: string): unknown {
    try {
        const raw: unknown = JSON.parse(readFileSync(abs, 'utf8'));
        return typeof raw === 'object' && raw !== null ? raw : null;
    } catch {
        return null;
    }
}

/** 一棵目录里的章件与事实档（递归·形状不对的跳过：图不该因为一份歪档整片不出来）。
 *  `relOf` 把绝对路径换成“写在档里的位置”（书目录内相对写法）：节点用它定点取全文。 */
function docsOf(
    dirAbs: string,
    tree: boolean,
    relOf: (abs: string) => string
): { facts: FactDoc[]; chapters: ChapterDoc[] } {
    const facts: FactDoc[] = [];
    const chapters: ChapterDoc[] = [];
    for (const abs of tree ? filesOfTree(dirAbs) : filesOf(dirAbs)) {
        const raw = jsonOf(abs);
        const kind = docTypeOf(raw);
        if (kind === 'chapter') {
            const parsed = chapterDocSchema.safeParse(raw);
            if (parsed.success) {
                chapters.push({
                    ...parsed.data,
                    sourcePath: parsed.data.sourcePath === '' ? relOf(abs) : parsed.data.sourcePath,
                });
            }
            continue;
        }
        const parsed = factDocSchema.safeParse(raw);
        if (parsed.success) {
            facts.push({
                ...parsed.data,
                sourcePath: parsed.data.sourcePath === '' ? relOf(abs) : parsed.data.sourcePath,
            });
        }
    }
    return { facts, chapters };
}

/** 一次图查询要的三份输入：事实层（试点＋当前书五库已入文）＋事件层＋旧形状角色档。三处读口共用这一份。
 *  事件层**不落盘**：直接读当前书的 `章节创作/<章>剧情/正文/伏笔.json` 在内存里拼（见 `graphChapterDocs.ts`）——
 *  负责人 2026-11-29 定：创作侧契约与字段是稳定的，不另存中间产物，也不在书目录里建任何图专用文件夹。
 *  同一个 `id`／章名只认第一份（先试点、再当前书；同实体两份就是图上一对撞节点）。
 *  `rootAbs`＝项目根（试点那两棵在根上）·`bookAbs`＝当前书目录（五库已入文与章件真源都在书目录下）。 */
export function loadStoryGraphInputs(rootAbs: string, bookAbs: string = rootAbs): StoryGraphInputs {
    const facts: FactDoc[] = [];
    const chapters: ChapterDoc[] = [];
    const take = (part: StoryGraphInputs): void => {
        for (const doc of part.facts) {
            if (!facts.some((one) => one.id === doc.id)) {
                facts.push(doc);
            }
        }
        for (const doc of part.chapters) {
            if (!chapters.some((one) => one.chapter === doc.chapter)) {
                chapters.push(doc);
            }
        }
    };
    /* 1) 试点那两棵（宿主根上·`实验/storygraph-试点/{facts,chapters}`）；2) 五库 `已入文` 的事实档；
     * 3) 当前书根上的世界观档（只喂 `worldview` 指针，不建节点）；4) 事件层：直接读章节创作那三份真源拼。
     * 档里的位置一律换成“书目录内写法”若它就在书目录下（节点靠它定点取全文），否则留项目根相对写法。 */
    const bookRel = (abs: string): string => {
        const inside = abs.toLowerCase().startsWith(bookAbs.toLowerCase() + path.sep);
        const base = inside ? bookAbs : rootAbs;
        return abs
            .slice(base.length)
            .replace(/^[\\/]+/, '')
            .split(path.sep)
            .join('/');
    };
    for (const root of storyGraphRoots) {
        take({ ...docsOf(path.join(rootAbs, root.rel), false, bookRel), characters: [] });
    }
    for (const rel of assetFactRootRels) {
        take({ ...docsOf(path.join(bookAbs, rel), true, bookRel), characters: [] });
    }
    /* 事件层：章节创作里的剧情／正文／伏笔三份真源，内存里拼成 `ChapterDoc`（不落盘·不存中间产物）。 */
    for (const doc of loadChapterDocsFromBook(bookAbs)) {
        take({ facts: [], chapters: [doc], characters: [] });
    }
    const world = jsonOf(path.join(bookAbs, worldFileName));
    const worldDoc = factDocSchema.safeParse(world);
    if (worldDoc.success && worldDoc.data.type === 'ruleset' && !facts.some((one) => one.id === worldDoc.data.id)) {
        facts.push({
            ...worldDoc.data,
            sourcePath: worldDoc.data.sourcePath === '' ? worldFileName : worldDoc.data.sourcePath,
        });
    }
    facts.sort((a, b) => a.id.localeCompare(b.id));
    chapters.sort((a, b) => a.chapter.localeCompare(b.chapter));
    return { facts, chapters, characters: listStoryGraphCharacters(bookAbs) };
}

/** 清单行（与 `资产库/` 扫出来的行同形：卡面只认 `path`·`title` 由文件名去扩展）。
 *  **世界观档（`type: 'ruleset'`）不在这一份里**：它是规则层，归“世界观”那一屏（文库切片），
 *  不该混在资产卡的九张里（负责人 2026-11-25）。 */
export function listStoryGraphIndex(handle: ProjectHandle): AssetIndexRow[] {
    const rows: AssetIndexRow[] = [];
    for (const root of storyGraphRoots) {
        const dirAbs = path.join(handle.rootAbs, root.rel);
        for (const abs of filesOf(dirAbs)) {
            if (isRulesDoc(abs)) {
                continue;
            }
            let stat;
            try {
                stat = statSync(abs);
            } catch {
                continue;
            }
            const rel = handleRel(abs, handle.rootAbs);
            const base = path.basename(abs);
            rows.push({
                path: rel,
                lib: pilotLib,
                area: pilotArea,
                title: base.slice(0, -'.json'.length),
                category: '',
                tags: [],
                carrier: 'json',
                hash: '',
                mtimeMs: Math.trunc(stat.mtimeMs),
                sizeBytes: stat.size,
            });
        }
    }
    return rows;
}

/** 一份试点档是不是规则层（`type: 'ruleset'`）：只有它归“世界观”屏，不进资产卡。
 *  限制：解析不了（件坏了）也回 `false`——这里只回答「是不是规则层」，坏件由它自己那一屏显性报错。 */
function isRulesDoc(abs: string): boolean {
    const raw = jsonOf(abs);
    return raw !== null && (raw as { type?: unknown }).type === 'ruleset';
}

/** 世界观那一屏的清单＝**当前书目录**下的 `世界观.json`（负责人 2026-11-26 定：一本书一份·不读试点）。
 *  这一份不在位＝回空表（屏上显「世界观还没有条目」·不是报错）。
 *  **件在盘上但 JSON 坏了也照样列出来**（真机 2026-11-28：第44 行一个尾逗号→ `type` 读不到→ 这一行被当成「不是世界观档」
 *  滤掉→ 屏上只剩「条目 0」，人得自己去猜文件坏了）。现在这一行进清单，屏上逐条渲染那一层会把解析错原话抬上来。 */
export function listStoryGraphRules(
    handle: ProjectHandle
): { path: string; title: string; entries: { index: number; title: string }[]; size: number; mtimeMs: number }[] {
    const abs = path.join(handle.bookDirAbs(), worldFileName);
    let stat;
    try {
        stat = statSync(abs);
    } catch {
        return [];
    }
    if (!stat.isFile()) {
        return [];
    }
    return [
        {
            path: handle.relOf(abs),
            title: worldFileName.slice(0, -'.json'.length),
            /* 标题行＝那份档的 `facts[].key`（世界观档的 key 就是节号：`§2`、`§4.1-3`）：
             * 屏上那一条条的“条目 N”与点开后的定位都读它。行号用下标（JSON 没有行号）。 */
            entries: entriesOfRules(abs, worldFileName),
            size: stat.size,
            mtimeMs: Math.trunc(stat.mtimeMs),
        },
    ];
}

/** 一份世界观档的「条目占位」：`facts[].key` ＋ 摘要（JSON 没有行号，用档内序号当坐标；0＝档名占位）。 */
function entriesOfRules(abs: string, base: string): { index: number; title: string }[] {
    const entries: { index: number; title: string }[] = [{ index: 0, title: base }];
    const raw = jsonOf(abs);
    const facts = raw === null ? undefined : (raw as { facts?: unknown }).facts;
    if (Array.isArray(facts)) {
        facts.forEach((entry, index) => {
            const key = typeof entry === 'object' && entry !== null ? (entry as { key?: unknown }).key : undefined;
            if (typeof key === 'string' && key !== '') {
                const value = (entry as { value?: unknown }).value;
                entries.push({
                    index: index + 1,
                    title: `${key} · ${typeof value === 'string' ? value.slice(0, 60) : ''}`,
                });
            }
        });
    }
    return entries;
}

/** 试点档与五库档的原始文本（读不到＝空串·调用方按 `null` 折 404）·路径按 `absOfGraphDocPath` 解析。 */
export function readStoryGraphText(handle: ProjectHandle, rel: string): string | null {
    let abs: string;
    try {
        abs = absOfGraphDocPath(handle, rel);
    } catch {
        return null;
    }
    if (!existsSync(abs) || !statSync(abs).isFile()) {
        return null;
    }
    try {
        return readFileSync(abs, 'utf8');
    } catch {
        return null;
    }
}

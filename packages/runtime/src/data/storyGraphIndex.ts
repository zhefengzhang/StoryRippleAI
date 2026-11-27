/** 序章试点（StoryGraph v2 契约）的只读扫描器＝资产屏与 `/api/asset` 认得的第二个「档根」。
 *  使用时机：`GET /api/assets`（清单里并进这 9 份）与 `GET /api/asset`（点开取全文并按契约校形状）。
 *  限制：**不进 `平台登记.json` 的 `dataFiles`**——登记是数据件的真源，`npm run audit:data` 按登记逐份对平；
 *        把试点目录写成一行登记，`audit:data` 的份数就会从 369 涨上去，试点边界也混进正式数据面。
 *        所以这里是一个写死前缀的只读扫描器：只读、只列、不写、不参与写回白名单。
 *        试点结束后把这一份删掉、换成正经的登记行即可（路径只在 `pilotRoots` 一处）。 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { assetDocSchema, chapterDocSchema, docTypeOf, factDocSchema } from '@contracts';
import type { AssetArea, AssetDoc, AssetIndexRow, AssetLib, ChapterDoc, FactDoc, LegacyEntityDoc } from '@contracts';
import type { ProjectHandle } from '@runtime/infra';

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
 *  （负责人 2026-11-27 定：资产库每本书一份·路径是书目录内的相对写法），其余（试点目录、库外书的世界观绝对写法）
 *  按项目句柄解析。越界＝抛错，调用方折 403。 */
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
        let raw: unknown;
        try {
            raw = JSON.parse(readFileSync(abs, 'utf8'));
        } catch {
            continue;
        }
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

/** 一次图查询要的三份输入：事实层（试点＋当前书五库已入文的 v2 档）＋事件层＋旧形状角色档。三处读口（`GET /api/graph`／CLI／测试台）
 *  都走这一份，别在壳里补第二份。形状不对的跳过：图不该因为一份歪档整片不出来。
 *  五库已入文里同一个 `id` 只认第一份（试点里已有的不重复收：同实体两份就是图上一对撞节点）。
 *  `rootAbs`＝项目根（试点那两棵在根上）·`bookAbs`＝当前书目录（五库在书目录下·不填＝按项目根·单书期口径）。 */
export function loadStoryGraphInputs(rootAbs: string, bookAbs: string = rootAbs): StoryGraphInputs {
    const facts: FactDoc[] = [];
    const chapters: ChapterDoc[] = [];
    for (const root of storyGraphRoots) {
        for (const abs of filesOf(path.join(rootAbs, root.rel))) {
            let raw: unknown;
            try {
                raw = JSON.parse(readFileSync(abs, 'utf8'));
            } catch {
                continue;
            }
            if (docTypeOf(raw) === 'chapter') {
                const parsed = chapterDocSchema.safeParse(raw);
                if (parsed.success) {
                    chapters.push(parsed.data);
                }
                continue;
            }
            const parsed = factDocSchema.safeParse(raw);
            if (parsed.success) {
                facts.push(parsed.data);
            }
        }
    }
    const seenIds = new Set(facts.map((fact) => fact.id));
    for (const rel of assetFactRootRels) {
        for (const abs of filesOfTree(path.join(bookAbs, rel))) {
            let raw: unknown;
            try {
                raw = JSON.parse(readFileSync(abs, 'utf8'));
            } catch {
                continue;
            }
            if (docTypeOf(raw) !== 'fact') {
                continue;
            }
            const parsed = factDocSchema.safeParse(raw);
            if (parsed.success && !seenIds.has(parsed.data.id)) {
                seenIds.add(parsed.data.id);
                facts.push(parsed.data);
            }
        }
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
    try {
        const raw: unknown = JSON.parse(readFileSync(abs, 'utf8'));
        return typeof raw === 'object' && raw !== null && (raw as { type?: unknown }).type === 'ruleset';
    } catch {
        return false;
    }
}

/** 世界观那一屏的清单＝**当前书目录**下的 `世界观.json`（负责人 2026-11-26 定：一本书一份·不读试点）。
 *  这一份不在位＝回空表（屏上显「世界观还没有条目」·不是报错）。
 *  **件在盘上但 JSON 坏了也照样列出来**（真机 2026-11-28：第44 行一个尾逗号→ `type` 读不到→ 这一行被当成「不是世界观档」
 *  滤掉→ 屏上只剩「条目 0」，人得自己去猜文件坏了）。现在这一行进清单，屏上逐条渲染那一层会把解析错原话抬上来。 */
export function listStoryGraphRules(
    handle: ProjectHandle
): { path: string; title: string; heads: { line: number; title: string }[]; size: number; mtimeMs: number }[] {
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
            heads: headsOfRules(abs, worldFileName),
            size: stat.size,
            mtimeMs: Math.trunc(stat.mtimeMs),
        },
    ];
}

/** 一份规则档的“标题行”：`facts[].key` ＋ `openQuestions`（JSON 没有行号，用下标当坐标）。 */
function headsOfRules(abs: string, base: string): { line: number; title: string }[] {
    const heads: { line: number; title: string }[] = [{ line: 0, title: base }];
    let raw: unknown;
    try {
        raw = JSON.parse(readFileSync(abs, 'utf8'));
    } catch {
        return heads;
    }
    if (typeof raw !== 'object' || raw === null) {
        return heads;
    }
    const facts = (raw as { facts?: unknown }).facts;
    if (Array.isArray(facts)) {
        facts.forEach((entry, index) => {
            const key = typeof entry === 'object' && entry !== null ? (entry as { key?: unknown }).key : undefined;
            if (typeof key === 'string' && key !== '') {
                const raw = (entry as { value?: unknown }).value;
                const value = typeof raw === 'string' ? raw : '';
                heads.push({ line: index + 1, title: `${key} · ${value.slice(0, 60)}` });
            }
        });
    }
    return heads;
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

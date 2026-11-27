/** `audit:data` 的资产行对账（从 `audit-data-contract.mts` 拆出来：那件顶在行数软上限上）。
 *  使用时机：主循环碰到 `kind === 'asset'` 的档时调这里；结论照样进同一份聚合表（`种类｜路径`）。
 *  对账三条（负责人 2026-11-27 定：一份档要在图、页面、AI、闸门四处同一把尺，路径与字段不能各说一套）：
 *    ① 路径形状＝`资产库/<库>/<区>/<档>.json`（库与区都得在受控名单里）；
 *    ② 件里自述的 `lib`／`area` 要与所在路径一致（放错地方就是写错字段）；`id` 要与文件名去扩展一致（图按 id 认节点）；
 *    ③ 该类型的必填节要在（必填名单来自契约那份「类型→词条」真源表 `factSections.ts`）。
 *  限制：模板件不参与③（它就是给人复制的骨架·节是空的）——按 `tags` 里的「模板」或档名「资产模板」认。
 *        「关系写的对方没建档」这一条要跨全库比 id 集合，不在这一处做（留给同一趟的第二遍）。 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** 五库与三区（脚本解析不了 `@contracts` 别名，这里按契约名单再写一次·改名单要同步）。 */
const libs = ['角色库', '种族库', '组织库', '场景库', '道具库'];
const areas = ['已入文', '待入文', '候选'];

/** 从路径里取出「资产库/<库>/<区>」那三节（书建在库外时路径前面会带绝对路径·这里只认这一段）。 */
function pathAxes(rel: string): { lib: string; area: string } | null {
    const parts = rel.split('/');
    const at = parts.lastIndexOf('资产库');
    if (at < 0 || parts.length < at + 3) {
        return null;
    }
    return { lib: parts[at + 1] ?? '', area: parts[at + 2] ?? '' };
}

/** 一份资产档的对账结论（空数组＝没毛病）。`requiredSections` 从契约模块取（取不到就跳过第三条）。 */
export function assetRowIssues(raw: unknown, rel: string, requiredSections?: (type: string) => string[]): string[] {
    const issues: string[] = [];
    const doc = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
    const axes = pathAxes(rel);
    if (axes === null || !libs.includes(axes.lib) || !areas.includes(axes.area)) {
        issues.push(`路径不合五库三区口径（要 资产库/<库>/<区>/<档>.json）：${rel}`);
    }
    const base = rel.slice(rel.lastIndexOf('/') + 1);
    const fileName = base.endsWith('.json') ? base.slice(0, -'.json'.length) : base;
    if (typeof doc['id'] === 'string' && doc['id'] !== fileName) {
        issues.push(`id（${doc['id']}）与文件名（${fileName}）不一致——图按 id 认节点·一个实体一份档`);
    }
    if (axes !== null && typeof doc['lib'] === 'string' && doc['lib'] !== axes.lib) {
        issues.push(`自述库（${doc['lib']}）与所在路径（${axes.lib}）不一致`);
    }
    if (axes !== null && typeof doc['area'] === 'string' && doc['area'] !== axes.area) {
        issues.push(`自述区（${doc['area']}）与所在路径（${axes.area}）不一致`);
    }
    const tags = Array.isArray(doc['tags']) ? (doc['tags'] as unknown[]) : [];
    const isTemplate = tags.includes('模板') || fileName === '资产模板';
    if (!isTemplate && requiredSections !== undefined) {
        const type = typeof doc['type'] === 'string' ? doc['type'] : '';
        const wanted = requiredSections(type);
        const keys = new Set(
            Array.isArray(doc['facts'])
                ? doc['facts']
                      .filter((one) => typeof one === 'object' && one !== null)
                      .map((one) => (one as { key?: unknown }).key)
                      .filter((key): key is string => typeof key === 'string')
                : []
        );
        const missing = wanted.filter((key) => !keys.has(key));
        if (missing.length > 0) {
            issues.push(`这一类缺必填节：${missing.join('、')}`);
        }
    }
    return issues;
}

/** 书级行（契约 `dataFileEntrySchema.book`）落在每一本书目录下：项目根（`dir` 是 `.` 的旧布局）＋书目登记的每一本；
 *  书目读不到＝只扫项目根（不静默当成没书）。
 *  `project.books` 两种写法都收（负责人 2026-11-28 定：书目并入 `平台登记.json`）：字符串＝旧件相对路径（读那一份的 `books[].dir`）；
 *  数组＝已经并进本件的书目行（直接取 `dir`）。 */
export function bookRootsOf(projectRoot: string, project: { books?: string | readonly { dir?: string }[] }): string[] {
    const toAbs = (dir: string): string =>
        /^[A-Za-z]:[\\/]/.test(dir) ? path.resolve(dir) : path.resolve(projectRoot, dir);
    const fromRows = (rows: readonly { dir?: string }[]): string[] =>
        rows
            .map((row) => (row.dir ?? '').trim())
            .filter((dir) => dir !== '' && dir !== '.')
            .map(toAbs);
    const books = project.books;
    if (typeof books !== 'string') {
        return [projectRoot, ...new Set(fromRows(books ?? []))];
    }
    const abs = path.join(projectRoot, books === '' ? '可视化/数据/书目.json' : books);
    if (!existsSync(abs)) {
        return [projectRoot];
    }
    try {
        const file = JSON.parse(readFileSync(abs, 'utf8')) as { books?: { dir?: string }[] };
        return [projectRoot, ...new Set(fromRows(file.books ?? []))];
    } catch {
        return [projectRoot];
    }
}

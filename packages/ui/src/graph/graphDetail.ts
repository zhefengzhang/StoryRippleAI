/** 故事图谱的详情面板＝**直接复用 A 段的 `renderFactDoc`**（不重写一套：`visibility` 着色、未定斜体、
 *  标题与别名行都跟资产屏一致）。
 *  使用时机：`graphPanel.ts` 选中一个节点后调 `paintDetail()`。
 *  限制：图切片只给「按实体分组的 facts」（`factsByEntity[id]`，每条 `{key,value,visibility,cites}`），拿不到 `openQuestions`／
 *        `openQuestions`；所以这里先按图切片拼一份够渲染的 `FactDoc`，再去 `GET /api/asset` 取整份档补上——
 *        取不到就直接渲拼出来的那一份（不因为一次取档失败让详情空着）。 */
import type { FactDoc, GraphSlice } from '@contracts';
import { factDocSchema } from '@contracts';
import { renderFactDoc } from '@ui/common/docView';
import { requestApi } from '@ui/common/requestApi';

/** 试点档的路径约定（`实验/storygraph-试点/facts/<id>.json`）——与 `runtime/data/storyGraphIndex.ts` 同一处。 */
export function pilotFactPath(id: string): string {
    return `实验/storygraph-试点/facts/${id}.json`;
}

/** 用图切片里那一份 facts 拼一个够渲染的 `FactDoc`（档取不到时的兜底）。 */
function docFromSlice(slice: GraphSlice, id: string): FactDoc | null {
    const node = slice.nodes.find((one) => one.id === id);
    if (node === undefined) {
        return null;
    }
    const facts = (slice.factsByEntity[id] ?? []).map((fact) => ({
        key: fact.key,
        value: fact.value,
        visibility: fact.visibility,
        cites: fact.cites,
        note: fact.note,
    }));
    return {
        schemaVersion: 1,
        docType: 'fact',
        id: node.id,
        type: node.type === 'chapter' ? 'mechanism' : node.type,
        name: node.name,
        category: '',
        tags: [],
        aliases: [],
        firstChapter: node.firstChapter,
        visibility: 'written',
        appears: [],
        acts: [],
        cites: [],
        relations: [],
        ledger: [],
        paths: [],
        facts,
        openQuestions: [],
        voice: '',
        limits: '',
        knowledge: '',
        sourcePath: '',
        sectionsCovered: [],
        note: '',
    };
}

/** 把一份 `FactDoc` 画进宿主（先 `replaceChildren` 再调 A 段的渲染器）。 */
export function paintFact(host: HTMLElement, doc: FactDoc): void {
    host.replaceChildren();
    renderFactDoc(host, doc);
}

/** 选中一个节点：先画拼出来的那一份，取到整份档就换成整份（含完整的 facts 与未定）。 */
export async function paintDetail(
    host: HTMLElement,
    slice: GraphSlice,
    id: string,
    options: { showAuthorOnly: boolean }
): Promise<void> {
    const fallback = docFromSlice(slice, id);
    if (fallback === null) {
        host.replaceChildren(
            Object.assign(document.createElement('div'), { className: 'empty', textContent: '没选中节点' })
        );
        return;
    }
    paintFact(host, fallback);
    let raw: unknown = null;
    try {
        raw = await requestApi('GET /api/asset', { path: pilotFactPath(id) });
    } catch {
        return;
    }
    const fields = (raw as { fields?: unknown }).fields;
    const parsed = factDocSchema.safeParse(fields);
    if (!parsed.success) {
        return;
    }
    // 取回来的整份档可能含 author-only：开关关着就把它滤掉（图切片那侧也是这个口径）。
    const doc = options.showAuthorOnly
        ? parsed.data
        : { ...parsed.data, facts: parsed.data.facts.filter((entry) => entry.visibility !== 'author-only') };
    paintFact(host, doc);
}

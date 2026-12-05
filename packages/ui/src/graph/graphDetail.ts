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
import * as gs from '@ui/graph/graphView.css';

/** 选中一个节点的档路径：**先认节点自带的那一句**（`sourcePath`·建图时从档位置填的·书目录内相对写法）；
 *  旧档没带这一格时按种类回退（五库 `已入文` → 试点那一棵）。不再逐个试路径——每一条试错都会在控制台留一条 404。
 *  伏笔节点不到这里：它的数据在章件的 `foreshadow[]` 里，详情另画一屏台账。 */
const factLibs = ['角色库', '种族库', '组织库', '场景库', '道具库'] as const;

export function entityFilePath(node: { id: string; type: string; sourcePath?: string }): string[] {
    if (node.sourcePath !== undefined && node.sourcePath !== '') {
        return [node.sourcePath];
    }
    if (node.type === 'chapter' || node.type === 'foreshadow') {
        return [`章节创作/${node.id}剧情.json`, `实验/storygraph-试点/chapters/${node.id}.json`];
    }
    const byLib = factLibs.map((lib) => `资产库/${lib}/已入文/${node.id}.json`);
    return [...byLib, `实验/storygraph-试点/facts/${node.id}.json`];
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
        type: node.type === 'chapter' || node.type === 'foreshadow' ? 'mechanism' : node.type,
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

/** 伏笔节点的详情：它不是事实档（没有 `facts` 段），单画一块台账——编号／状态／所属章／内容／落哪几拍。
 *  数据全在切片里（节点自带 `synopsis`／`state`，拍走 `beats`），不再向 `/api/asset` 要一份不存在的档。 */
export function paintForeshadowDetail(host: HTMLElement, slice: GraphSlice, id: string): void {
    const node = slice.nodes.find((one) => one.id === id);
    if (node === undefined) {
        return;
    }
    const label: Record<string, string> = {
        open: '已埋未推进',
        advancing: '推进中',
        closed: '已回收',
        voided: '已作废',
    };
    const stateWords = label[node.state] ?? node.state;
    const beats = slice.beats.filter((beat) => beat.chapter === node.firstChapter);
    const rows: readonly (readonly [string, string])[] = [
        ['编号', node.id],
        ['状态', stateWords === '' ? '未记' : `${node.state}（${stateWords}）`],
        ['所属章', node.firstChapter],
        ['内容', node.synopsis],
    ];
    host.replaceChildren();
    const box = document.createElement('div');
    box.className = gs.foreshadow;
    const head = document.createElement('h2');
    head.textContent = '伏笔台账';
    box.append(head);
    for (const [key, value] of rows) {
        const row = document.createElement('div');
        row.className = gs.fsRow;
        const name = document.createElement('b');
        name.textContent = key;
        const text = document.createElement('span');
        text.textContent = value === '' ? '（还没写）' : value;
        row.append(name, text);
        box.append(row);
    }
    if (beats.length > 0) {
        const title = document.createElement('h3');
        title.textContent = `本章的拍（${beats.length}）`;
        box.append(title);
        const list = document.createElement('ul');
        for (const beat of beats) {
            const item = document.createElement('li');
            item.textContent = `${beat.id} ${beat.title}`;
            list.append(item);
        }
        box.append(list);
    }
    host.append(box);
}

/** 选中一个节点：先画拼出来的那一份，取到整份档就换成整份（含完整的 facts 与未定）。 */
export async function paintDetail(
    host: HTMLElement,
    slice: GraphSlice,
    id: string,
    options: { showAuthorOnly: boolean }
): Promise<void> {
    const node = slice.nodes.find((one) => one.id === id);
    if (node?.type === 'foreshadow') {
        paintForeshadowDetail(host, slice, id);
        return;
    }
    const fallback = docFromSlice(slice, id);
    if (fallback === null) {
        host.replaceChildren(
            Object.assign(document.createElement('div'), { className: 'empty', textContent: '没选中节点' })
        );
        return;
    }
    paintFact(host, fallback);
    /* 一张档取不到就保持兜底那一份（不中断），但**只试节点自带的那一条**：候选多了会在控制台刷 404。 */
    const target = node === undefined ? '' : entityFilePath(node)[0];
    if (target === undefined) {
        return;
    }
    let raw: unknown = null;
    try {
        raw = await requestApi('GET /api/asset', { path: target });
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

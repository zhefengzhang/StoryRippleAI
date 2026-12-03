/** 开屏该看哪一章＝把壳里的当前章与 `GET /api/chapters` 的清单对平（章号不写死·§十七 2 数据驱动）。
 *  口径（十项⑥·负责人 m11298）：**选章的入口只有两处**——工作台的章轨（`.chapstrip`·旧 `99b-layer.js:1326`）
 *        与非工作台屏左栏的章表（`#nav`·旧 `00-core.js:192`：plot/prose/flow/notes/sess/world/… 都吃壳里的 `S.cur`）。
 *        旧平台没有任何面板自带的选章控件，所以面板不摆下拉，只读当前章并订阅变化（`ctx.chapter.onChanged`）。
 *  使用时机：面板 `mount` 里 `chapter = await resolveChapter(ctx.store, kind, ctx.chapter)`；
 *        壳里还没有当前章（深链进来第一次）才按种类回落第一章，回落结果写回壳（下一屏走同一条链）。
 *  限制：这里只解析章名，不取切片数据。壳里记的章号**先对平盘上有没有这一章**再沿用：
 *        「故事图谱」这类屏能把当前章挪到还没落笔的章（看某一章的图不必那一章有章件），
 *        那个章号跟着存进本机、也跟着喂给下一屏——认章的屏照它去取章件，取不到就在屏上报
 *        「还没有账」，看着像读链坏了。对平之后作废串来的章号：那一章的件一份都不在＝换成本书在盘上的章
 *        （优先这一屏那个种类有件的章·再退到有正文的章·最后退到盘上任一章）；
 *        章在盘上、只是这一屏那一种件没落（只有骨架没有伏笔账这类）照旧沿用——由屏自己的失败条说清。 */
import type { ChapterListSlice, DataFileKind } from '@contracts';
import type { ChapterChoice } from '@ui/common/panelSlot';
import type { SliceStore } from '@ui/runtime/store';

/** 认「这一章在不在盘上」用的种类（这三族章件任有一份＝那一章真落过笔）。 */
const existenceKinds: readonly DataFileKind[] = ['body', 'design', 'flow'];

function chapterListSlice(store: SliceStore, kind: DataFileKind): Promise<ChapterListSlice> {
    return store.loadAs('chapters', { params: { kind } });
}

/** 盘上有件的章名（切片缓存按种类各存一份·面板开屏不重复取盘）。 */
export async function chaptersOnDisk(
    store: SliceStore,
    kinds: readonly DataFileKind[] = existenceKinds
): Promise<Set<string>> {
    const lists = await Promise.all(kinds.map((kind) => chapterListSlice(store, kind)));
    const names = new Set<string>();
    for (const list of lists) {
        for (const row of list.chapters) {
            names.add(row.chapter);
        }
    }
    return names;
}

export async function resolveChapter(
    store: SliceStore,
    kind: DataFileKind = 'body',
    shared?: ChapterChoice
): Promise<string> {
    const remembered = shared?.current() ?? '';
    const onDisk = await chaptersOnDisk(store);
    if (remembered !== '' && onDisk.has(remembered)) {
        return remembered;
    }
    const list = await chapterListSlice(store, kind);
    const first =
        kind === 'body'
            ? list.chapters.find((row) => row.paras > 0)
            : (list.chapters.find((row) => onDisk.has(row.chapter)) ?? list.chapters[0]);
    const picked = first?.chapter ?? '';
    if (picked !== '') {
        shared?.set(picked);
    }
    return picked;
}

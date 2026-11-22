/** 开屏该看哪一章＝把壳里的当前章与 `GET /api/chapters` 的清单对平（章号不写死·§十七 2 数据驱动）。
 *  口径（十项⑥·负责人 m11298）：**选章的入口只有两处**——工作台的章轨（`.chapstrip`·旧 `99b-layer.js:1326`）
 *        与非工作台屏左栏的章表（`#nav`·旧 `00-core.js:192`：plot/prose/flow/notes/sess/world/… 都吃壳里的 `S.cur`）；
 *        旧平台没有任何面板自带的选章控件，所以面板不摆下拉，只读当前章并订阅变化（`ctx.chapter.onChanged`）。
 *  使用时机：面板 `mount` 里 `chapter = await resolveChapter(ctx.store, kind, ctx.chapter)`；
 *        壳里还没有当前章（深链进来第一次）才按种类回落第一章，回落结果写回壳（下一屏走同一条链）。
 *  限制：这里只解析章名，不取切片数据；对不上的当前章（已删或还没建）不在这里兜——由面板的取数失败条说清。 */
import type { DataFileKind } from '@contracts';
import type { ChapterChoice } from '@ui/common/panelSlot';
import type { SliceStore } from '@ui/common/store';

export async function resolveChapter(
    store: SliceStore,
    kind: DataFileKind = 'body',
    shared?: ChapterChoice
): Promise<string> {
    const remembered = shared?.current() ?? '';
    if (remembered !== '') {
        return remembered;
    }
    const list = await store.loadAs('chapters', { params: { kind } });
    const first = kind === 'body' ? list.chapters.find((row) => row.paras > 0) : list.chapters[0];
    const picked = first?.chapter ?? '';
    if (picked !== '') {
        shared?.set(picked);
    }
    return picked;
}

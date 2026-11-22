/** 章选择器＝按 `GET /api/chapters` 生成章列表的共用控件（章号不写死·正文面／剧情面／流程面共用一份·§十七 2 数据驱动）。
 *  使用时机：面板 `mount` 里建一个（要按哪一类数据件列章就传 `kind`），调 `load()` 填选项并拿到默认章，`onChange` 接切章。
 *  限制：这里只生成控件与取清单，不取切片数据；无正文的章标出来但不作默认（避免开屏空白）。 */
import type { DataFileKind } from '@contracts';
import type { ChapterChoice } from '@ui/common/panelSlot';
import type { SliceStore } from '@ui/common/store';

export interface ChapterPicker {
    /** 挂进面板栏里的节点。 */
    readonly node: HTMLElement;
    /** 当前选中的章名（未选＝空串）。 */
    current(): string;
    /** 切章回调。 */
    onChange(handler: (chapter: string) => void): void;
    /** 填选项并返回默认章（清单为空＝回空串并把原因写进 `onEmpty`）。 */
    load(onEmpty?: (reason: string) => void): Promise<string>;
}

export function createChapterPicker(
    store: SliceStore,
    kind: DataFileKind = 'body',
    shared?: ChapterChoice
): ChapterPicker {
    const select = document.createElement('select');
    select.className = 'chapter-picker';
    let current: string = '';
    const handlers: ((chapter: string) => void)[] = [];
    select.addEventListener('change', () => {
        current = select.value;
        shared?.set(current);
        for (const handler of handlers) {
            handler(current);
        }
    });
    return {
        node: select,
        current: () => current,
        onChange: (handler) => {
            handlers.push(handler);
        },
        load: async (onEmpty) => {
            // 清单没回来之前不给一个空下拉：先挂一条说清在等什么（开屏不静默）。
            const pending = document.createElement('option');
            pending.textContent = '（取章清单中…）';
            pending.value = '';
            pending.disabled = true;
            select.append(pending);
            const list = await store.loadAs('chapters', { params: { kind } });
            select.replaceChildren();
            if (list.chapters.length === 0) {
                if (onEmpty !== undefined) {
                    onEmpty(`登记里没有带章号占位的数据件种类「${kind}」`);
                }
                return '';
            }
            for (const row of list.chapters) {
                const option = document.createElement('option');
                option.textContent = kind === 'body' && row.paras === 0 ? `${row.chapter}（无正文）` : row.chapter;
                option.value = row.chapter;
                select.append(option);
            }
            const remembered = shared?.current() ?? '';
            const inList = list.chapters.some((row) => row.chapter === remembered);
            const preferred =
                remembered !== '' && inList
                    ? list.chapters.find((row) => row.chapter === remembered)
                    : kind === 'body'
                      ? list.chapters.find((row) => row.paras > 0)
                      : list.chapters[0];
            const first = preferred ?? list.chapters[0];
            current = first?.chapter ?? '';
            select.value = current;
            shared?.set(current);
            return current;
        },
    };
}

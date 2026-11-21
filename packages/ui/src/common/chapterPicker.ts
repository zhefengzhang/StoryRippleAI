/** 章选择器＝按 `GET /api/chapters` 生成章列表的共用控件（章号不写死·正文面与剧情面共用一份·§十七 2 数据驱动）。
 *  使用时机：面板 `mount` 里建一个，调 `load()` 填选项并拿到默认章（最新的有正文的章），`onChange` 接切章。
 *  限制：这里只生成控件与取清单，不取切片数据；无正文的章标出来但不作默认（避免开屏空白）。 */
import { requestApi } from '@ui/common/requestApi';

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

export function createChapterPicker(): ChapterPicker {
    const select = document.createElement('select');
    select.className = 'chapter-picker';
    let current: string = '';
    const handlers: ((chapter: string) => void)[] = [];
    select.addEventListener('change', () => {
        current = select.value;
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
            const list = await requestApi('GET /api/chapters');
            if (list.chapters.length === 0) {
                if (onEmpty !== undefined) {
                    onEmpty('登记里没有带章号占位的正文件种类');
                }
                return '';
            }
            for (const row of list.chapters) {
                const option = document.createElement('option');
                option.textContent = row.paras > 0 ? row.chapter : `${row.chapter}（无正文）`;
                option.value = row.chapter;
                select.append(option);
            }
            const firstWithText = list.chapters.find((row) => row.paras > 0) ?? list.chapters[0];
            current = firstWithText?.chapter ?? '';
            select.value = current;
            return current;
        },
    };
}

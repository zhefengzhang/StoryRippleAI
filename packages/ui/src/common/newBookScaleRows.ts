/** 新建作品卡片里的三档单选＝全书篇幅／叙事节奏／单章篇幅（作者 2026-12-03 提：建书要能把篇幅口径带进这本书）。
 *  使用时机：`common/newBookCard.ts` 在「目标读者」那一行下面接这三行，选中值读写卡片共享 `state` 的三格，
 *            提交时随 `meta` 原样落进书目那一行与书的 `项目.json`（`meta` 是松散对象·契约不为此改动·
 *            创作侧按书目录里的 `项目.json` 读得到·见 `templates/AGENTS.md` 的文件地图）。
 *  限制：候选表在 `common/newBookForm.ts`（与分类／标签三张表同一处）·这里只画与接点击；
 *        选中态一律由调用侧的 `state` 说了算（重画走卡片整体 repaint·封面与别的行为不各画各的）。 */
import { nbBookLengths, nbChapterLens, nbPaces } from '@ui/common/newBookForm';
import { singleChipRow } from '@ui/common/newBookRows';

/** 卡片共享状态里这三档用到的三格（只引用·不搬家）。 */
export interface ScaleState {
    bookLength: string;
    pace: string;
    chapterLength: string;
}

export interface ScaleRows {
    /** 要接进卡片右列的三行（按 篇幅→节奏→单章 的顺序）。 */
    rows: HTMLElement[];
    /** 卡片整体重画时跟着重画选中态。 */
    paint(): void;
}

export function createScaleRows(state: ScaleState, onChanged: () => void): ScaleRows {
    const ones = [
        singleChipRow({
            label: '全书篇幅',
            options: nbBookLengths,
            dataKey: 'nblen',
            current: () => state.bookLength,
            pick: (value) => {
                state.bookLength = value;
                onChanged();
            },
        }),
        singleChipRow({
            label: '叙事节奏',
            options: nbPaces,
            dataKey: 'nbpace',
            current: () => state.pace,
            pick: (value) => {
                state.pace = value;
                onChanged();
            },
        }),
        singleChipRow({
            label: '单章篇幅',
            options: nbChapterLens,
            dataKey: 'nbclen',
            current: () => state.chapterLength,
            pick: (value) => {
                state.chapterLength = value;
                onChanged();
            },
        }),
    ];
    return {
        rows: ones.map((one) => one.row),
        paint(): void {
            for (const one of ones) {
                one.paint();
            }
        },
    };
}

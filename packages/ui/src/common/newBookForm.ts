/** 新建作品卡片的三张表与取色算法＝旧 `99b-layer.js:2657-2669` 的 `NB_GENRE`／`NB_TAGS`／`NB_COVERS` 与 `nbShade`/`nbGrad`/`nbInk`/`nbDefaultCover`，
 *  外加 `:2704-2716` 那几行单行输入表的形状。
 *  口径：一份不改地照旧搬（这三张表决定卡片里分类／标签的候选与封面的五套配色）；
 *  限制：这里的十六进制值是旧平台 JS 里的数据（封面配色与前景色），不是新写的样式色——样式色仍只在 `tokens.css`（§1 硬约束 6）。 */

export const channels: readonly string[] = ['男频', '女频', '不限'];

/** 旧 `:2670`：频道 → 分类候选。 */
export const nbGenre: Readonly<Record<string, readonly string[]>> = {
    男频: ['都市', '玄幻', '仙侠', '历史', '科幻', '悬疑', '游戏', '体育'],
    女频: ['现代言情', '古代言情', '幻想言情', '悬疑推理', '青春', '仙侠奇缘'],
    不限: ['都市', '玄幻', '仙侠', '悬疑', '科幻', '历史', '言情', '其他'],
};

/** 旧 `:2675`：频道 → 标签候选（最多选 5 个）。 */
export const nbTags: Readonly<Record<string, readonly string[]>> = {
    男频: ['系统', '重生', '升级流', '无敌流', '轻松', '热血', '脑洞', '无限流', '克苏鲁', '种田'],
    女频: ['甜宠', '虐恋', '先婚后爱', '穿书', '种田', '宫斗', '年代', '治愈'],
    不限: ['群像', '单元剧', '冷硬', '轻喜剧', '职场', '民俗'],
};

/** 旧 `:2680`：五套封面配色（渐变·前景色·前景色写进 `--cov-ink`·旧 `:2750`）。 */
export const nbCovers: readonly (readonly [string, string])[] = [
    ['linear-gradient(155deg,#2f7594,#142c3a)', '#e9f3f8'],
    ['linear-gradient(155deg,#8d5a2c,#3a2314)', '#f8efe3'],
    ['linear-gradient(155deg,#4c7a4f,#1c2e20)', '#edf6ea'],
    ['linear-gradient(155deg,#6a4a8e,#291c3d)', '#f2edf9'],
    ['linear-gradient(155deg,#a2404c,#3d151b)', '#f9ebed'],
];

/** 旧 `:2658`：取深一档的颜色做渐变下沿。 */
export function nbShade(hex: string, k: number): string {
    const n = Number.parseInt(hex.slice(1), 16);
    return `rgb(${Math.round(((n >> 16) & 255) * k)},${Math.round(((n >> 8) & 255) * k)},${Math.round(n & 255)})`;
}

/** 旧 `:2663`。 */
export function nbGrad(hex: string): string {
    return `linear-gradient(155deg,${hex},${nbShade(hex, 0.42)})`;
}

/** 旧 `:2664`：亮底用深字、暗底用浅字。 */
export function nbInk(hex: string): string {
    const n = Number.parseInt(hex.slice(1), 16);
    const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return lum > 0.62 ? '#1d1a16' : '#f6f2ea';
}

/** 旧 `:2669`：没手动换过封面时，跟着频道换一套色。 */
export function nbDefaultCover(channel: string): number {
    return channel === '女频' ? 4 : channel === '不限' ? 2 : 0;
}

/** 卡片里那几行单行输入（`id`／`maxlength`／占位／字数读数位都照旧·旧 `:2704-2709`＋`:2715`）。 */
export interface FieldSpec {
    readonly id: string;
    readonly label: string;
    readonly required: boolean;
    readonly max: number;
    readonly placeholder: string;
    readonly counter: string;
}

export const nbFields: readonly FieldSpec[] = [
    { id: 'nbk-name', label: '作品名称', required: true, max: 20, placeholder: '例：仙管所', counter: 'nbk-nc' },
    {
        id: 'nbk-author',
        label: '作者名',
        required: true,
        max: 16,
        placeholder: '笔名，会印在封面上',
        counter: 'nbk-ac',
    },
    {
        id: 'nbk-line',
        label: '一句话简介',
        required: false,
        max: 20,
        placeholder: '例：都市里的妖事，都得先过一遍表',
        counter: 'nbk-lc',
    },
    { id: 'nbk-lead', label: '主角名', required: false, max: 12, placeholder: '选填：读者记人先记名', counter: '' },
];

/** 旧 `nbCounts()`（`:2772`）用的字数读数对（输入框 id·读数 id·上限）。 */
export const nbCounters: readonly (readonly [string, string, number])[] = [
    ['nbk-name', 'nbk-nc', 20],
    ['nbk-author', 'nbk-ac', 16],
    ['nbk-line', 'nbk-lc', 20],
    ['nbk-intro', 'nbk-ic', 500],
];

/** 全书篇幅候选（作者 2026-12-03 提：建书卡片加这一档）·括号里是万字口径·选中就整串存（人读与机器读同一串）。 */
export const nbBookLengths: readonly string[] = [
    '短篇（15万字）',
    '中篇（30万字）',
    '长篇（50万字）',
    '超长篇（80万字以上）',
];

/** 叙事节奏候选（作者同一条提：快／慢／适中）。 */
export const nbPaces: readonly string[] = ['快', '适中', '慢'];

/** 单章篇幅候选（作者同一条提）·括号里是字数区间。 */
export const nbChapterLens: readonly string[] = [
    '主线聚焦（2000~3500字）',
    '主线支线穿插（3500~4500字）',
    '多线并进共演（4000~5500字）',
];

/** 从篇幅档的标签抽出字数口径（给提示与下游用·认不出回空串）。 */
export function nbWordsOf(label: string): string {
    const m = /[（(]([^）)]*)[）)]/.exec(label);
    return m === null ? '' : (m[1] ?? '');
}

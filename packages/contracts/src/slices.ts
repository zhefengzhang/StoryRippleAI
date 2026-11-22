/** 数据切片名单与「改哪个数据件→刷哪些片」的唯一映射（§十七 2：切片由登记生成，不靠各处各写一份）。
 *  使用时机：页面按切片取数与订阅、服务端 publish 事件、`ci:arch` 核对面板与端点登记是否对得上。
 *  限制：切片是投影出来的只读视图，派生态不落盘（§四 原则 5）；加一片＝这里加一行＋服务端一处投影。 */
export const sliceKeys = [
    'project',
    'books',
    'chapters',
    'skeleton',
    'beats',
    'prose',
    'check',
    'flow',
    'state',
    'notes',
    'sessions',
    'sessreq',
    'assets',
    'foreshadow',
    'library',
    'prefs',
] as const;
export type SliceKey = (typeof sliceKeys)[number];

/** 切片名守卫（URL 参数与事件名先过这一关）。 */
export function isSliceKey(raw: unknown): raw is SliceKey {
    return typeof raw === 'string' && (sliceKeys as readonly string[]).includes(raw);
}

/** 数据件种类＝`项目.json` 登记表里 `dataFiles[].kind` 的名单（§8.5）。 */
export const dataFileKinds = [
    'skeleton',
    'design',
    'body',
    'flow',
    'state',
    'note',
    'review',
    'sessreq',
    'noteSession',
    'books',
    'prefs',
    'asset',
    'worldview',
    'foreshadow',
    'rules',
    'ruleIndex',
    'standard',
] as const;
export type DataFileKind = (typeof dataFileKinds)[number];

/** 数据件种类守卫（`项目.json` 与写回入参先过这一关）。 */
export function isDataFileKind(raw: unknown): raw is DataFileKind {
    return typeof raw === 'string' && (dataFileKinds as readonly string[]).includes(raw);
}

/** 改这个数据件该刷哪些切片：服务端 publish 与页面 store 读同一份（§九「路径→切片映射只有一份」）。
 *  写成穷举 Record——新增一种数据件不写映射就编译不过，不会静默漏刷。 */
const slicesOfDataFileByKind: Record<DataFileKind, readonly SliceKey[]> = {
    skeleton: ['skeleton', 'chapters'],
    design: ['beats', 'check', 'chapters', 'prose'],
    body: ['prose', 'check', 'chapters'],
    flow: ['flow', 'chapters'],
    state: ['state', 'chapters'],
    note: ['notes', 'prose', 'beats', 'chapters'],
    review: ['prose', 'beats', 'check'],
    sessreq: ['sessreq', 'chapters'],
    noteSession: ['sessions', 'notes'],
    books: ['books', 'chapters'],
    prefs: ['prefs'],
    asset: ['assets', 'library'],
    worldview: ['library'],
    foreshadow: ['foreshadow'],
    rules: ['library'],
    ruleIndex: ['library'],
    standard: ['library'],
};

/** 旧 REGISTRY（`tools/platform_data.py`）的种类名 → 本表种类名：P3 移植按这一张桥接改名，不留两套叫法。 */
export const legacyKindRows = [{ legacy: 'note-session', kind: 'noteSession' }] as const satisfies readonly {
    legacy: string;
    kind: DataFileKind;
}[];

/** 改这一类数据件该刷哪些切片（服务端 publish 与页面 store 读同一份）。 */
export function slicesOfDataFile(kind: DataFileKind): readonly SliceKey[] {
    return slicesOfDataFileByKind[kind];
}

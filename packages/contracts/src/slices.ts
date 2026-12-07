/** 数据切片名单与「改哪个数据件→刷哪些片」的唯一映射（§十七 2：切片由登记生成，不靠各处各写一份）。
 *  使用时机：页面按切片取数与订阅、服务端 publish 事件、`ci:arch` 核对面板与端点登记是否对得上。
 *  限制：切片是投影出来的只读视图，派生态不落盘（§四 原则 5）；加一片＝这里加一行＋服务端一处投影。 */
export const sliceKeys = [
    'project',
    'books',
    'chapters',
    'chapterstatus',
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
    'prefs',
    'library',
    'graph',
] as const;
export type SliceKey = (typeof sliceKeys)[number];

/** 切片名守卫（URL 参数与事件名先过这一关）。 */
export function isSliceKey(raw: unknown): raw is SliceKey {
    return typeof raw === 'string' && (sliceKeys as readonly string[]).includes(raw);
}

/** 数据件种类＝登记表里 `dataFiles[].kind` 的名单（§8.5）。
 *  `books`/`prefs` 两个种类不再有登记行（负责人 2026-11-28 定）：书目段已并入 `平台登记.json` 本体（`cur`/`books`），
 *  偏好档归书籍项目侧（按当前书目录约定名读写）——种类留着是给写回口、切片映射与闸门豁免认的逻辑名。
 *  `review` 这一类已整个退出（负责人 2026-11-29 定：验收判定不住单独一张件，内联进剧情件与正文件的实体上）：
 *  登记行由启动迁移抹掉，旧件由 `scripts/migrate-review-inline.mts` 搬完归档。 */
export const dataFileKinds = [
    'skeleton',
    'design',
    'body',
    'flow',
    'state',
    'note',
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

/** 数据件种类守卫（`平台登记.json` 与写回入参先过这一关）。 */
export function isDataFileKind(raw: unknown): raw is DataFileKind {
    return typeof raw === 'string' && (dataFileKinds as readonly string[]).includes(raw);
}

/** 改这个数据件该刷哪些切片：服务端 publish 与页面 store 读同一份（§九「路径→切片映射只有一份」）。
 *  写成穷举 Record——新增一种数据件不写映射就编译不过，不会静默漏刷。
 *  `chapterstatus`（章表读数＝逐章章件的投影·顶栏角标与章轨都读它）跟着它那六个源走：
 *  不登记就是「写回生效但页面不刷」（负责人报的那条：删了批注、顶栏角标的待处理数不动）。
 *  验收判定现在落在 `design`／`body` 两件里，所刷的切片就跟着那两件的行走（`beats`／`prose`／`check`）。
 *  〔2026-12-07 补：`body` 原先漏了 `beats`〕改一段正文会把它身上的「已验收」撕销
 *  （服务端回 `reviewCleared`），但 `beats` 不在 `body` 的映射里，剧情面的判定就不会重取、
 *  还显示旧值——看上去写回没生效，其实只是没广播。这条就是定案 §二.2「`reviewCleared` 时
 *  自动广播刷新判定视图」的落地。 */
const slicesOfDataFileByKind: Record<DataFileKind, readonly SliceKey[]> = {
    skeleton: ['skeleton', 'chapters'],
    design: ['beats', 'check', 'chapters', 'prose', 'chapterstatus'],
    body: ['prose', 'beats', 'check', 'chapters', 'chapterstatus'],
    flow: ['flow', 'chapters', 'chapterstatus'],
    state: ['state', 'chapters', 'chapterstatus'],
    note: ['notes', 'prose', 'beats', 'chapters', 'chapterstatus'],
    sessreq: ['sessreq', 'chapters'],
    noteSession: ['sessions', 'notes'],
    books: ['books', 'chapters'],
    prefs: ['prefs'],
    asset: ['assets', 'graph'],
    /** md 载体（世界观／规则本体／规则索引／写作标准库）接文库切片（生产端点＝`GET /api/library`）。
     *  判 6 摘掉空映射时立的口径是「端点与切片同批加」——这一批就是那一批：watcher 认出这四类被平台外改过，
     *  现在真能刷到屏上（否则就是「写回生效但页面不刷」那种看起来做完了的缺口）。 */
    worldview: ['library', 'graph'],
    foreshadow: ['foreshadow'],
    rules: ['library'],
    ruleIndex: ['library'],
    standard: ['library', 'graph'],
};

/** 改这一类数据件该刷哪些切片（服务端 publish 与页面 store 读同一份）。 */
export function slicesOfDataFile(kind: DataFileKind): readonly SliceKey[] {
    return slicesOfDataFileByKind[kind];
}

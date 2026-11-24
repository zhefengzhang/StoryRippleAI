/** `@` 面板那棵树（§4 M-b 的右半边·数据那一层）：把切片读数折成「书 → 章 → 批 → 拍 → 剧情／正文 → 段」六级，
 *  再按路径文本反推已经走到哪一级。`shell/atPicker.ts` 只管弹层与键位，层级与列表都从这里出。
 *  使用时机：`atPicker` 每次 `sync()` 调 `walk()` 定层级、调 `levelItems()` 列当前级。
 *  口径照旧平台 `tools/web/99b-layer.js:3850-3980`（`atList`／`atWalk`／`atSplit`／`atTrailPath`）：
 *  当前书的书名不写进路径、别的书要写；批用「批N」、叶用「剧情／正文」、段写「段N」。
 *  限制：`beats`／`prose` 两片按章取数，所以批／拍／叶／段四级**只有当前章钻得下去**；
 *        别的章停在第 2 级——面板把这一格写成「批／拍只列当前章」，不假装能钻。
 *        段号的口径沿用旧平台：`段N` 里的 N ＝ 段自己的 `pid` 去掉 `p`（不按段序数，序数会随删段漂移）。 */

/** 书目一行（`books` 切片·只取这一件要用的字段）。 */
export interface TreeBook {
    id: string;
    title: string;
    cur: boolean;
    chapters: number;
}

/** 一本书的读数：章清单是全书，批／拍／正文只有 `chapter` 那一章（`''`＝还没取）。 */
export interface TreeData {
    id: string;
    chapters: readonly { chapter: string; paras: number }[];
    beats: readonly {
        beatId: string;
        batchId: string;
        batchName: string;
        sceneLabel: string;
        title: string;
        syn: string;
        paraIds: readonly string[];
        dialogueCount: number;
    }[];
    paras: readonly { pid: string; text: string }[];
    chapter: string;
}

/** 当前级的一项：`hasChild`＝能往下钻（否则 `Tab` 不落定、`↵` 才引用）。 */
export interface AtItem {
    kind: 'book' | 'chapter' | 'batch' | 'beat' | 'plot' | 'prose' | 'para';
    /** 列表第一行那串。 */
    label: string;
    /** 列表第二行那串。 */
    sub: string;
    /** 写进输入框的完整路径（不带 `@`）。 */
    path: string;
    hasChild: boolean;
    /** 往下钻用：书 id／章名／批号／拍号／段 pid。 */
    key: string;
}

/** 路径已经走到的层级；`kind` 决定下一步往哪儿走。 */
export interface TrailStep {
    kind: 'book' | 'chapter' | 'batch' | 'beat' | 'leaf';
    bookId: string;
    bookTitle: string;
    bookCur: boolean;
    chapter: string;
    batchId: string;
    batchLabel: string;
    beatId: string;
    /** 叶的种类（走到第 5 级才有意义）。 */
    leaf: 'plot' | 'prose';
    /** 「正文」这一叶能展开的段 pid（钻第 6 级用）。 */
    paraIds: readonly string[];
}

/** 未走到的两级：缺书＝`needBook`、缺这一章的批拍＝`needChapter`（空串＝不用再取）。 */
export interface WalkResult {
    steps: TrailStep[];
    needBook: string;
    needChapter: string;
}

/** 正则捕获组（`noUncheckedIndexedAccess` 下 `m[1]` 是 `string | undefined`）：缺组当空串。 */
export function group(match: RegExpExecArray, index: number): string {
    return match[index] ?? '';
}

/** 路径文本里最后一段是过滤词，前面几段是层级（旧 `atSplit`）。 */
export function splitSeg(seg: string): { parts: string[]; q: string } {
    const parts = String(seg).split('/');
    let q = '';
    if (parts.length > 0 && parts[parts.length - 1] !== '') {
        q = parts.pop() ?? '';
    }
    return { parts: parts.filter((part) => part !== ''), q };
}

/** 批的那一格（旧口径：没给 `batchId` 的拍落到 `sceneLabel` 那一批）。 */
function batchOf(beat: TreeData['beats'][number]): string {
    return beat.batchId === '' ? beat.sceneLabel : beat.batchId;
}

function emptyStep(book: TreeBook): TrailStep {
    return {
        kind: 'book',
        bookId: book.id,
        bookTitle: book.title,
        bookCur: book.cur,
        chapter: '',
        batchId: '',
        batchLabel: '',
        beatId: '',
        leaf: 'plot',
        paraIds: [],
    };
}

/** 从路径文本反推已经走到哪一级（旧 `atWalk`）：走不通的那一段停下，缺的读数用返回值要。 */
export function walk(parts: readonly string[], books: readonly TreeBook[], data: TreeData | null): WalkResult {
    if (books.length === 0) {
        return { steps: [], needBook: '', needChapter: '' };
    }
    const named = books.find((row) => row.title === parts[0]);
    const fallback = books[0];
    if (fallback === undefined) {
        return { steps: [], needBook: '', needChapter: '' };
    }
    const book = named ?? books.find((row) => row.cur) ?? fallback;
    const index = named === undefined ? 0 : 1;
    const steps: TrailStep[] = [emptyStep(book)];
    if (data === null || data.id !== book.id) {
        return { steps, needBook: book.id, needChapter: '' };
    }
    let needChapter = '';
    for (let i = index; i < parts.length; i += 1) {
        const part = parts[i];
        if (part === undefined) {
            break;
        }
        const last = steps[steps.length - 1];
        if (last === undefined) {
            break;
        }
        if (last.kind === 'book') {
            const hit = data.chapters.find((row) => row.chapter === part);
            if (hit === undefined) {
                break;
            }
            steps.push({ ...last, kind: 'chapter', chapter: hit.chapter });
            if (data.chapter !== hit.chapter) {
                // 别的章：批／拍／正文这四级这一版取不到，停在这一级。
                needChapter = hit.chapter;
                break;
            }
            continue;
        }
        if (last.kind === 'chapter') {
            const beat = data.beats.find(
                (row) => row.sceneLabel === part || batchOf(row) === part || row.batchName === part
            );
            if (beat === undefined) {
                break;
            }
            steps.push({ ...last, kind: 'batch', batchId: batchOf(beat), batchLabel: beat.sceneLabel });
            continue;
        }
        if (last.kind === 'batch') {
            const beat = data.beats.find((row) => row.beatId === part);
            if (beat === undefined) {
                break;
            }
            steps.push({ ...last, kind: 'beat', beatId: beat.beatId });
            continue;
        }
        if (last.kind === 'beat') {
            if (part !== '剧情' && part !== '正文') {
                break;
            }
            const beat = data.beats.find((row) => row.beatId === last.beatId);
            steps.push({
                ...last,
                kind: 'leaf',
                leaf: part === '正文' ? 'prose' : 'plot',
                paraIds: beat?.paraIds ?? [],
            });
            continue;
        }
        if (last.leaf === 'prose' && /^段p?\d+$/.test(part)) {
            steps.push({ ...last, paraIds: [`p${part.replace(/^段p?/, '')}`] });
        }
        break;
    }
    return { steps, needBook: '', needChapter };
}

/** 段的显示名（旧口径 `段N`：N 取 `pid` 去掉 `p`）。 */
export function paraLabel(pid: string): string {
    return `段${pid.replace(/^p/, '')}`;
}

/** 当前书的书名不写进路径，别的书要写。 */
function prefixOf(trail: readonly TrailStep[]): string {
    const first = trail[0];
    return first === undefined || first.bookCur ? '' : `${first.bookTitle}/`;
}

/** 拍那一级的路径前缀（书/章/批）。 */
function beatPrefix(trail: readonly TrailStep[]): string {
    return `${prefixOf(trail)}${trail[1]?.chapter ?? ''}/${trail[2]?.batchLabel ?? ''}/${trail[3]?.beatId ?? ''}`;
}

/** 当前级列表（旧 `atList`）：`trail` 长度决定停在哪一级，每项自带「引用这一级」的 path。 */
export function levelItems(trail: readonly TrailStep[], books: readonly TreeBook[], data: TreeData | null): AtItem[] {
    if (trail.length === 0) {
        return books.map((book) => ({
            kind: 'book',
            label: book.title,
            sub: book.cur ? `当前书 · ${book.chapters} 章` : `${book.chapters} 章`,
            path: book.title,
            hasChild: true,
            key: book.id,
        }));
    }
    if (data === null) {
        return [];
    }
    const pre = prefixOf(trail);
    if (trail.length === 1) {
        return data.chapters.map((row) => {
            const mine = data.chapter === row.chapter;
            const beats = mine ? data.beats.length : 0;
            const paras = mine ? data.paras.length : 0;
            return {
                kind: 'chapter' as const,
                label: row.chapter,
                sub: mine ? `${beats} 拍 · ${paras} 段` : `${row.paras} 段正文 · 批／拍只列当前章`,
                path: `${pre}${row.chapter}`,
                hasChild: true,
                key: row.chapter,
            };
        });
    }
    const chapter = trail[1]?.chapter ?? '';
    if (trail.length === 2) {
        const batches = new Map<string, { label: string; name: string; n: number }>();
        for (const beat of data.beats) {
            const key = batchOf(beat);
            const row = batches.get(key);
            if (row === undefined) {
                batches.set(key, { label: beat.sceneLabel, name: beat.batchName, n: 1 });
            } else {
                row.n += 1;
            }
        }
        return [...batches.entries()].map(([key, row]) => ({
            kind: 'batch' as const,
            label: row.name === '' ? row.label : `${row.label} ${row.name}`,
            sub: `${row.n} 拍`,
            path: `${pre}${chapter}/${row.label}`,
            hasChild: true,
            key,
        }));
    }
    if (trail.length === 3) {
        const batch = trail[2];
        if (batch === undefined) {
            return [];
        }
        return data.beats
            .filter((beat) => batchOf(beat) === batch.batchId)
            .map((beat) => {
                const cut = beat.syn.length > 26 ? `${beat.syn.slice(0, 26)}…` : beat.syn;
                return {
                    kind: 'beat' as const,
                    label: beat.title === '' ? beat.beatId : `${beat.beatId} ${beat.title}`,
                    sub: `${cut === '' ? '无梗概' : cut}${beat.paraIds.length > 0 ? ` · ${beat.paraIds.length} 段` : ''}`,
                    path: `${pre}${chapter}/${batch.batchLabel}/${beat.beatId}`,
                    hasChild: true,
                    key: beat.beatId,
                };
            });
    }
    if (trail.length === 4) {
        const head = trail[3];
        if (head === undefined) {
            return [];
        }
        const beat = data.beats.find((row) => row.beatId === head.beatId);
        const ids = beat?.paraIds ?? [];
        const paraBase = beatPrefix(trail);
        return [
            {
                kind: 'plot',
                label: '剧情',
                sub: `${beat === undefined || beat.syn === '' ? '无梗概' : `梗概 ${beat.syn.length} 字`}${
                    (beat?.dialogueCount ?? 0) > 0 ? ` · ${beat?.dialogueCount ?? 0} 句台本` : ''
                }`,
                path: `${paraBase}/剧情`,
                hasChild: false,
                key: 'plot',
            },
            {
                kind: 'prose',
                label: '正文',
                sub: ids.length === 0 ? '这一段还没有正文' : `${ids.length} 段`,
                path: `${paraBase}/正文`,
                hasChild: ids.length > 1,
                key: 'prose',
            },
        ];
    }
    const ids = trail[4]?.paraIds;
    if (ids === undefined) {
        return [];
    }
    const base = `${beatPrefix(trail)}/正文`;
    return ids.map((pid) => {
        const text = data.paras.find((row) => row.pid === pid)?.text ?? '';
        return {
            kind: 'para' as const,
            label: paraLabel(pid),
            sub: text === '' ? '（空段）' : `${text.slice(0, 34)}${text.length > 34 ? '…' : ''}`,
            path: `${base}/${paraLabel(pid)}`,
            hasChild: false,
            key: pid,
        };
    });
}

/** `trail` 前 n 级折成路径串（面包屑点哪一级回哪一级用·旧 `atTrailPath`）。 */
export function trailPath(trail: readonly TrailStep[], n: number): string {
    const segs: string[] = [];
    for (let i = 0; i < Math.min(n, trail.length); i += 1) {
        const step = trail[i];
        if (step === undefined) {
            break;
        }
        if (i === 0) {
            if (!step.bookCur) {
                segs.push(step.bookTitle);
            }
        } else if (i === 1) {
            segs.push(step.chapter);
        } else if (i === 2) {
            segs.push(step.batchLabel);
        } else if (i === 3) {
            segs.push(step.beatId);
        } else {
            segs.push(step.leaf === 'prose' ? '正文' : '剧情');
        }
    }
    return segs.join('/');
}

/** 面包屑上每一格的字（当前书的书名不占一格·旧口径）。 */
export function trailCrumb(trail: readonly TrailStep[]): { label: string; to: number }[] {
    const rows: { label: string; to: number }[] = [{ label: '书', to: 0 }];
    trail.forEach((step, index) => {
        if (index === 0 && step.bookCur) {
            return;
        }
        const label =
            index === 0
                ? step.bookTitle
                : index === 1
                  ? step.chapter
                  : index === 2
                    ? step.batchLabel
                    : index === 3
                      ? step.beatId
                      : step.leaf === 'prose'
                        ? '正文'
                        : '剧情';
        rows.push({ label, to: index + 1 });
    });
    return rows;
}

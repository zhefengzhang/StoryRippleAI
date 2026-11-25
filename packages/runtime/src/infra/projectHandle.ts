/** 项目句柄：`--project <小说项目根>` 在这一处解析，其余地方一律走句柄（§8.5·消 H10 的「ROOT 写死＋拼路径」）。
 *  使用时机：启动壳解析命令行 → `openProject()` → 句柄注入服务端与用例；写回白名单按同一张登记表放行。
 *  限制：缺 `项目.json` 或形状不合契约＝启动即抛错并给生成命令，不静默套内置默认（那是第二真相）；
 *        任何越出项目根的绝对路径＝抛错（白名单的底座）；句柄只读，不改调用方传进来的对象。 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
    booksFileSchema,
    projectFileSchema,
    type DataFileEntry,
    type DataFileKind,
    type ProjectFile,
} from '@contracts';

export const projectFileName = '项目.json';

/** 项目句柄类错误：缺登记件、形状不合契约、路径越界（消息里给生成命令）。 */
export class ProjectHandleError extends Error {
    public constructor(message: string) {
        super(message);
        this.name = 'ProjectHandleError';
    }
}

/** 一个小说项目的句柄：根目录＋登记件＋按登记取路径（其余地方不再拼路径）。
 *  多书（P6）：`书目.json` 的 `cur` 指到哪一本，那本书自己的数据件就从那一本的目录里读——两类行跟着换：
 *  `file` 带 `{chapter}` 占位的章级行，与标了 `book: true` 的书级行（资产库·负责人 2026-11-27 定每本书一份）；
 *  项目级的行（书目、会话分区、会话队列这类平台内部账）不跟着换。路径只在这一处按当前书拼，别处不得自己拼。 */
export interface ProjectHandle {
    readonly id: string;
    readonly name: string;
    readonly rootAbs: string;
    readonly file: ProjectFile;
    /** 项目内相对路径 → 绝对路径（越出项目根且不在当前书目录里＝抛错）。 */
    absOf(rel: string): string;
    /** 书目录 → 绝对路径：项目内相对路径或项目外的绝对路径都行（书可以建在工作区之外·§4 Q(a)·2026-11-26 判）。 */
    absOfBook(rel: string): string;
    /** 绝对路径 → 项目内相对路径（项目内一律正斜杠；项目外回绝对路径本身·日志与留痕照旧看得懂）。 */
    relOf(absPath: string): string;
    entriesOf(kind: DataFileKind): readonly DataFileEntry[];
    /** 章名占位是 `{chapter}`（如 `第18章`／`序章`）·不带占位的 kinds 不传章名。 */
    dataFileOf(kind: DataFileKind, chapter?: string): string;
    /** 当前书目录内的相对路径 → 绝对路径（书级件：`资产库/<库>/<区>/<档>.json` 这种）。
     *  书建在库外时这一处就是那一本自己的边界；越出当前书目录＝抛错。 */
    bookFileOf(rel: string): string;
    /** 登记行落在哪个目录（绝对）：带 `{chapter}` 占位的行与标了 `book` 的书级行按当前书目录解析，其余按项目根。 */
    dataDirAbs(entry: DataFileEntry): string;
    /** 当前书在项目里的目录（`.`＝项目根本身·单书期就是这一种；可以是项目外的绝对路径）。 */
    bookDir(): string;
    /** 当前书目录的绝对路径（书建在库外时就是那个绝对目录）：书级单件（如 `世界观.json`）按这一处解析。 */
    bookDirAbs(): string;
    /** 把句柄指到另一本书（切书＝只改这一处·章级数据件的路径都跟着走）。 */
    useBook(dir: string): void;
}

function toPosix(rel: string): string {
    return rel.split(path.sep).join('/');
}

function sameOrInside(candidate: string, base: string): boolean {
    const normalizedBase = base.toLowerCase().replace(/[\\/]+$/, '');
    const normalizedCandidate = candidate.toLowerCase();
    return normalizedCandidate === normalizedBase || normalizedCandidate.startsWith(normalizedBase + path.sep);
}

/** 读 `项目.json` 并过契约；缺件或不合契约＝抛错（不内置默认·那是第二真相）。 */
export function openProject(rootArg: string): ProjectHandle {
    const rootAbs = path.resolve(rootArg);
    const projectFileAbs = path.join(rootAbs, projectFileName);
    if (!existsSync(projectFileAbs)) {
        throw new ProjectHandleError(
            `项目根没有 ${projectFileName}：${rootAbs}\n生成它：node scripts/init-project.mts --project ${rootArg}`
        );
    }
    const raw: unknown = JSON.parse(readFileSync(projectFileAbs, 'utf8'));
    const parsed = projectFileSchema.safeParse(raw);
    if (!parsed.success) {
        const issues = parsed.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；');
        throw new ProjectHandleError(`${projectFileName} 不合契约（${projectFileName} schema）：${issues}`);
    }
    const file = parsed.data;
    const byKind = new Map<DataFileKind, DataFileEntry[]>();
    for (const entry of file.dataFiles) {
        const list = byKind.get(entry.kind);
        if (list) {
            list.push(entry);
        } else {
            byKind.set(entry.kind, [entry]);
        }
    }

    const absOfBook = (rel: string): string => {
        const clean = rel.trim();
        if (clean === '') {
            throw new ProjectHandleError('书目录是空串');
        }
        // 项目外的绝对路径：负责人 2026-11-26 判（书可以建在工作区之外）——这一本自己选的·放行。
        if (isAbsDir(clean)) {
            return path.resolve(clean);
        }
        const abs = path.resolve(rootAbs, clean);
        if (!sameOrInside(abs, rootAbs)) {
            throw new ProjectHandleError(`路径越出项目根：${clean}`);
        }
        return abs;
    };

    const absOf = (rel: string): string => {
        const abs = path.resolve(rootAbs, rel);
        // 项目内一律放行；项目外只放行当前书目录里的路径（负责人 2026-11-26 判：书可以建在工作区之外·
        // 那一本自己的章级数据件就在那儿·除它之外仍不许写出项目根）。
        if (!sameOrInside(abs, rootAbs) && !sameOrInside(abs, bookAbsRoot)) {
            throw new ProjectHandleError(`路径越出项目根：${rel}`);
        }
        return abs;
    };

    /** 当前书目录（`.`＝项目根）。只有章级行跟着走，所以这一处就是多书的唯一开关。
     *  `bookAbsRoot`＝当前书的绝对目录（书可以建在工作区之外·§4 Q(a)·2026-11-26 判）。 */
    let bookRel = '.';
    let bookAbsRoot = rootAbs;
    const isAbsDir = (dir: string): boolean => /^[A-Za-z]:[\\/]/.test(dir) || dir.startsWith('/');
    const bookPrefix = (): string => {
        if (bookRel === '' || bookRel === '.') {
            return '';
        }
        if (isAbsDir(bookRel)) {
            return `${bookAbsRoot}${path.sep}`;
        }
        return `${bookRel.replace(/\/+$/, '').replace(/^\/+/, '')}/`;
    };
    const dataDirAbs = (entry: DataFileEntry): string =>
        entry.file.includes('{chapter}') || entry.book ? absOf(`${bookPrefix()}${entry.dir}`) : absOf(entry.dir);

    /** 当前书目录内的相对路径（书级件走这一条：资产库每本书一份）·越出当前书目录＝抛错。 */
    const bookFileOf = (rel: string): string => {
        const clean = rel.trim().split('\\').join('/');
        if (clean === '' || clean.startsWith('/') || /^[A-Za-z]:/.test(clean)) {
            throw new ProjectHandleError(`书级件要写当前书目录内的相对路径：${rel}`);
        }
        const abs = path.resolve(bookAbsRoot, clean);
        if (!sameOrInside(abs, bookAbsRoot)) {
            throw new ProjectHandleError(`路径越出当前书目录：${rel}`);
        }
        return abs;
    };

    return {
        id: file.id,
        name: file.name,
        rootAbs,
        file,
        absOf,
        absOfBook,
        relOf: (absPath: string): string => {
            const abs = path.resolve(absPath);
            // 项目外（＝当前书建在工作区之外）的绝对路径：回它自己·不折成 `../../..`（那一串看不出是哪）。
            if (!sameOrInside(abs, rootAbs) && abs !== rootAbs) {
                return abs;
            }
            return toPosix(path.relative(rootAbs, abs));
        },
        entriesOf: (kind: DataFileKind): readonly DataFileEntry[] => byKind.get(kind) ?? [],
        dataFileOf: (kind: DataFileKind, chapter?: string): string => {
            const entries = byKind.get(kind);
            if (!entries || entries.length === 0) {
                throw new ProjectHandleError(`数据件未登记：${kind}`);
            }
            const entry = entries.length === 1 ? entries[0]! : pickChapterEntry(entries, kind, chapter);
            const fileName = entry.file.replace('{chapter}', chapter ?? '');
            return path.join(dataDirAbs(entry), fileName);
        },
        dataDirAbs,
        bookFileOf,
        bookDir: (): string => bookRel,
        bookDirAbs: (): string => bookAbsRoot,
        useBook: (dir: string): void => {
            const clean = dir.trim();
            if (clean === '') {
                throw new ProjectHandleError('书目录是空串（书目登记里这一本的 dir 没写）');
            }
            // 项目外的绝对路径：负责人 2026-11-26 判（书可以建在工作区之外）——这一本是负责人自己选的·放行。
            if (isAbsDir(clean)) {
                bookAbsRoot = path.resolve(clean);
                bookRel = bookAbsRoot;
                return;
            }
            const abs = absOfBook(clean);
            bookRel = clean.replace(/\/+$/, '');
            bookAbsRoot = abs;
        },
    };
}

/** 按 `书目.json` 的 `cur` 把句柄指到当前书（P6 启动侧的入口）。
 *  没有这一份登记件、认不出 `cur` 那一本、或那一本没登记目录＝留在项目根回空串（单书期口径·不拦启动）。 */
export function applyCurrentBook(handle: ProjectHandle): string {
    let abs: string;
    try {
        abs = handle.dataFileOf('books');
    } catch {
        return '';
    }
    if (!existsSync(abs)) {
        return '';
    }
    let dir = '';
    try {
        const parsed = booksFileSchema.safeParse(JSON.parse(readFileSync(abs, 'utf8')));
        if (!parsed.success) {
            return '';
        }
        const hit = parsed.data.books.find((book) => book.id === parsed.data.cur);
        dir = hit?.dir ?? '';
    } catch {
        return '';
    }
    if (dir === '' || dir === '.') {
        return '';
    }
    try {
        handle.useBook(dir);
    } catch {
        return '';
    }
    return dir;
}

function pickChapterEntry(entries: readonly DataFileEntry[], kind: DataFileKind, chapter?: string): DataFileEntry {
    const withChapter = entries.filter((entry) => entry.file.includes('{chapter}'));
    if (withChapter.length === 0) {
        return entries[0]!;
    }
    if (chapter === undefined) {
        throw new ProjectHandleError(`数据件 ${kind} 需要章名（登记里有带 {chapter} 占位的行）`);
    }
    return withChapter[0]!;
}

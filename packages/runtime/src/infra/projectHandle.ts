/** 项目句柄：`--project <小说项目根>` 在这一处解析，其余地方一律走句柄（§8.5·消 H10 的「ROOT 写死＋拼路径」）。
 *  使用时机：启动壳解析命令行 → `openProject()` → 句柄注入服务端与用例；写回白名单按同一张登记表放行。
 *  限制：缺 `项目.json` 或形状不合契约＝启动即抛错并给生成命令，不静默套内置默认（那是第二真相）；
 *        任何越出项目根的绝对路径＝抛错（白名单的底座）；句柄只读，不改调用方传进来的对象。 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { projectFileSchema, type DataFileEntry, type DataFileKind, type ProjectFile } from '@contracts';

export const projectFileName = '项目.json';

/** 项目句柄类错误：缺登记件、形状不合契约、路径越界（消息里给生成命令）。 */
export class ProjectHandleError extends Error {
    public constructor(message: string) {
        super(message);
        this.name = 'ProjectHandleError';
    }
}

/** 一个小说项目的句柄：根目录＋登记件＋按登记取路径（其余地方不再拼路径）。 */
export interface ProjectHandle {
    readonly id: string;
    readonly name: string;
    readonly rootAbs: string;
    readonly file: ProjectFile;
    /** 项目内相对路径 → 绝对路径（越出根＝抛错）。 */
    absOf(rel: string): string;
    /** 绝对路径 → 项目内相对路径（一律正斜杠·登记与留痕都用这一种写法）。 */
    relOf(absPath: string): string;
    entriesOf(kind: DataFileKind): readonly DataFileEntry[];
    /** 章名占位是 `{chapter}`（如 `第18章`／`序章`）·不带占位的 kinds 不传章名。 */
    dataFileOf(kind: DataFileKind, chapter?: string): string;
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

    const absOf = (rel: string): string => {
        const abs = path.resolve(rootAbs, rel);
        if (!sameOrInside(abs, rootAbs)) {
            throw new ProjectHandleError(`路径越出项目根：${rel}`);
        }
        return abs;
    };

    return {
        id: file.id,
        name: file.name,
        rootAbs,
        file,
        absOf,
        relOf: (absPath: string): string => toPosix(path.relative(rootAbs, absPath)),
        entriesOf: (kind: DataFileKind): readonly DataFileEntry[] => byKind.get(kind) ?? [],
        dataFileOf: (kind: DataFileKind, chapter?: string): string => {
            const entries = byKind.get(kind);
            if (!entries || entries.length === 0) {
                throw new ProjectHandleError(`数据件未登记：${kind}`);
            }
            const entry = entries.length === 1 ? entries[0]! : pickChapterEntry(entries, kind, chapter);
            const fileName = entry.file.replace('{chapter}', chapter ?? '');
            return absOf(entry.dir + '/' + fileName);
        },
    };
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

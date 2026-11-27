/** 原子写（LF 口径）：写临时文件再 rename，NTFS 上偶发的 `EPERM`／`EBUSY` 先退避重试再报错（§九·§十五 风险 1）。
 *  使用时机：所有数据件写回都走这里；写前按需备份，失败由调用方落留痕（`writeJournal`）并向界面显性报错。
 *  限制：退避序列固定 25／50／100／200／400 ms（共 5 次重试）——不无限重试，也不一次失败就 500；
 *        换行一律归一到 LF（与本书 LF 口径一致），JSON 数据件写法与旧基线一致（两空格缩进＋末尾换行）。 */
import { copyFile, mkdir, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BoundedLru, sha1Hex12 } from '@runtime/core';

const backoffMs: readonly number[] = [25, 50, 100, 200, 400];
const retryableCodes: readonly string[] = ['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'];

/** 写盘选项：给了 `backupDirAbs` 就先把被覆盖的旧件备份一份。 */
export interface AtomicWriteOptions {
    /** 给了就把被覆盖的旧件先备份到这里（相对项目根的写法会折成文件名）。 */
    backupDirAbs?: string;
    /** 备份时用的项目内相对路径（不传＝用绝对路径的尾巴）。 */
    relForBackup?: string;
}

/** 写盘结果：写到了哪、多少字节、重试了几次、备份落哪。 */
export interface AtomicWriteResult {
    absPath: string;
    bytes: number;
    attempts: number;
    backupAbs: string | null;
}

/** 换行归一到 LF（本书 LF 口径·CRLF 一律折掉）。 */
export function toLf(text: string): string {
    return text.replace(/\r\n?/g, '\n');
}

/** 数据件的排版样式（缩进单位、末尾换行、换行种类·判 5 补第三样）。
 *  写回要照件里原有的样式，不套一个固定值：本书章件在盘上是 1 空格缩进（Python `json.dumps(indent=1)`），
 *  会话请求与偏好是 2 空格——统一按 2 空格写回去会把整份文件重排·版本库 diff 成倍爆量
 *  （与「落盘不得给旧条目添默认字段」同一条口径·计划 §九）。换行同理：`可视化/数据/书目.json` 是 CRLF，
 *  无条件折成 LF 会让整份逐行 diff。 */
export interface JsonStyle {
    indent: number;
    trailingNewline: boolean;
    eol: '\n' | '\r\n';
}

/** 没得参照时的样式（新建件＝旧 Python 基线的写法：2 空格＋末尾换行＋LF）。 */
export const defaultJsonStyle: JsonStyle = { indent: 2, trailingNewline: true, eol: '\n' };

/** 从件里现有文本读样式（读不出来按旧 Python 基线的写法：2 空格＋末尾换行）。 */
export function detectJsonStyle(text: string): JsonStyle {
    const lines = text.split('\n');
    let indent = 0;
    for (let i = 1; i < lines.length; i += 1) {
        const line = lines[i] ?? '';
        const spaces = line.length - line.trimStart().length;
        if (line.trim() !== '' && spaces > 0) {
            indent = spaces;
            break;
        }
    }
    const crlf = (text.match(/\r\n/g) ?? []).length;
    const bareLf = (text.match(/(?<!\r)\n/g) ?? []).length;
    return {
        // 紧凑件（单行·测不出缩进）回 0：`JSON.stringify(value, null, 0)` 就是原样的无线格式（D-28），
        // 撑成 2 空格会把一份单行件改成多行·diff 一屏。多行件测不出缩进才按旧基线的 2 空格。
        indent: indent > 0 && indent <= 8 ? indent : lines.length > 1 ? 2 : 0,
        trailingNewline: text.endsWith('\n'),
        eol: crlf > 0 && crlf >= bareLf ? '\r\n' : '\n',
    };
}

/** 按文本自己的换行种类落盘：件里是 CRLF 就维持 CRLF（否则逐行 diff），没有 CR 就一律 LF（本书 LF 口径）。 */
export function matchWrittenEol(text: string): string {
    if (!text.includes('\r\n')) {
        return text.replace(/\r/g, '');
    }
    return text.replace(/(?<!\r)\n/g, '\r\n');
}

/** 数据件的 JSON 写法（按样式缩进＋按样式的换行种类与末尾换行）。 */
export function renderJson(value: unknown, style: JsonStyle = defaultJsonStyle): string {
    const text = JSON.stringify(value, null, style.indent);
    const withTail = style.trailingNewline ? `${text}\n` : text;
    return style.eol === '\r\n' ? withTail.replace(/\n/g, '\r\n') : withTail;
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}

function errorCode(error: unknown): string {
    return error instanceof Error && 'code' in error ? String((error as { code: unknown }).code) : '';
}

/** 备份名里的时刻＝与旧基线 `viz_server.ts()` 同一格式（本地时区·秒精度）——新旧两套服务往同一目录写备份，命名不得两套。 */
function backupStamp(date: Date = new Date()): string {
    const pad = (value: number): string => (value < 10 ? `0${value}` : String(value));
    return `${String(date.getFullYear())}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(
        date.getMinutes()
    )}${pad(date.getSeconds())}`;
}

/** 备份目标名：同一秒内两笔写回不得互相盖掉前一份（旧基线命名不变·第二笔起加序号）。 */
async function backupTarget(dirAbs: string, flat: string): Promise<string> {
    const stamp = backupStamp();
    for (let n = 1; n < 60; n += 1) {
        const suffix = n === 1 ? '' : `-${n}`;
        const candidate = path.join(dirAbs, `${flat}-${stamp}${suffix}.bak`);
        try {
            await stat(candidate);
        } catch {
            return candidate;
        }
    }
    return path.join(dirAbs, `${flat}-${stamp}-${Date.now()}.bak`);
}

async function backupExisting(absPath: string, options: AtomicWriteOptions): Promise<string | null> {
    if (!options.backupDirAbs) {
        return null;
    }
    try {
        await stat(absPath);
    } catch {
        return null;
    }
    // 与旧基线 `backup(rel)` 同名同形：项目内相对路径折成文件名＋`-<本地时刻>.bak`（旧件原字节拷过去·不改内容）。
    // 折名时连 Windows 不合法字符一起换掉：书建在项目根之外时 `relOf` 回的是**绝对路径**，
    // 直接当文件名会得到 `D:_Work_...`——Windows 把冒号后面那一段当成备用数据流（ADS），
    // 结果备份变成一个 0 字节的 `D` 文件、真正的内容藏在它的隐藏流里（判 8 那条「谁写谁留痕」就断了）。
    const flat = (options.relForBackup ?? path.basename(absPath)).replace(/[\\/:*?"<>|]/g, '_');
    await mkdir(options.backupDirAbs, { recursive: true });
    const backupAbs = await backupTarget(options.backupDirAbs, flat);
    await copyFile(absPath, backupAbs);
    return backupAbs;
}

/** 自己写过的件：`absPath → 落盘那一份的内容指纹`（判 8·watcher 吞自写的唯一出处）。
 *  在原子写这一处记（22 个调用点自动同一口径），watcher 只比不算——两侧不同尺就是 D-32 翻版。
 *  有界：上限按写回口数量给余量（512 份·每份一个 12 位指纹），不用无界 Map。 */
const selfWrites = new BoundedLru<string>({
    maxEntries: 512,
    maxBytes: 64 * 1024,
    bytesOf: (hash: string): number => hash.length * 2,
});

/** 这一件最近一次是不是本进程自己写的（内容指纹与盘上那份比得出）。 */
export function lastSelfWrite(absPath: string): string | null {
    return selfWrites.get(absPath) ?? null;
}

async function renameWithRetry(tmpAbs: string, absPath: string): Promise<number> {
    let attempts = 0;
    for (;;) {
        attempts += 1;
        try {
            await rename(tmpAbs, absPath);
            return attempts;
        } catch (error) {
            const code = errorCode(error);
            if (!retryableCodes.includes(code) || attempts > backoffMs.length) {
                throw error;
            }
            await sleep(backoffMs[attempts - 1]!);
        }
    }
}

/** 原子写入口：临时文件＋rename，可重试错误按退避序列重试（失败抛出·由调用方留痕）。 */
export async function atomicWriteLf(
    absPath: string,
    text: string,
    options: AtomicWriteOptions = {}
): Promise<AtomicWriteResult> {
    const content = matchWrittenEol(text);
    await mkdir(path.dirname(absPath), { recursive: true });
    const backupAbs = await backupExisting(absPath, options);
    const tmpAbs = `${absPath}.tmp-${process.pid}-${Date.now()}`;
    await writeFile(tmpAbs, content, 'utf8');
    const attempts = await renameWithRetry(tmpAbs, absPath);
    selfWrites.set(absPath, sha1Hex12(content));
    return { absPath, bytes: Buffer.byteLength(content, 'utf8'), attempts, backupAbs };
}

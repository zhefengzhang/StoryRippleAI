/** 把旧的 `可视化/数据/第N章验收.json` 搬进实体件（负责人 2026-11-29 定：验收判定不住单独一张件）。
 *  做三件事：① 把 `beat` 区的条目按拍号写进 `章节创作/第N章剧情.json` 的 `beats[].review`；
 *  ② 把 `para` 区的条目按 pid 写进 `章节创作/第N章正文.json` 的 `paras[].review`；
 *  ③ 旧验收件挪进 `<备份目录>/删除/` 归档（不销毁·可撑销）。
 *  使用时机：`node scripts/migrate-review-inline.mts [--project <平台仓根>] [--book <书目录>] [--dry-run]`。
 *  限制：条目原样搬（`state`／`hash`／`updatedAt` 一字不改）——旧条目锁的就是同一把现算指纹，
 *        搬完不会莫名作废；对不上实体的条目不硬塞，报出来由人处置（旧件仍在归档里）；
 *        落盘照件里原有排版（缩进／末尾换行／换行种类），只动那一格，其余字段原样带过；
 *        脚本直跑解析不了 `@runtime` 别名，所以这里自己写一份最小样式探测与原子写（口径与 `atomicWriteLf` 一致）。 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

interface ReviewEntry {
    state: string;
    hash: string;
    updatedAt: string;
}

interface JsonStyle {
    indent: number;
    trailingNewline: boolean;
    eol: '\n' | '\r\n';
}

function flagValue(name: string): string | null {
    const argv = process.argv.slice(2);
    const index = argv.indexOf(name);
    if (index >= 0) {
        return argv[index + 1] ?? null;
    }
    const inline = argv.find((item) => item.startsWith(`${name}=`));
    return inline === undefined ? null : inline.slice(name.length + 1);
}

/** 样式探测与渲染＝`packages/runtime/src/infra/atomicWriteLf.ts` 同一口径的最小版（脚本侧不引 runtime）。 */
function detectJsonStyle(text: string): JsonStyle {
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
        indent: indent > 0 && indent <= 8 ? indent : lines.length > 1 ? 2 : 0,
        trailingNewline: text.endsWith('\n'),
        eol: crlf > 0 && crlf >= bareLf ? '\r\n' : '\n',
    };
}

function renderJson(value: unknown, style: JsonStyle): string {
    const text = JSON.stringify(value, null, style.indent);
    const withTail = style.trailingNewline ? `${text}\n` : text;
    return style.eol === '\r\n' ? withTail.replace(/\n/g, '\r\n') : withTail;
}

/** 写也要原子（D-31）：同名临时件＋rename，半截的实体件会让下一次读直接崩。 */
async function writeAtomic(absPath: string, text: string): Promise<void> {
    const temp = `${absPath}.tmp`;
    await writeFile(temp, text, 'utf8');
    renameSync(temp, absPath);
}

/** 件名里的章名（`第1章验收.json` → `第1章`）。认不出来＝空串（跳过并报）。 */
function chapterOf(fileName: string): string {
    const hit = /^(.+?)验收\.json$/.exec(fileName);
    return hit === null ? '' : hit[1]!;
}

/** 一章的验收件 → 两份实体件的搬运读数。 */
interface Moved {
    beats: number;
    paras: number;
    unmatchedBeats: string[];
    unmatchedParas: string[];
    missingFiles: string[];
}

/** 把条目按 id／pid 落到实体件的对应实体上（找不到实体的报出来·不硬塞）。 */
function identityText(value: unknown): string {
    if (typeof value === 'string') {
        return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    return '';
}

function applyEntries(
    entities: Record<string, unknown>[],
    keyField: string,
    entries: Record<string, ReviewEntry>,
    unmatched: string[]
): number {
    let applied = 0;
    for (const [id, entry] of Object.entries(entries)) {
        const hit = entities.find((entity) => identityText(entity[keyField]) === id);
        if (hit === undefined) {
            unmatched.push(id);
            continue;
        }
        hit['review'] = entry;
        applied += 1;
    }
    return applied;
}

/** 一份实体件里的搬运任务（剧情件按拍号、正文件按 pid·两族同一套做法）。 */
interface MoveJob {
    target: string;
    entries: Record<string, ReviewEntry>;
    keyField: string;
    unmatched: string[];
    collect: (file: Record<string, unknown>) => Record<string, unknown>[];
    tally: (count: number) => void;
}

async function moveOneChapter(bookAbs: string, chapter: string, dryRun: boolean): Promise<Moved> {
    const out: Moved = { beats: 0, paras: 0, unmatchedBeats: [], unmatchedParas: [], missingFiles: [] };
    const reviewAbs = path.join(bookAbs, '可视化', '数据', `${chapter}验收.json`);
    const review = JSON.parse(readFileSync(reviewAbs, 'utf8')) as {
        beat?: Record<string, ReviewEntry>;
        para?: Record<string, ReviewEntry>;
    };
    const jobs: MoveJob[] = [
        {
            target: path.join(bookAbs, '章节创作', `${chapter}剧情.json`),
            entries: review.beat ?? {},
            keyField: 'id',
            unmatched: out.unmatchedBeats,
            tally: (count) => {
                out.beats += count;
            },
            collect: (file) => {
                const scenes = Array.isArray(file['scenes']) ? (file['scenes'] as Record<string, unknown>[]) : [];
                const beats: Record<string, unknown>[] = [];
                for (const scene of scenes) {
                    if (Array.isArray(scene['beats'])) {
                        beats.push(...(scene['beats'] as Record<string, unknown>[]));
                    }
                }
                return beats;
            },
        },
        {
            target: path.join(bookAbs, '章节创作', `${chapter}正文.json`),
            entries: review.para ?? {},
            keyField: 'pid',
            unmatched: out.unmatchedParas,
            tally: (count) => {
                out.paras += count;
            },
            collect: (file) => (Array.isArray(file['paras']) ? (file['paras'] as Record<string, unknown>[]) : []),
        },
    ];

    for (const job of jobs) {
        if (Object.keys(job.entries).length === 0) {
            continue;
        }
        if (!existsSync(job.target)) {
            out.missingFiles.push(path.relative(bookAbs, job.target).split(path.sep).join('/'));
            continue;
        }
        const text = readFileSync(job.target, 'utf8');
        const style = detectJsonStyle(text);
        const file = JSON.parse(text) as Record<string, unknown>;
        job.tally(applyEntries(job.collect(file), job.keyField, job.entries, job.unmatched));
        if (!dryRun) {
            await writeAtomic(job.target, renderJson(file, style));
        }
    }
    return out;
}

/** 旧验收件挪进归档（`<备份目录>/删除/<书内相对路径>`·原件不销毁·可撑销）。 */
function archiveReviewFile(bookAbs: string, reviewAbs: string, backupAbs: string): string {
    const relInside = path.relative(bookAbs, reviewAbs).split(path.sep).join('/');
    let target = path.join(backupAbs, '删除', relInside);
    if (existsSync(target)) {
        target = `${target}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    }
    mkdirSync(path.dirname(target), { recursive: true });
    renameSync(reviewAbs, target);
    return target;
}

interface BookRow {
    id: string;
    title: string;
    dir: string;
}

/** 登记件里的书目段（登记件住在平台仓根·书按绝对目录登记）。 */
function registryOf(projectRootAbs: string): { books: BookRow[]; backup: string } {
    const registryAbs = path.join(projectRootAbs, '平台登记.json');
    if (!existsSync(registryAbs)) {
        throw new Error(`平台登记件不在位：${registryAbs}（先跑 node scripts/init-project.mts --platform-home）`);
    }
    const raw = JSON.parse(readFileSync(registryAbs, 'utf8')) as {
        books?: BookRow[];
        backup?: string;
    };
    return { books: raw.books ?? [], backup: raw.backup ?? 'tmp/备份' };
}

async function main(): Promise<void> {
    const dryRun = process.argv.includes('--dry-run');
    const rootAbs = path.resolve(flagValue('--project') ?? path.resolve(import.meta.dirname, '..'));
    const onlyBook = flagValue('--book');
    const registry = registryOf(rootAbs);
    const books = registry.books.filter((book) => onlyBook === null || book.dir === onlyBook);
    if (books.length === 0) {
        console.error(onlyBook === null ? '登记里没有书' : `登记里没有这一本：${onlyBook}`);
        process.exitCode = 1;
        return;
    }
    for (const book of books) {
        const bookAbs = path.resolve(book.dir);
        const reviewDir = path.join(bookAbs, '可视化', '数据');
        if (!existsSync(reviewDir)) {
            console.log(`${book.title}：没有 可视化/数据/，无事可做`);
            continue;
        }
        const files = readdirSync(reviewDir).filter((name) => name.endsWith('验收.json'));
        if (files.length === 0) {
            console.log(`${book.title}：没有旧验收件，无事可做`);
            continue;
        }
        for (const name of files) {
            const chapter = chapterOf(name);
            if (chapter === '') {
                console.warn(`${book.title}：认不出章名，跳过：${name}`);
                continue;
            }
            const moved = await moveOneChapter(bookAbs, chapter, dryRun);
            const bits = [`拍 ${moved.beats}`, `段 ${moved.paras}`];
            if (moved.unmatchedBeats.length > 0) {
                bits.push(`对不上的拍：${moved.unmatchedBeats.join('、')}`);
            }
            if (moved.unmatchedParas.length > 0) {
                bits.push(`对不上的段：${moved.unmatchedParas.join('、')}`);
            }
            if (moved.missingFiles.length > 0) {
                bits.push(`缺实体件：${moved.missingFiles.join('、')}`);
            }
            console.log(`${book.title} ${chapter}：搬 ${bits.join(' · ')}${dryRun ? '（dry-run·不落盘）' : ''}`);
            if (dryRun) {
                continue;
            }
            const archived = archiveReviewFile(
                bookAbs,
                path.join(reviewDir, name),
                path.resolve(rootAbs, registry.backup)
            );
            console.log(`${book.title} ${chapter}：旧验收件已归档 ${archived}`);
        }
    }
}

void main().catch((error: unknown) => {
    console.error(`搬运失败：${String(error)}`);
    process.exitCode = 1;
});

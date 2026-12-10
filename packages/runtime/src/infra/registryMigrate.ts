/** 平台登记件（`平台登记.json`）的启动迁移（从 `projectHandle.ts` 拆出来：那一件已过 400 行软上限·迁移这一段自成一件事）。
 *  使用时机：`openProject()` 读登记件之前调一次，真动了就返回几行日志（启动壳往 stdout 报）。
 *  限制：只动登记件自己（旧书目件是挪进备份区归档·不销毁）；两空格＋LF（登记件是平台生成的件·不是创作件）。 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { booksFileSchema } from '@contracts';

/** 登记件的迁移（负责人 2026-11-28 定：`书目.json` 与登记件功能定义重合·并入）：
 *  1) 书目段并入——旧件里 `books` 还是字符串（指 `可视化/数据/书目.json`）＝读那一份把 `cur`/`books` 并进登记件，
 *     旧件挪进 `<backup>/删除/` 归档（不销毁·可撑销）；
 *  2) 管理行退役——`dataFiles` 里 `kind:'books'`（已并入本体）与 `kind:'prefs'`（偏好档归书侧·平台不持有·负责人 2026-11-28 定）两行删掉；
 *     `kind:'review'` 也删（负责人 2026-11-29 定：验收判定不住单独一张件，内联进剧情件与正文件的实体上·旧件由 `scripts/migrate-review-inline.mts` 搬完归档）。
 *  真出了事才重写（两空格＋LF：登记件是平台生成的件·不是创作件）·日志走 stdout（启动壳本来就往那儿报）。 */
export function migrateRegistryFile(projectFileAbs: string, rootAbs: string): string[] {
    const raw = JSON.parse(readFileSync(projectFileAbs, 'utf8')) as Record<string, unknown>;
    const notes: string[] = [];
    if (Array.isArray(raw.dataFiles)) {
        const rows = raw.dataFiles as { kind?: string }[];
        const kept = rows.filter(
            (entry) => entry.kind !== 'books' && entry.kind !== 'prefs' && entry.kind !== 'review'
        );
        if (kept.length !== rows.length) {
            raw.dataFiles = kept;
            notes.push('登记里 `books`/`prefs`/`review` 三行已退役');
        }
    }
    if (Array.isArray(raw.books)) {
        // 创作模式改写中文（负责人 2026-11-28 定：`original`/`derivative` → `原创`/`二创`）。
        let legacyMode = 0;
        for (const book of raw.books as Record<string, unknown>[]) {
            if (book.creationMode === 'original' || book.creationMode === 'derivative') {
                book.creationMode = book.creationMode === 'original' ? '原创' : '二创';
                legacyMode += 1;
            }
        }
        if (legacyMode > 0) {
            notes.push(`书目段的 ${legacyMode} 行创作模式改写成中文字符串`);
        }
    }
    if (typeof raw.books === 'string') {
        const pointerRel = raw.books;
        const pointerAbs = path.join(rootAbs, pointerRel);
        if (existsSync(pointerAbs)) {
            try {
                const bf = booksFileSchema.parse(JSON.parse(readFileSync(pointerAbs, 'utf8')));
                raw.cur = bf.cur;
                raw.books = bf.books;
            } catch {
                raw.cur = '';
                raw.books = [];
            }
            const backupRel = typeof raw.backup === 'string' && raw.backup !== '' ? raw.backup : 'tmp/备份';
            let archiveAbs = path.join(rootAbs, backupRel, '删除', pointerRel);
            if (existsSync(archiveAbs)) {
                archiveAbs = `${archiveAbs}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
            }
            try {
                mkdirSync(path.dirname(archiveAbs), { recursive: true });
                renameSync(pointerAbs, archiveAbs);
            } catch {
                // 旧件搬不动（正被看锁）：留在盘上也不拦·登记件已不再指它。
            }
            notes.push(`书目已并入登记件（旧件归档 ${path.posix.join(backupRel, '删除', pointerRel)}）`);
        } else {
            raw.cur = '';
            raw.books = [];
            notes.push('书目指针的件不在盘上·书目段从空开始');
        }
    }
    if (notes.length === 0) {
        return [];
    }
    writeFileSync(projectFileAbs, `${JSON.stringify(raw, null, 2)}\n`, 'utf8');
    return notes;
}

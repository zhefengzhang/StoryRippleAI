/** 切类型的用例＝改种类并把档换到对应库（`POST /api/assetretype`·与按条改同一个功能域）。
 *  口径（负责人 2026-11-27 定）：**所有资产卡都能切类型·含 `已入文` 区**；旧位置整份归档进备份目录下的 `删除/`
 *        （与条目删除同一口径·不销毁·可撤销）；按新类补缺的节（已有的节不动·旧类的节不删，卡上归入「其余条目」）。
 *  限制：只开给 `资产库/` 下的 v2 事实档（`docType: 'fact'`）；目标种类必须是五库能对上的那五类（`factTypeLib` 推落处）；
 *        区跟着原路径走（切类型不改区）；锁与其余写回口同一把尺（判 2：`rev` ＝ 那份全文指纹·不符且无 `force` ＝ 409）。 */
import { existsSync, mkdirSync, readFileSync, renameSync, statSync } from 'node:fs';
import path from 'node:path';
import type { AssetRetypeRequest, AssetRetypeResult, FactType } from '@contracts';
import { factDocSchema, factTypeLib, factTypes, sectionsFor } from '@contracts';
import { absOfGraphDocPath, atomicWriteLf, digest } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';
import { guardRev } from '@server/http/revGuard';

/** 路径里 `资产库/<库>/<区>/<档>.json` 的区那一段（切类型不换区）。认不出＝按 `候选` 落（不给脏路径找落处）。 */
function areaOfRel(rel: string): string {
    const parts = rel.split('/');
    const at = parts.indexOf('资产库');
    const hit = at >= 0 ? parts[at + 2] : undefined;
    return hit === undefined ? '候选' : hit;
}

/** 不属于这一类的节：出现在任一类的词条表里、但不在目标这一类的表里（五库共用的那几节不在里面）。
 *  切走时删掉（负责人 2026-11-27 定：数据必须唯一·不在一张卡里同时存好几种类型的字段）；
 *  写手自己加的、不在任何表里的节不动（那不是某一类的词条）。旧内容不丢：切之前的整份在归档里。 */
function foreignSectionKeys(type: FactType): Set<string> {
    const mine = new Set(sectionsFor(type).sections.map((spec) => spec.key));
    const others = new Set<string>();
    for (const other of factTypes) {
        if (other === type) {
            continue;
        }
        for (const spec of sectionsFor(other).sections) {
            if (!mine.has(spec.key)) {
                others.add(spec.key);
            }
        }
    }
    return others;
}

/** 一条事实的节名（认不出＝空串）。 */
function keyOfRow(row: unknown): string {
    return typeof row === 'object' && row !== null && typeof (row as { key?: unknown }).key === 'string'
        ? String((row as { key: string }).key)
        : '';
}

/** 按新类补缺的节：缺哪几节就补哪几节（`value` 空着·可见档标 `undecided`＝还没定），已有的节一个字不动。 */
function withMissingSections(next: Record<string, unknown>, type: AssetRetypeRequest['type']): string[] {
    const rows = Array.isArray(next['facts']) ? [...(next['facts'] as unknown[])] : [];
    const keys = new Set(
        rows
            .filter((one) => typeof one === 'object' && one !== null)
            .map((one) => (one as { key?: unknown }).key)
            .filter((key): key is string => typeof key === 'string')
    );
    const added: string[] = [];
    for (const spec of sectionsFor(type).sections) {
        if (keys.has(spec.key)) {
            continue;
        }
        rows.push({ key: spec.key, value: '', visibility: 'undecided', cites: [], note: '' });
        added.push(spec.key);
    }
    next['facts'] = rows;
    return added;
}

/** 切一次类型：读那份档→改种类与库→补缺的节→写新位置→旧位置归档。返回新路径与补了哪几节。 */
export async function retypeAssetDoc(ctx: ServerContext, request: AssetRetypeRequest): Promise<AssetRetypeResult> {
    const rel = request.path
        .split('\\')
        .join('/')
        .replace(/^[./]+/, '');
    if (!rel.startsWith('资产库/') || !rel.endsWith('.json')) {
        throw new ClientRequestError(403, `只有 资产库 里的档能切类型：${request.path}`);
    }
    const lib = factTypeLib[request.type];
    if (lib === '') {
        throw new ClientRequestError(
            400,
            '这一类不在五库三区里·换不到对应的库（要切的是 角色／种族／组织／场景／道具 之一）'
        );
    }
    let abs: string;
    try {
        abs = absOfGraphDocPath(ctx.handle, rel);
    } catch {
        throw new ClientRequestError(403, `这一份不在当前书目录里（资产库按当前书解析）：${request.path}`);
    }
    if (!existsSync(abs) || !statSync(abs).isFile()) {
        throw new ClientRequestError(404, `文件不存在：${rel}`);
    }
    const text = readFileSync(abs, 'utf8');
    let raw: unknown;
    try {
        raw = JSON.parse(text);
    } catch {
        throw new ClientRequestError(400, `这一份不是合法 JSON，切不了类型：${rel}`);
    }
    if (typeof raw !== 'object' || raw === null || (raw as { docType?: unknown }).docType !== 'fact') {
        throw new ClientRequestError(400, `这一份不是能切类型的资产档：${rel}`);
    }
    const nowHash = digest(text);
    const forced = guardRev(`这张卡（${rel}）`, request.rev, nowHash, request.force);
    if (request.rev !== '' && request.rev !== nowHash && !forced) {
        throw new ClientRequestError(409, `${rel} 在载入后又被别处改过——先重取再切，不盖别人的改动`, { now: nowHash });
    }
    const file = rel.slice(rel.lastIndexOf('/') + 1);
    const nextRel = `资产库/${lib}/${areaOfRel(rel)}/${file}`;
    const next: Record<string, unknown> = { ...(raw as Record<string, unknown>), type: request.type, lib };
    /* 先删不属于这一类的节，再按新类补缺的节（切之前的整份在归档里·旧内容拿得回）。 */
    const foreign = foreignSectionKeys(request.type);
    const before = Array.isArray(next['facts']) ? (next['facts'] as unknown[]) : [];
    const removed = before.map(keyOfRow).filter((key) => key !== '' && foreign.has(key));
    next['facts'] = before.filter((row) => !foreign.has(keyOfRow(row)));
    const added = withMissingSections(next, request.type);
    const checked = factDocSchema.safeParse(next);
    if (!checked.success) {
        throw new ClientRequestError(
            400,
            `切完不合契约：${checked.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    const nextText = `${JSON.stringify(next, null, 2)}\n`;
    const nextAbs = absOfGraphDocPath(ctx.handle, nextRel);
    mkdirSync(path.dirname(nextAbs), { recursive: true });
    await atomicWriteLf(nextAbs, nextText, {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: nextRel,
    });
    let archive = '';
    if (nextRel !== rel) {
        let archiveAbs = ctx.handle.absOf(`${ctx.handle.file.backup}/删除/${rel}`);
        if (existsSync(archiveAbs)) {
            const stamp = new Date().toISOString().replace(/[:.]/g, '-');
            archiveAbs = `${archiveAbs.slice(0, -'.json'.length)}-${stamp}.json`;
        }
        mkdirSync(path.dirname(archiveAbs), { recursive: true });
        renameSync(abs, archiveAbs);
        archive = ctx.handle.relOf(archiveAbs);
    }
    ctx.logger.info('资产卡切了类型（档已挪到对应库）', {
        from: rel,
        to: nextRel,
        type: request.type,
        added: added.length,
        removed: removed.length,
        archive,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/assetretype',
        ok: true,
        status: 200,
        relPath: nextRel,
        inputs: {
            from: rel,
            type: request.type,
            addedSections: added.length,
            removedSections: removed.length,
            archive,
            attempts: 1,
            ...(forced ? { force: 'rev-mismatch' } : {}),
        },
    });
    return {
        ok: true,
        path: nextRel,
        archive,
        addedSections: added,
        removedSections: removed,
        rev: digest(nextText),
        forced,
    };
}

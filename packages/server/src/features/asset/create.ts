/** 新建一张资产卡（`POST /api/assetnew` 的用例）：按库推种类，按真源表预置该类的节，落进当前书的资产库。
 *  口径（负责人 2026-11-27 定）：平台要能在资产屏上直接建卡；`id`＝档名＝实体本名（一个实体一份档·图按 id 认节点）。
 *  限制：没有当前书就不落（§8 第 53 条：句柄没书时指在项目根·直建类端点必须验有当前书）；
 *        名字里不许路径分隔符与控制字符；同名已在盘上＝409（不覆盖别人写过的东西）；
 *        写完按 `asset` 那条发事件（清单要刷·§8 第 5 条）。 */
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import type { AssetCreateRequest, AssetCreateResult, FactType } from '@contracts';
import { factDocSchema, factTypeLib, sectionsFor, slicesOfDataFile } from '@contracts';
import { atomicWriteLf, digest } from '@runtime';
import type { ServerContext } from '@server/context';
import { ClientRequestError } from '@server/http/errors';

/** 库 → 种类（真源表 `factTypeLib` 的反向·认不出＝脏库名·不给建）。 */
function typeOfLib(lib: AssetCreateRequest['lib']): FactType {
    for (const [type, mapped] of Object.entries(factTypeLib)) {
        if (mapped === lib) {
            return type as FactType;
        }
    }
    throw new ClientRequestError(400, `这一库对不上任何一种资产：${lib}`);
}

/** 档名校验：不许路径分隔符、控制字符、点开头（盘上落不下来，或落下来会变成隐藏件）。 */
function checkName(raw: string): string {
    const name = raw.trim();
    if (name.length < 2) {
        throw new ClientRequestError(400, '这张卡的名字至少 2 个字（它就是这张卡的标识·图按它认实体）');
    }
    if (/[\\/:*?"<>|]/.test(name) || name.startsWith('.')) {
        throw new ClientRequestError(400, `名字「${name}」里有不能用的字符（别写路径·也别拿别名当档名）`);
    }
    for (const char of name) {
        if ((char.codePointAt(0) ?? 0) < 32) {
            throw new ClientRequestError(400, `名字「${name}」里带了不能显示的控制字符`);
        }
    }
    return name;
}

/** 件开头的 `_guide` 键名（键名不是标识符·走计算键·命名闸门只管标识符·与 `planBookCreate` 同一写法）。 */
const guideKey = '_guide';

/** 排一份新档：三轴（种类／库／区）由选择推出，节按真源表预置（值是空的·可见档标「还没定」）。 */
function presetDoc(request: AssetCreateRequest, name: string): Record<string, unknown> {
    const type = typeOfLib(request.lib);
    const plan = sectionsFor(type);
    return {
        [guideKey]: `这张卡是${plan.lib ?? ''}里的一个实体：一格一条事实·节名已按这一类预置好（空着的就等填）。关系写的对方要在本书资产库里已有档。`,
        schemaVersion: 1,
        docType: 'fact',
        id: name,
        type,
        name,
        lib: request.lib,
        area: request.area,
        category: '',
        tags: [],
        aliases: [],
        firstChapter: '',
        visibility: 'written',
        appears: [],
        acts: [],
        cites: [],
        facts: plan.sections.map((spec) => ({
            key: spec.key,
            value: '',
            visibility: 'undecided',
            cites: [],
            note: spec.hint,
        })),
        relations: [],
        ledger: [],
        paths: [],
        openQuestions: [],
        voice: '',
        limits: '',
        knowledge: '',
        sourcePath: '',
        sectionsCovered: [],
        note: '',
    };
}

/** 建一张卡：落盘在当前书目录下的 `资产库/<库>/<区>/<名>.json`。 */
export async function createAssetCard(ctx: ServerContext, request: AssetCreateRequest): Promise<AssetCreateResult> {
    const name = checkName(request.name);
    const cur = ctx.handle.bookDir();
    if (cur === '' || cur === '.') {
        const registered = ctx.handle.file.books;
        const known = registered !== '' && existsSync(ctx.handle.absOf(registered));
        if (!known) {
            throw new ClientRequestError(400, '先建一本书——资产卡要知道它是哪本书的');
        }
    }
    const rel = `资产库/${request.lib}/${request.area}/${name}.json`;
    const abs = ctx.handle.bookFileOf(rel);
    if (existsSync(abs)) {
        throw new ClientRequestError(409, `这本书里已经有这张卡了（${rel}）——要改就点开它，别新建同名卡`);
    }
    const doc = presetDoc(request, name);
    const checked = factDocSchema.safeParse(doc);
    if (!checked.success) {
        throw new ClientRequestError(
            400,
            `这张卡排不出来（形状不合契约）：${checked.error.issues.map((issue) => issue.path.join('.') + '：' + issue.message).join('；')}`
        );
    }
    const text = `${JSON.stringify(doc, null, 2)}\n`;
    mkdirSync(path.dirname(abs), { recursive: true });
    const written = await atomicWriteLf(abs, text, {
        backupDirAbs: ctx.handle.absOf(ctx.handle.file.backup),
        relForBackup: rel,
    });
    ctx.logger.info('建了一张资产卡（按类预置好节）', {
        path: rel,
        sections: sectionsFor(typeOfLib(request.lib)).sections.length,
    });
    void ctx.journal.append({
        at: new Date().toISOString(),
        route: 'POST /api/assetnew',
        ok: true,
        status: 200,
        relPath: rel,
        inputs: {
            lib: request.lib,
            area: request.area,
            name,
            attempts: written.attempts,
            force: request.force,
        },
    });
    for (const slice of slicesOfDataFile('asset')) {
        ctx.ring.publish({ slice, ids: [rel], kind: 'asset', origin: 'self', at: Date.now() });
    }
    return {
        ok: true,
        path: rel,
        title: name,
        sections: sectionsFor(typeOfLib(request.lib)).sections.map((spec) => spec.key),
        rev: digest(text),
        forced: false,
    };
}

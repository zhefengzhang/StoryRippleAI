/** 契约装载器＝把 `contracts` 连 zod 打成临时单件再 import（脚本侧共用·§三 3）。
 *  使用时机：`ci-schemas`（生成与对平 `schemas/`）与 `audit-data-contract`（契约对平盘上数据件）都用它。
 *  限制：工作区别名（`@contracts`）Node 运行期不解析，所以必须先出码；zod 只此一份，别在脚本里再 import。 */
import { build } from 'esbuild';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/** `schemaCatalog` 的一行（对照用·不引 contracts 的类型）。 */
export interface SchemaCatalogRowLike {
    group: string;
    name: string;
    schema: unknown;
}

/** 端点契约行（对照用）。 */
export interface ApiRowLike {
    key: string;
    route: string;
    method: string;
    guard: string;
    writes: readonly string[];
    slices: readonly string[];
    req: unknown;
    res: unknown;
}

/** 一条 zod 校验结果（脚本侧只用到这几样·不引 contracts 的类型）。 */
export interface ParseResultLike {
    success: boolean;
    error?: { issues: { path: (string | number)[]; message: string }[] };
}

/** 装载出来的 contracts 命名空间（只声明脚本要用的那几样）。 */
export interface ContractsModule {
    schemaCatalog: readonly SchemaCatalogRowLike[];
    apiRowsByRoute: readonly ApiRowLike[];
    dataFileSchemas: Record<string, { safeParse(value: unknown): ParseResultLike }>;
    schemaToJsonSchema(schema: unknown): unknown;
    /** 资产库那份通用模板件（内容从契约那张「类型→词条」真源表生成·脚本侧不拄第二份）。 */
    factTemplateDoc(): Record<string, unknown>;
}

/** 出码并 import 契约层（临时目录·进程退出即弃）。 */
export async function loadContracts(root: string): Promise<ContractsModule> {
    const dir = await mkdtemp(path.join(tmpdir(), 'novel-contracts-'));
    const bundle = path.join(dir, 'contracts.mjs');
    await build({
        absWorkingDir: root,
        entryPoints: ['packages/contracts/src/contracts.ts'],
        outfile: bundle,
        bundle: true,
        format: 'esm',
        platform: 'node',
        logLevel: 'warning',
    });
    return (await import(pathToFileURL(bundle).href)) as ContractsModule;
}

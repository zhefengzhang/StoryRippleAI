/** 生成小说项目根的 `项目.json`（§8.5）＝平台对该项目的唯一登记。
 *  使用时机：`node scripts/init-project.mts --project <小说项目根> [--force]`；缺登记件时服务端报错也指向这一条命令。
 *  限制：登记行照旧仓真源落（`tools/platform_data.py` 的 REGISTRY 与 `可视化/数据登记.md`）——种类名走本仓 camelCase，
 *        旧 kebab 名由 `packages/contracts/src/slices.ts` 的 `legacyKindRows` 桥接；已存在＝不动（除非 `--force`）；
 *        脚本直跑时解析不了工作区别名，因此这里不借 runtime 的写盘管道，只写一个新建件（两空格缩进＋LF）。 */
import { existsSync } from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

interface DataFileRow {
    kind: string;
    dir: string;
    file: string;
    /** `file`＝只认目录的直接子文件（默认）；`tree`＝这一棵子树内同载体的档都算这一类（watcher 才递归监听）。 */
    scope?: 'file' | 'tree';
    carrier: 'json' | 'md';
    role: '真源' | '派生';
    owner: string;
    writeApi?: string;
    note?: string;
}

/** 登记行＝旧 REGISTRY 的十一条＋本期要读的库件（md 载体＝只读文本·不校形状）。
 *  路径写法照旧仓真源（`ch_rel()`）：章件是 `章节创作/第18章正文.json` 这样的平铺文件，`{chapter}` 占位＝章名（`第18章`／`序章`）。 */
const dataFileRows: readonly DataFileRow[] = [
    {
        kind: 'skeleton',
        dir: '章节创作',
        file: '{chapter}骨架.json',
        carrier: 'json',
        role: '真源',
        owner: '剧情总监（候选）与负责人（选型）',
        writeApi: 'POST /api/skeleton',
        note: '选型与撤回只页面同源；候选落件（旧基线 op=options 的兵底通道）未迁',
    },
    {
        kind: 'design',
        dir: '章节创作',
        file: '{chapter}剧情.json',
        carrier: 'json',
        role: '真源',
        owner: '剧情总监',
        writeApi: 'POST /api/design/beat',
        // 页面只改字面字段（标题／梗概／张力／在场）与台词原句（另一条＝POST /api/design/dialogue）；加拍／删拍／删句归剧情总监
        note: '负责人在剧情面详情抽屉里改字面与台词（只页面同源·锁＝整拍指纹 409）；结构改动（加拍／删拍／删台词句）不在页面上做',
    },
    {
        kind: 'body',
        dir: '章节创作',
        file: '{chapter}正文.json',
        carrier: 'json',
        role: '真源',
        owner: '作家会话与负责人（页面就地改）',
        writeApi: 'POST /api/para',
        note: '页面就地改一段或删一段（只页面同源·带段内容指纹做 409·改后重算段指纹与章级统计·并自动撤销该段的验收判定）',
    },
    {
        kind: 'flow',
        dir: '章节创作',
        file: '{chapter}流程.json',
        carrier: 'json',
        role: '真源',
        owner: '负责人（页面九步）',
        writeApi: 'POST /api/flowstep',
    },
    {
        kind: 'state',
        dir: '章节创作',
        file: '{chapter}状态.json',
        carrier: 'json',
        role: '真源',
        owner: '剧情总监（落档）与平台（alerts）',
    },
    {
        kind: 'note',
        dir: '章节创作',
        file: '{chapter}批注.json',
        carrier: 'json',
        role: '真源',
        owner: '负责人（页面）与插件划选',
        writeApi: 'POST /api/note/status',
        // 五条写回口都在新平台上（翻状态／改正文／新建／删除／改绑）·会话上报那条仍在旧基线。
        note: '翻状态＝POST /api/note/status·改正文＝POST /api/note/edit·新建＝POST /api/note·删除＝POST /api/note/delete·改绑＝POST /api/note/bind·回复＝POST /api/note/reply',
    },
    {
        kind: 'review',
        dir: '可视化/数据',
        file: '{chapter}验收.json',
        carrier: 'json',
        role: '真源',
        owner: '负责人（页面 ✓／Space 翻）',
        writeApi: 'POST /api/review',
    },
    {
        kind: 'sessreq',
        dir: '可视化/数据',
        file: '会话请求.json',
        carrier: 'json',
        role: '真源',
        owner: '平台',
        writeApi: 'POST /api/sessreq',
    },
    {
        kind: 'noteSession',
        dir: '可视化/数据',
        file: '会话分区.json',
        carrier: 'json',
        role: '真源',
        owner: '插件上报＋页面写分工标签',
        writeApi: 'POST /api/sessions/bind',
        // 插件上报口（旧 `POST /api/sessions` 全量替清单）要到 P5 插件 TS 化时迁；页面这一侧只写绑定与批注改绑。
        note: '旧 REGISTRY 名＝note-session；页面写绑定＝POST /api/sessions/bind·批注改绑＝POST /api/note/bind（在批注件里）',
    },
    {
        kind: 'books',
        dir: '可视化/数据',
        file: '书目.json',
        carrier: 'json',
        role: '真源',
        owner: '负责人（页面选书）',
        writeApi: 'POST /api/book',
        note: '页面建书（只页面同源·AI 会话不得代建）：落 `books/<目录>/章节创作/第1章×.json` 四件并把 `cur` 指过去·切书这一版未开放（旧基线同口径）',
    },
    {
        kind: 'prefs',
        dir: '.',
        file: '章节创作偏好.json',
        carrier: 'json',
        role: '真源',
        owner: '负责人（会话沉淀·页面上改）',
        note: '新平台本期只读（`GET /api/prefs` 投影）·旧平台写回口＝`POST /api/prefs`（整文件重写·无实体指纹守卫）未迁——要先定「按块写＋条目指纹」的形状',
    },
    {
        kind: 'foreshadow',
        dir: '章节创作',
        file: '{chapter}伏笔.json',
        carrier: 'json',
        role: '真源',
        owner: '剧情总监（落条目）与负责人（页面翻状态）',
        writeApi: 'POST /api/foreshadow',
        note: '一章一份（§5 第 12 条·不再用跳章 md 表）：翻状态／改条目文本／删一行只页面同源·带那一行的指纹做 409·只改那一条其余原样',
    },
    {
        kind: 'asset',
        dir: '资产库',
        file: '一X一档.md',
        // 五库的真源在子树里（`资产库/<库>/<区>/<档>.md`·实测 1636 份），登记只写得到一个占位名：
        // 不标 `tree` 就会被当成「目录的直接子文件」，那一类下每一次外部改动都被判成登记外（B-03）。
        scope: 'tree',
        carrier: 'md',
        role: '真源',
        owner: '各库归属会话',
        note: '五库同构：库/区/一X一档；新平台本期只读（`GET /api/assets` 清单＋`GET /api/asset` 全文）·写回与整文件删除归档未迁',
    },
    {
        kind: 'worldview',
        dir: '世界观设定',
        file: '仙管所小说世界观设定.md',
        carrier: 'md',
        role: '真源',
        owner: '负责人',
    },
    {
        kind: 'worldview',
        dir: '世界观设定',
        file: '一条目一份.md',
        scope: 'tree',
        carrier: 'md',
        role: '真源',
        owner: '负责人',
        note: '设定按档分文件时由这一行扫全目录（文库屏与 watcher 都跟这一行）',
    },
    { kind: 'rules', dir: '.', file: '仙管所写作陷阱库.md', carrier: 'md', role: '真源', owner: '负责人' },
    { kind: 'rules', dir: '.', file: '仙管所写作参考经验.md', carrier: 'md', role: '真源', owner: '负责人' },
    { kind: 'rules', dir: '.', file: '仙管所写作风格指南.md', carrier: 'md', role: '真源', owner: '负责人' },
    { kind: 'rules', dir: '.', file: '仙管所写作语义库.md', carrier: 'md', role: '真源', owner: '负责人' },
    { kind: 'ruleIndex', dir: '.', file: '规则索引速查表.md', carrier: 'md', role: '真源', owner: '负责人' },
    {
        kind: 'standard',
        dir: '写作标准库',
        file: '内容类型标签表.md',
        carrier: 'md',
        role: '真源',
        owner: '负责人',
        note: '导航件（类型索引）·条目件由下一行按目录扫',
    },
    {
        kind: 'standard',
        dir: '写作标准库',
        file: '一标签一份.md',
        scope: 'tree',
        carrier: 'md',
        role: '真源',
        owner: '负责人',
        note: '类型标准条目（含外部书库检索记录）·文库屏按这一行扫全目录',
    },
];

function flagValue(name: string): string | null {
    const argv = process.argv.slice(2);
    const index = argv.indexOf(name);
    if (index >= 0) {
        return argv[index + 1] ?? null;
    }
    const inline = argv.find((item) => item.startsWith(`${name}=`));
    return inline === undefined ? null : inline.slice(name.length + 1);
}

function renderProjectFile(rootAbs: string): string {
    const name = path.basename(rootAbs);
    const body = {
        schemaVersion: 1,
        id: name,
        name,
        dataFiles: dataFileRows.map((row) => {
            const entry: Record<string, string> = {
                kind: row.kind,
                dir: row.dir,
                file: row.file,
                carrier: row.carrier,
                role: row.role,
                owner: row.owner,
            };
            if (row.scope !== undefined) {
                entry.scope = row.scope;
            }
            if (row.writeApi !== undefined) {
                entry.writeApi = row.writeApi;
            }
            if (row.note !== undefined) {
                entry.note = row.note;
            }
            return entry;
        }),
        books: '可视化/数据/书目.json',
        events: '可视化/事件',
        // 建书／新章的九步与落档八件事模板：当前书没有流程件时退到这一份（件不在盘上＝只摆九步）。
        flowTemplate: '可视化/流程模板.json',
        // 备份与旧基线同一处（`viz_server.BACKUP_DIR`＝`tmp/备份`）：`可视化/` 进版本库，备份进去就成了脏文件。
        backup: 'tmp/备份',
    };
    return `${JSON.stringify(body, null, 2)}\n`;
}

function main(): void {
    const projectArg = flagValue('--project');
    if (projectArg === null || projectArg.length === 0) {
        console.error('用法：node scripts/init-project.mts --project <小说项目根> [--force]');
        process.exitCode = 2;
        return;
    }
    const rootAbs = path.resolve(projectArg);
    if (!existsSync(rootAbs)) {
        console.error(`项目根不存在：${rootAbs}`);
        process.exitCode = 1;
        return;
    }
    const target = path.join(rootAbs, '项目.json');
    const force = process.argv.includes('--force');
    if (existsSync(target) && !force) {
        console.log(`已存在，不动：${target}（要重写请加 --force）`);
        return;
    }
    const text = renderProjectFile(rootAbs);
    // 写登记件也要原子（D-31）：半截的 `项目.json` 会让下一次启动读不动登记（写坏的只能手删）。
    // 这里不拉 `runtime` 的 `atomicWriteLf`：脚本跑在仓外，解析不了 `@runtime`／`@contracts` 工作区别名，
    // 所以同一口径在脚本里写一份最小版（同名临时件＋rename）。
    const temp = `${target}.tmp`;
    void writeFile(temp, text, 'utf8')
        .then(() => rename(temp, target))
        .then(() => {
            console.log(`已生成：${target}`);
            console.log(
                `登记 ${dataFileRows.length} 行数据件（json ${dataFileRows.filter((row) => row.carrier === 'json').length} 行·md ${dataFileRows.filter((row) => row.carrier === 'md').length} 行）`
            );
        })
        .catch((error: unknown) => {
            console.error(`生成失败：${String(error)}`);
            process.exitCode = 1;
        });
}

main();

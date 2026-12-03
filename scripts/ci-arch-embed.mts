/** 嵌入协议的**跨仓对账**（`ci:arch` 的一节）：页面侧与插件侧认得的 `flow:*` 消息名必须一一对上。
 *
 *  ## 为什么要有这一道
 *  插件（`apps/plugin/`）要能独立装进 DSH，所以不能 import 平台的任何包——两侧的协议因此是**两份镜像**：
 *  页面一份在 `packages/ui/src/shell/embed/protocol.ts`，插件一份在 `apps/plugin/src/protocol.ts`。
 *  两份不同步的后果是**静默的**：改动一侧之后，另一侧会把它不认识的消息直接丢掉（`parseFlowMessage` 返回
 *  `null`、`parseFromPlugin` 返回 `null`），不报错、不提示，只有真机嵌进去点一下才发现「怎么没反应」。
 *
 *  ## 判什么
 *  从两份源码里各抠出 `flow:*` 字面量集合，做双向差集：
 *  - 页面认得、插件不认：页面发出的消息会被插件丢掉。
 *  - 插件认得、页面不认：插件发出的消息会被页面丢掉。
 *  两个方向都报 **error**（这不是风格问题，是坏链）。
 *
 *  ## 限制
 *  只对名字，不对字段。字段级对账要 AST 与两套类型，代价远大于收益（字段名改了但没有加新消息，
 *  属于两端同时改的那种，靠真机验收兜）。
 *  抠字面量用正则、跳过注释行——与本闸门其余各节同一口径（零依赖·不做 AST）。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');

/** 页面侧的协议文件（唯一事实源）。 */
const pageProtocol = 'packages/ui/src/shell/embed/protocol.ts';

/** 插件侧认消息的那几份（消息名可能散在分派、构造与扫描三处，都扫）。
 *  `sessions.ts` 不能漏：`flow:sessions`／`flow:sessions:done` 这两条是它构造的（扫描器第一次就踩到了）。 */
const pluginFiles: readonly string[] = [
    'apps/plugin/src/protocol.ts',
    'apps/plugin/src/flowView.ts',
    'apps/plugin/src/bridge.ts',
    'apps/plugin/src/delivery.ts',
    'apps/plugin/src/sessions.ts',
];

/** 与本闸门其余各节结构兼容（`ci-arch.mts` 的 `Finding`）。 */
export interface EmbedFinding {
    file: string;
    line: number;
    level: 'error' | 'warn';
    message: string;
}

/** 抠一份源码里的 `'flow:xxx'` 字面量（跳过注释行）。 */
function flowKindsIn(rel: string): Set<string> {
    const abs = path.join(repoRoot, rel);
    let text: string;
    try {
        text = readFileSync(abs, 'utf8');
    } catch {
        return new Set();
    }
    const out = new Set<string>();
    for (const line of text.split('\n')) {
        const trimmed = line.trim();
        // 注释行整行跳过（`*` 开头是块注释、`//` 是行注释）——正文里出现 `'flow:x'` 才算。
        if (trimmed.startsWith('*') || trimmed.startsWith('//') || trimmed.startsWith('/*')) {
            continue;
        }
        for (const match of line.matchAll(/'flow:([a-z:]+)'/g)) {
            const kind = match[1] ?? '';
            if (kind !== '') {
                out.add(`flow:${kind}`);
            }
        }
    }
    return out;
}

/** 插件侧认得的名字（几份文件取并集）。 */
function pluginKinds(): Set<string> {
    const out = new Set<string>();
    for (const rel of pluginFiles) {
        for (const kind of flowKindsIn(rel)) {
            out.add(kind);
        }
    }
    return out;
}

/** 双向对账。 */
export function checkEmbedProtocol(findings: EmbedFinding[]): void {
    const page = flowKindsIn(pageProtocol);
    const plugin = pluginKinds();
    if (page.size === 0) {
        findings.push({
            file: path.join(repoRoot, pageProtocol),
            line: 1,
            level: 'error',
            message:
                '页面侧协议里一个 flow:* 都没抠到——名单被改名或搬走了，这条闸门已经失去意义（回来修 ci-arch-embed.mts）',
        });
        return;
    }
    if (plugin.size === 0) {
        findings.push({
            file: path.join(repoRoot, pluginFiles[0] ?? 'apps/plugin/src/protocol.ts'),
            line: 1,
            level: 'error',
            message: '插件侧一个 `flow:*` 都没抠到——协议分派被改名或搬走了（回来修 `ci-arch-embed.mts` 的文件清单）',
        });
        return;
    }
    const onlyPage = [...page].filter((kind) => !plugin.has(kind)).sort();
    const onlyPlugin = [...plugin].filter((kind) => !page.has(kind)).sort();
    if (onlyPage.length > 0) {
        findings.push({
            file: path.join(repoRoot, pageProtocol),
            line: 1,
            level: 'error',
            message:
                `页面认得但插件不认：${onlyPage.join('、')}——` +
                '这几条发出去会被插件静默丢掉（改协议要两侧同改，插件那一份在 `apps/plugin/src/protocol.ts`）',
        });
    }
    if (onlyPlugin.length > 0) {
        findings.push({
            file: path.join(repoRoot, pluginFiles[0] ?? 'apps/plugin/src/protocol.ts'),
            line: 1,
            level: 'error',
            message:
                `插件认得但页面不认：${onlyPlugin.join('、')}——` +
                '这几条发进来会被页面静默丢掉（页面那一份在 `packages/ui/src/shell/embed/protocol.ts`）',
        });
    }
}

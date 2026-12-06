/** `index.html` 的生成器（M6-1）：按 `packages/ui/src/shell/scaffold.ts` 那份声明渲染壳页。
 *
 *  ## 为什么要生成
 *  壳的骨架此前手写在一个 TS 之外的文件里，于是「改样式只改 TS」不成立、且这块在护栏之外
 *  （`staticScaffold` 账手工登记、HTML 改了闸门不报警）。这一份把 HTML 变成出码的产物。
 *
 *  ## 判据（这一刀可以做到零风险）
 *  生成结果与原来的手写文件**逐字节一致**（`--check` 模式直接比出来）。做法：按声明拼出结构，
 *  再交给 prettier 的 html parser 走一遍——原文件本就是 prettier 格式化过的，同一个 parser
 *  同一套配置，属性换行与缩进自然对得上。
 *
 *  使用时机：`scripts/build.mts` 出码期调用（写进 `dist/index.html`·带 `?v=<出码戳>`）。
 *  限制：只渲染骨架与页头，不掺任何样式与行为；结构改动一律改声明，不要改产物。 */
import { format } from 'prettier';
import { bodyAttrs, headConfig, scaffoldBody, type ScaffoldNode } from '../packages/ui/src/shell/scaffold.ts';

/** 属性串：值为 `null` 的写成布尔属性（只留名字）；其余按声明顺序输出并转义引号。 */
function attrsOf(attrs: Readonly<Record<string, string | null>> | undefined): string {
    if (attrs === undefined) {
        return '';
    }
    return Object.entries(attrs)
        .map(([k, v]) => (v === null ? ` ${k}` : ` ${k}="${v.replace(/"/g, '&quot;')}"`))
        .join('');
}

function nodeOf(node: ScaffoldNode): string {
    const open = `<${node.tag}${attrsOf(node.attrs)}>`;
    if (node.children !== undefined && node.children.length > 0) {
        // 子节点之间呰行：prettier 会按 printWidth 决定哪些展开、哪些合成一行（手写版本就是它这么排的）。
        const inner = node.children.map((one) => nodeOf(one)).join('\n');
        return `${open}\n${inner}\n</${node.tag}>`;
    }
    if (node.text !== undefined) {
        return `${open}${node.text}</${node.tag}>`;
    }
    return `${open}</${node.tag}>`;
}

/** 拼出未格式化的 HTML（缩进交给 prettier 定）。 */
export function renderShellHtml(): string {
    const meta = headConfig.meta
        .map(
            (m) =>
                `<meta${Object.entries(m)
                    .map(([k, v]) => ` ${k}="${v}"`)
                    .join('')} />`
        )
        .join('');
    const icon = `<!-- ${headConfig.iconNote} --><link rel="icon" href="${headConfig.iconHref}" />`;
    return [
        '<!doctype html>',
        `<html lang="${headConfig.lang}">`,
        `<head>${meta}<title>${headConfig.title}</title>${icon}`,
        `<link rel="stylesheet" href="${headConfig.stylesheet}" />`,
        `<script type="importmap">${JSON.stringify({ imports: { [headConfig.importMapKey]: headConfig.importMapTarget } })}</script>`,
        `<script type="module" src="${headConfig.moduleScript}"></script>`,
        '</head>',
        `<!-- ${headConfig.bodyNote} -->`,
        `<body${Object.entries(bodyAttrs)
            .map(([k, v]) => ` ${k}="${v}"`)
            .join('')}>`,
        scaffoldBody.map(nodeOf).join('\n'),
        '</body>',
        '</html>',
    ].join('\n');
}

/** 生成最终 HTML（prettier 走一遍·与手写版同一格式来源）。
 *  `stamp`＝出码戳：给 `./app/*` 与 `./vendor/*` 的资源引用加 `?v=`（§4 R·与原来同一口径）。 */
export async function buildShellHtml(stamp: string): Promise<string> {
    const raw = renderShellHtml();
    const pretty = await format(raw, { parser: 'html', tabWidth: 4, printWidth: 120 });
    // 资源引用加出码戳：只改内存里的那一份，声明与源码不动。
    return pretty.replace(/("\.\/(?:app|vendor)\/[^"?#]+)/g, `$1?v=${stamp}`);
}

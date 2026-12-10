/** 发布打包（方案＝`docs/release-package-plan.md`）：组装 `release/dsh-novel-creator/` 再 `npm pack` 出 tgz。
 *  使用时机：`npm run release`（先 `npm run build`——脚本只查产物在不在，缺就报错指路，不代跑构建）。
 *  限制：版本单一来源＝`apps/plugin/package.json`（发布 manifest 与 `platform/package.json` 都从它抄）；
 *        发布 manifest 保持 `private: true`（防误发 npm）；`release/` 只放 tgz 入仓；
 *        打包只拷出码物不改字节——`dist/` 里是什么发布包就是什么（出码戳与 `no-store` 那套照旧）。
 *        安装件（双击脚本与安装说明）真源在 `installers/`，这里把它们拷到 `release/` 与 tgz 并排，
 *        上传 Release Assets 时四个文件一起传。 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { walkFiles } from './fsOps.mts';

const root = path.resolve(import.meta.dirname, '..');
const pkgName = 'dsh-novel-creator';
const releaseDir = path.join(root, 'release');
const pkgDir = path.join(releaseDir, pkgName);

/** 安装件（不包在 tgz 里，跟 tgz 并排当 Release Assets）。
 *  源在 `installers/`（仓里用中文名好认），拷到 `release/` 时换成**纯 ASCII 名**：
 *  `gh release upload` 传中文名会被截断成 `-Windows.bat` 那样（实测）。 */
const installerRows: readonly { from: string; to: string }[] = [
    { from: '双击安装插件-Windows.bat', to: 'install-windows.bat' },
    { from: '双击安装插件-macOS.command', to: 'install-macos.command' },
    { from: '插件安装说明.txt', to: 'INSTALL.txt' },
];

/** 发布包的布局（相对仓根 → 相对包根）：出码物进 `platform/`，模板进 `templates/`，插件两份在包根。 */
const copyRows: readonly { from: string; to: string }[] = [
    { from: 'apps/plugin/index.js', to: 'index.js' },
    { from: 'apps/plugin/client.js', to: 'client.js' },
    { from: 'apps/plugin/cordis.patch.yml', to: 'cordis.patch.yml' },
    { from: 'apps/plugin/README.md', to: 'README.md' },
    { from: 'LICENSE', to: 'LICENSE' },
    { from: 'dist/server.mjs', to: 'platform/dist/server.mjs' },
    { from: 'dist/index.html', to: 'platform/dist/index.html' },
    { from: 'dist/app', to: 'platform/dist/app' },
    { from: 'dist/vendor', to: 'platform/dist/vendor' },
    { from: 'dist/tools', to: 'platform/dist/tools' },
    { from: 'dist/init-home.mjs', to: 'platform/init-home.mjs' },
    { from: 'templates', to: 'templates' },
];

/** 打包前必查的出码物（缺哪个报哪个·指回 `npm run build`）。 */
const requiredRows = [
    'apps/plugin/index.js',
    'apps/plugin/client.js',
    'dist/server.mjs',
    'dist/index.html',
    'dist/init-home.mjs',
    'templates/流程模板.json',
    'apps/plugin/README.md',
    'LICENSE',
];

async function readJson(rel: string): Promise<Record<string, unknown>> {
    return JSON.parse(await readFile(path.join(root, rel), 'utf8')) as Record<string, unknown>;
}

/** 发布 manifest：从开发包抄骨架（name/exports/dsh/engines），版本同一份，`files` 换成发布布局。 */
async function writeReleaseManifest(version: string): Promise<void> {
    const dev = await readJson('apps/plugin/package.json');
    const manifest = {
        name: dev['name'],
        version,
        private: true,
        license: dev['license'],
        type: 'module',
        description: dev['description'],
        main: './index.js',
        exports: dev['exports'],
        files: [
            'package.json',
            'cordis.patch.yml',
            'index.js',
            'client.js',
            'README.md',
            'LICENSE',
            'platform',
            'templates',
        ],
        engines: dev['engines'],
        dsh: dev['dsh'],
    };
    await writeFile(path.join(pkgDir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    // `platform/package.json`＝服务端回认的落点：`findPlatformRoot`／`readPlatformVersion` 只认 name 为 `novel-platform` 的那一份。
    const platformManifest = {
        name: 'novel-platform',
        version,
        private: true,
        type: 'module',
        description: '小说创作平台（发布包内的出码物·由 scripts/release-package.mts 生成）',
    };
    await writeFile(
        path.join(pkgDir, 'platform', 'package.json'),
        `${JSON.stringify(platformManifest, null, 2)}\n`,
        'utf8'
    );
}

async function main(): Promise<void> {
    const missing = requiredRows.filter((rel) => !existsSync(path.join(root, rel)));
    if (missing.length > 0) {
        console.error(`缺出码物：${missing.join('、')}——先跑 \`npm run build\`（第七条流水线出 dist/init-home.mjs）`);
        process.exitCode = 1;
        return;
    }
    // 页面产物里带 `sourceMappingURL`＝开发档出码：能打包（alpha 自测够用），但交付前该用 `npm run build:prod` 重出再打（只提醒不拦）。
    // 判的是产物内容不是 dist 里有没有 `.map`——旧 map 不会被 `build:prod` 掏掉（§8 第 32 条欠账），看文件会误报。
    if ((await readFile(path.join(root, 'dist/app/ui.js'), 'utf8')).includes('sourceMappingURL')) {
        console.warn('提醒：现役出码是开发档（页面侧带 sourcemap）——正式交付先 `npm run build:prod` 再跑本脚本');
    }
    const dev = await readJson('apps/plugin/package.json');
    const version = typeof dev['version'] === 'string' ? dev['version'] : '';
    if (version === '') {
        console.error('apps/plugin/package.json 没有 version');
        process.exitCode = 1;
        return;
    }
    await rm(pkgDir, { recursive: true, force: true });
    await mkdir(pkgDir, { recursive: true });
    for (const row of copyRows) {
        const to = path.join(pkgDir, row.to);
        await mkdir(path.dirname(to), { recursive: true });
        // `.map` 不进发布包：`build:prod` 不会掏掉 dist 里的旧 map（§8 第 32 条欠账），打包侧自己挡掉。
        await cp(path.join(root, row.from), to, {
            recursive: true,
            filter: (src) => !src.endsWith('.map'),
        });
    }
    await writeReleaseManifest(version);
    // 自检：发布包里的文件清单打一行（现场对账用·别把空目录当拷到了）。
    const packed = await walkFiles(pkgDir);
    console.log(`组装完成：${pkgName} ${version}（${String(packed.length)} 个文件）`);
    const pack = spawnSync('npm', ['pack', '--pack-destination', releaseDir], {
        cwd: pkgDir,
        encoding: 'utf8',
        shell: true,
    });
    if (pack.status !== 0) {
        console.error(`npm pack 没成：${(pack.stderr ?? pack.error?.message ?? '未知错').trim()}`);
        process.exitCode = 1;
        return;
    }
    const tgz = (pack.stdout ?? '')
        .trim()
        .split(/\r?\n/)
        .filter((line) => line.endsWith('.tgz'))
        .pop();
    console.log(
        tgz === undefined
            ? `tgz 已出在 ${releaseDir}（npm 没报文件名·去目录里看）`
            : `发布包：${path.join(releaseDir, tgz)}`
    );
    // 安装件拷到 release/ 与 tgz 并排：上传 Release Assets 时四个文件一起传。
    // 出口一律用 ASCII 名（`gh release upload` 传中文名会被截断）。
    for (const row of installerRows) {
        await cp(path.join(root, 'installers', row.from), path.join(releaseDir, row.to));
    }
    console.log(`安装件已就位（跟 tgz 一起传 Release）：${installerRows.map((row) => row.to).join('、')}`);
}

void main().catch((error: unknown) => {
    console.error(`发布打包失败：${String(error)}`);
    process.exitCode = 1;
});

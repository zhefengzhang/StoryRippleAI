/** 发布包首启初始化＝在数据家（`~/.dsh/novel-platform/`）生成 `平台登记.json`：
 *  平台账（`tmp/平台数据`／`事件`／`备份`）按数据家绝对路径落，`flowTemplate` 指**发布包内** `templates/`（模板随包走·不埋数据家）。
 *  使用时机：插件宿主半发现哪都没有登记件时跑那一份出码件 `node platform/init-home.mjs --home <数据家> --templates <模板目录>`
 *            （出码＝第七条流水线·配置在 `scripts/initHomeCli.mts`）。
 *  限制：产物自包含（`node:*` 之外无依赖·外部设备没装 esbuild 也能跑）——经第七条流水线出码打平；
 *        仓内直跑（`node scripts/init-home.mts`）解析不了别名·开发侧请用 `init-project.mts`；
 *        登记内容与 `init-project.mts --platform-home` 同一份共用件（`scripts/projectInit.mts`）·不抄第二遍；
 *        数据家不落创作侧脚手架（世界观／偏好／章件都在建书那一笔落进书目录）·所以这一份不引契约层。 */
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { flagValue, writeRegistryFile } from './projectInit.mts';

async function main(): Promise<void> {
    const homeArg = flagValue('--home');
    const templatesArg = flagValue('--templates');
    if (homeArg === null || homeArg.length === 0 || templatesArg === null || templatesArg.length === 0) {
        console.error('用法：node dist/init-home.mjs --home <数据家目录> --templates <模板目录> [--force]');
        process.exitCode = 2;
        return;
    }
    const homeAbs = path.resolve(homeArg);
    const templatesAbs = path.resolve(templatesArg);
    if (!existsSync(path.join(templatesAbs, '流程模板.json'))) {
        console.error(`模板目录里没有 流程模板.json：${templatesAbs}`);
        process.exitCode = 1;
        return;
    }
    await mkdir(homeAbs, { recursive: true });
    const target = path.join(homeAbs, '平台登记.json');
    const wrote = await writeRegistryFile(target, homeAbs, process.argv.includes('--force'), true, templatesAbs);
    console.log(
        wrote
            ? `已生成：${target}（书目从空开始·建书走页面「新建作品」；模板指 ${templatesAbs}）`
            : `登记件已在位，不动：${target}（要重写请加 --force）`
    );
    // 数据家不落创作侧脚手架（世界观／偏好／章件都在建书那一笔落进书目录·与 --platform-home 同一口径）。
}

void main().catch((error: unknown) => {
    console.error(`首启初始化失败：${String(error)}`);
    process.exitCode = 1;
});

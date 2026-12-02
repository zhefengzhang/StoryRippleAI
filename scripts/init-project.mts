/** 生成 `平台登记.json`（§8.5）＝平台对该项目的唯一登记（旧名 `项目.json` 自动改名一次·
 *  负责人 2026-11-28 补定：`项目.json` 只指每本书自己的自述件·平台侧那份再叫 `项目.json` 会和书籍项目侧歧义），顺手落两份**空模板件**（偏好与本章伏笔账）。
 *  登记内容与模板件的生成＝`scripts/projectInit.mts`（与发布包首启初始化 `scripts/init-home.mts` 共用同一份·不抄第二遍）。
 *  住处（负责人 2026-11-29 定）：登记件住在**平台仓自己的根**——`--platform-home`（不带 `--project`）就在本仓根生成那一份：
 *  登记行里的平台账落仓内 `tmp/平台数据`，书目按绝对目录登记（书可以在仓外），不往仓里落创作侧脚手架。
 *  使用时机：`node scripts/init-project.mts --platform-home`（平台仓那一份）或
 *            `node scripts/init-project.mts --project <小说项目根> [--force]`（给一个创作工程建根）；
 *            缺登记件时服务端报错也指向这一条命令。
 *  限制：登记件已存在＝不动（除非 `--force`）；模板件只补缺的（已存在一律不动·不覆盖负责人写过的东西）——
 *        缺 `章节创作偏好.json`／`第1章伏笔.json` 就是那一屏直接 404（负责人 2026-11-26 定：建初始工程时用模板把这两份 json 落出来）；
 *        脚本直跑时解析不了工作区别名，契约走 `contracts-loader` 现场出码（资产模板那份从契约那张真源表现取·不拄第二份）。 */
import { existsSync } from 'node:fs';
import { rename } from 'node:fs/promises';
import path from 'node:path';
import { loadContracts } from './contracts-loader.mts';
import { dataFileRows, flagValue, writeRegistryFile, writeTemplates } from './projectInit.mts';

async function main(): Promise<void> {
    const homeMode = process.argv.includes('--platform-home');
    const projectArg = homeMode ? path.resolve(import.meta.dirname, '..') : flagValue('--project');
    if (projectArg === null || projectArg.length === 0) {
        console.error('用法：node scripts/init-project.mts --platform-home｜--project <小说项目根> [--force]');
        process.exitCode = 2;
        return;
    }
    const rootAbs = path.resolve(projectArg);
    if (!existsSync(rootAbs)) {
        console.error(`项目根不存在：${rootAbs}`);
        process.exitCode = 1;
        return;
    }
    const target = path.join(rootAbs, '平台登记.json');
    if (!existsSync(target)) {
        // 旧名迁移：根上只有旧名 `项目.json`＝改名一次（内容同一份登记·不重写不套默认），与启动壳同一口径。
        const legacy = path.join(rootAbs, '项目.json');
        if (existsSync(legacy)) {
            await rename(legacy, target);
            console.log('旧名 项目.json 已改名为 平台登记.json（平台侧登记与书级自述分清·内容同一份）');
        }
    }
    const wrote = await writeRegistryFile(target, rootAbs, process.argv.includes('--force'), homeMode);
    if (wrote) {
        console.log(`已生成：${target}`);
        console.log(
            `登记 ${dataFileRows.length} 行数据件（json ${dataFileRows.filter((row) => row.carrier === 'json').length} 行·md ${dataFileRows.filter((row) => row.carrier === 'md').length} 行）`
        );
    } else {
        console.log(`登记件已在位，不动：${target}（要重写请加 --force）`);
    }
    if (homeMode) {
        // 平台仓那一份不往仓里落创作侧脚手架（世界观／偏好／章件都在书目登记的那些目录里）。
        console.log('平台仓登记：不落创作侧模板件（书按绝对目录登记·跑 `--project <书目录>` 才落脚手架）');
        return;
    }
    const contracts = await loadContracts(path.resolve(import.meta.dirname, '..'));
    const { created, all } = await writeTemplates(rootAbs, contracts.factTemplateDoc());
    console.log(
        created.length === 0
            ? `模板件都在位（只补缺的·已存在不动）：${all.join('、')}`
            : `已落模板件：${created.join('、')}`
    );
}

void main().catch((error: unknown) => {
    console.error(`生成失败：${String(error)}`);
    process.exitCode = 1;
});

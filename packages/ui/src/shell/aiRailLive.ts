/** 接收方现场状态的文案与工具名折话（任务计划 §4 T·`docs/ai-rail-live-status-plan.md`）。
 *  使用时机：`aiRailChat.ts` 收插件 `flow:live`（v3.2 起）后，按这里的话挂对话流末尾那一行；
 *           那一轮没出文本时，「说不清」的措辞也按这里的 `turnEndWord` 说。
 *  口径：界面上不摆生英文实现字眼（§5 第 14 条）——常见工具名折成创作侧的话，认不出的显原名（那是对方会话的真名，不是本平台的实现）。
 *  限制：纯文案件，不碰 DOM、不存状态。 */

/** 插件 `flow:live` 的一份现场（瞬态·不进本机存）。 */
export interface LiveInfo {
    state: string;
    turn: number;
    step: number;
    name: string;
}

/** 常见工具名→创作侧的话（名单按绑定会话真用得上的那些）。 */
const toolLabels: Record<string, string> = {
    ops_bash: '跑一条命令',
    bash: '跑一条命令',
    ops_read_files: '读文件',
    ops_inspect_local_file: '读文件',
    ops_grep: '搜内容',
    ops_glob: '找文件',
    ops_stat: '看文件近况',
    ops_edit_file: '改文件',
    ops_write_file: '写文件',
    ops_replace: '改文件',
    ops_copy: '复制文件',
    ops_move: '挪文件',
    ops_remove: '删文件',
    web_search: '搜网页',
    advanced_search: '搜网页',
    multi_search: '搜网页',
    web_fetch: '读网页',
    image_search: '找图',
    page_images: '找图',
    codegraph_explore: '查代码结构',
    preview_page: '看界面',
    look_design: '看界面',
    compare_design: '对照设计稿',
    check_design: '查设计毛病',
    todo_write: '列计划',
    session_send: '给别的会话递话',
    session_create: '开一条新会话',
    platform_search: '搜网页',
};

/** 现场那一行的话（空串＝这一态不挂行）。 */
export function liveWord(info: LiveInfo): string {
    if (info.state === 'start') {
        return '它开始处理了…';
    }
    if (info.state === 'thinking') {
        return info.step > 0 ? `它在想（第 ${info.step} 步）…` : '它在想…';
    }
    if (info.state === 'tool') {
        return `它在调用「${toolLabels[info.name] ?? info.name}」…`;
    }
    if (info.state === 'writing') {
        return '它在写回话…';
    }
    return '';
}

/** 那一轮没出文本时按宿主的收尾种类说人话（不装还在等）。 */
export function turnEndWord(kind: string, why: string): string {
    if (kind === 'aborted') {
        return '它被取消了（在 DSH 那边停的？）·这一轮没出文本';
    }
    if (kind === 'blocked') {
        return '它在等批准·走不下去·这一轮没出文本';
    }
    if (kind === 'error') {
        return why === '' ? '它出了错·这一轮没出文本' : `它出了错：${why.slice(0, 160)}·这一轮没出文本`;
    }
    if (kind === 'max-tokens') {
        return '它的话说到上限被截了·这一轮没出文本';
    }
    return '这一轮没出文本';
}

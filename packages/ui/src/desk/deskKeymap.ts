/** 台面那一屏的键位表＝只一份名单（界面快捷键面板与闸门都引这一份·§十七 2「键位登记不散落」）。
 *  使用时机：`desk/deskPanel.ts` 的 `keymap` 字段直接引 `deskKeymap`。
 *  限制：这里只写「有什么键、干什么」；按键怎么翻成动作在 `desk/deskKeys.ts`，两边改了要一起改。 */
import type { PanelKeymapRow } from '@ui/common/panelSlot';

export const deskKeymap: readonly PanelKeymapRow[] = [
    { keys: '点卡／点行·↑ / ↓', action: '选中那一拍／那一段／那一行骨架拍（Esc 取消选中）' },
    { keys: 'Space', action: '翻选中那一拍／那一段的验收判定（骨架面不绑·选型走两步确认）' },
    {
        keys: 'A',
        action: '给选中那一拍／那一段／骨架面选中那一行写批注（重型表单·落点可改·段行上那枚「＋」已摘·只走这一条与划词）',
    },
    {
        keys: '划选卡上／行里的文字',
        action: '就地出批注浮框（剧情／骨架／正文三面·骨架面连候选级的立论与对比表也能划·流程面不做）',
    },
    {
        keys: 'P',
        action: '开／收「本章正文待处理批注」浮窗（就地翻状态／改正文／删／回方案·只正文面有这一钮）',
    },
    { keys: '1 / 2 / 3 / 4', action: '按页签序切面（创作流程／骨架／剧情／正文）' },
    {
        keys: '正文条「命名」·T',
        action: '就地改这一章的章节名（Enter 保存·Esc 与点框外退回·写回前自动备份·章号本身不改）',
    },
    { keys: 'C', action: '展开或收起张力曲线' },
    {
        keys: 'J',
        action: '下一处待处理批注（按当前面跳对应的 item：正文面跳段行·骨架面跳骨架拍行·剧情面跳拍卡·从选中那条起·循环）',
    },
    { keys: '✎（正文段）·Ctrl+S／Esc', action: '开改稿抽屉·把抽屉里那一笔写回这一段·收起抽屉' },
    {
        keys: '卡头 ✎／台词行 ✎',
        action: '就地改这一拍的梗概与台本（Ctrl+Enter／Enter 保存·Esc 取消·点框外丢弃）',
    },
    { keys: 'Space / E（流程面的行焦点）', action: '翻这一条事务的状态／改这一条的证据' },
];

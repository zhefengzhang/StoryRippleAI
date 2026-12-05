/** 样式＝插件自建一张 `<style>` 注入宿主页（旧 `client.js:869-1044` 里**嵌页那一屏**的那一批·选择器与值一字不改）。
 *  为什么不进平台样式件：这一层跑在 DSH 宿主页里，吃的是宿主主题变量 `--dsw-alias-*`，
 *  与平台那些样式件（`packages/ui/src/styles/*.css.ts`·吃 `tokens.css.ts` 里的令牌）是两套变量·混进一件就两边都不对。
 *  会话侧批注的那一批（待带入 dock `ncp-*`、批注栏 `ncr-*`、划选浮层与落点叠加层 `nc-*`／`#nc-*`、
 *  详情面板 `nc-row*`、协议块 chip `nc-sent*`）已随剥离搬到独立插件（那边改成 B1 结构化样式·键名即类名）。
 *  限制：热重载会重新执行本模块·旧样式表先拆掉不堆重复；留下的这些值一个字节都别改（改了现场就对不上旧读数）。 */
let styleSeat: HTMLStyleElement | null = null;

const cssRows: readonly string[] = [
    /* 嵌页那一屏的壳（`./flowView`） */
    '.ncv{display:flex;flex-direction:column;height:100%;min-height:420px;background:var(--dsw-alias-bg-base,#0d1116);color:var(--dsw-alias-label-primary,#cfd8e3);font-family:inherit;position:relative}',
    '.ncv-bar{display:flex;align-items:center;gap:8px;padding:6px 10px;background:var(--dsw-alias-bg-layer-1,#141b23);border-bottom:1px solid var(--dsw-alias-border-l1,#2a3138);flex:none;flex-wrap:wrap}',
    '.ncv-dot{width:9px;height:9px;border-radius:50%;background:var(--dsw-alias-label-tertiary,#8a6d1f);flex:none}',
    '.ncv-dot.on{background:var(--dsw-alias-state-success-primary,#3ecf8e)}',
    '.ncv-bar input{background:var(--dsw-alias-bg-base,#0f151b);border:1px solid var(--dsw-alias-border-l1,#2f3a45);color:inherit;border-radius:6px;padding:3px 7px;font-size:12px;width:230px}',
    '.ncv-btn{background:var(--dsw-alias-bg-layer-1,#1c2732);border:1px solid var(--dsw-alias-border-l1,#33465a);color:inherit;border-radius:6px;padding:3px 9px;cursor:pointer;font-size:12px;text-decoration:none}',
    '.ncv-btn:hover{background:var(--dsw-alias-interactive-bg-hover-solid,#24303c)}',
    '.ncv-hint{color:var(--dsw-alias-label-secondary,#8a94a6);font-size:12px;margin-left:auto}',
    /* 连接栏：平时完全不占位（连不上时才摆出来）。「已连上 127.0.0.1:8766」这类读数归排查用，不该常驻占一行。 */
    '.ncv-body{flex:1;min-height:380px;position:relative}',
    '.ncv-body iframe{width:100%;height:100%;border:0;background:var(--dsw-alias-bg-base,#0d1116)}',
    '.ncv-toast{position:absolute;right:14px;bottom:14px;background:var(--dsw-alias-bg-layer-1,#12241c);border:1px solid var(--dsw-alias-border-l1,#2f7d5b);color:var(--dsw-alias-label-primary,#8fd6a8);padding:7px 11px;border-radius:10px;font-size:12px;max-width:70%;box-shadow:0 8px 28px rgba(0,0,0,.18)}',
    '.ncv-toast.bad{color:var(--dsw-alias-state-error-primary,#e6a9a3)}',
    /* `./dom` 里 `svgIcon` 造图标时挂的那一枚（宿主输入条上的图标不吃这套·只给插件自己造的 svg 用）。 */
    '.nc-sentChevron{flex:none;opacity:.65;transition:transform 140ms}',
];

export function ensureStyles(): void {
    if (typeof document === 'undefined' || styleSeat !== null) {
        return;
    }
    // 热重载会重新执行本模块：旧样式表先拆掉，不堆重复。
    try {
        const old = document.querySelectorAll('style[data-dsh-novel-creator]');
        for (const node of old) {
            node.remove();
        }
    } catch {
        /* 拆不掉就算了 */
    }
    const seat = document.createElement('style');
    seat.setAttribute('data-dsh-novel-creator', '');
    seat.textContent = cssRows.join('\n');
    document.head.appendChild(seat);
    styleSeat = seat;
}

/** 旧外壳基础 CSS（旧平台 `tools/platform_page.py` 里的样式串）拆成的两件之一——逐字节移植。
 *  这一段＝外壳的窄档自适应（几处 `@media`）。
 *  M5 由 `scripts/migrate-legacy-css.mts` 从旧件机械搬进 TS（选择器与声明值原样·只做属性名驼峰化·注释原样带过去）；
 *  挂 `legacy-old` 层是为了保住与别的规则「同层内先后＋特异性」的胜负关系（`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyOld } from '@ui/design-system/layers.css';

/** 本件的规则一律挂在 `legacy-old` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [legacyOld]: rule } });
}

atLegacy('.det .line .dlgval', {
    cursor: 'pointer',
    borderBottom: '1px dashed transparent',
});
atLegacy('.det .line .dlgval:hover', {
    borderBottomColor: 'var(--line2)',
});
atLegacy('.det .line .dlgpen', {
    opacity: '0',
    marginLeft: '2px',
    padding: '0 5px',
    fontSize: 'var(--fs1)',
});
atLegacy('.det .line:hover .dlgpen', {
    opacity: '1',
});
/* 详情面板的梗概那一格：默认比全局字号大 30%（--detsyn 乘子·面板里 A−/A＋ 调它·档位落 ncp:detsyn） */
atLegacy('.det .kv-syn>span', {
    fontSize: 'calc(var(--fs2)*var(--detsyn,1.3))',
    lineHeight: '1.75',
});
atLegacy('.det .kv-syn .inl', {
    fontSize: 'calc(var(--fs2)*var(--detsyn,1.3))',
    lineHeight: '1.6',
});
atLegacy('.toast', {
    position: 'fixed',
    left: '50%',
    transform: 'translateX(-50%)',
    bottom: '44px',
    zIndex: '60',
    background: 'var(--layer3)',
    border: '1px solid var(--accent)',
    color: 'var(--ink)',
    borderRadius: 'var(--r2)',
    padding: '8px 16px',
    fontSize: 'var(--fs2)',
    display: 'none',
    maxWidth: '80vw',
});
atLegacy('.toast.on', {
    display: 'block',
});
atLegacy('.md', {
    padding: 'var(--s4)',
    overflow: 'auto',
    fontSize: 'var(--fs3)',
    color: 'var(--ink2)',
    lineHeight: '1.8',
    flex: '1',
    minHeight: '0',
});
atLegacy('.md h1,.md h2,.md h3,.md h4', {
    color: 'var(--ink)',
    lineHeight: '1.4',
    margin: '1.1em 0 .4em',
});
atLegacy('.md h1', {
    fontSize: '19px',
});
atLegacy('.md h2', {
    fontSize: '17px',
});
atLegacy('.md h3', {
    fontSize: '15px',
});
atLegacy('.md h4', {
    fontSize: '13.5px',
});
atLegacy('.md p', {
    margin: '.5em 0',
    maxWidth: '84ch',
});
atLegacy('.md ul,.md ol', {
    margin: '.4em 0 .7em 1.3em',
    padding: '0',
});
atLegacy('.md li', {
    margin: '.2em 0',
});
atLegacy('.md code', {
    fontFamily: 'var(--mono)',
    fontSize: '12px',
    background: 'var(--layer3)',
    border: '1px solid var(--line)',
    borderRadius: '4px',
    padding: '0 4px',
});
atLegacy('.md pre', {
    background: 'var(--layer3)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r2)',
    padding: '8px 10px',
    overflow: 'auto',
});
atLegacy('.md pre code', {
    border: 'none',
    background: 'none',
});
atLegacy('.md blockquote', {
    margin: '.5em 0',
    padding: '4px 10px',
    borderLeft: '2px solid var(--line2)',
    color: 'var(--ink3)',
});
atLegacy('.md table', {
    borderCollapse: 'collapse',
    margin: '.6em 0',
    fontSize: 'var(--fs2)',
    maxWidth: '100%',
});
atLegacy('.md th,.md td', {
    border: '1px solid var(--line)',
    padding: '4px 8px',
    textAlign: 'left',
    verticalAlign: 'top',
    minWidth: '3.5em',
});
atLegacy('.md th', {
    background: 'var(--layer3)',
    color: 'var(--ink3)',
    fontSize: 'var(--fs1)',
});
atLegacy('.md .gl', {
    fontFamily: 'var(--mono)',
});
atLegacy('.md .gl.ok', {
    color: '#7fd6a4',
});
atLegacy('.md .gl.p', {
    color: '#f0c37a',
});
atLegacy('.md .gl.todo', {
    color: '#f2a1a1',
});
atLegacy('.md .gl.na', {
    color: 'var(--ink3)',
});
atLegacy('.md .ln', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
    marginRight: '8px',
});
atLegacy('.sheet', {
    position: 'fixed',
    top: '0',
    bottom: '0',
    right: '0',
    width: 'min(720px,56vw)',
    background: 'var(--layer)',
    borderLeft: '1px solid var(--line2)',
    boxShadow: '-18px 0 60px rgba(0,0,0,.45)',
    zIndex: '45',
    display: 'none',
    flexDirection: 'column',
    minHeight: '0',
});
atLegacy('.sheet.on', {
    display: 'flex',
});
atLegacy('.sheet.wide', {
    width: 'min(860px,62vw)',
});
atLegacy('.sheet .rz', {
    position: 'absolute',
    left: '-4px',
    top: '0',
    bottom: '0',
    width: '8px',
    cursor: 'col-resize',
});
atLegacy('.sheet .sh', {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--s2)',
    padding: 'var(--s3) var(--s4)',
    borderBottom: '1px solid var(--line)',
    background: 'var(--layer2)',
    flexWrap: 'wrap',
});
atLegacy('.sheet .sh .dt', {
    fontSize: 'var(--fs4)',
    color: 'var(--ink)',
    fontWeight: '600',
});
atLegacy('.sheet .sh .dp', {
    fontFamily: 'var(--mono)',
    fontSize: '10px',
    color: 'var(--ink3)',
});
atLegacy('.sheet .sb', {
    flex: '1',
    minHeight: '0',
    overflow: 'auto',
    display: 'flex',
    flexDirection: 'column',
});
atLegacy('.sheet .sf', {
    display: 'flex',
    gap: 'var(--s2)',
    alignItems: 'center',
    padding: 'var(--s3) var(--s4)',
    borderTop: '1px solid var(--line)',
    background: 'var(--layer2)',
    flexWrap: 'wrap',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
});
atLegacy('.editgrid', {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
    gap: 'var(--s3)',
    padding: 'var(--s3) var(--s4)',
    flex: '1',
    minHeight: '0',
});
atLegacy('.editgrid textarea', {
    width: '100%',
    height: '100%',
    minHeight: '0',
    background: 'var(--layer3)',
    color: 'var(--ink)',
    border: '1px solid var(--line2)',
    borderRadius: 'var(--r2)',
    padding: '10px',
    font: 'inherit',
    fontSize: 'var(--fs3)',
    lineHeight: '1.8',
    resize: 'none',
});
atLegacy('.editgrid .pv', {
    border: '1px solid var(--line)',
    borderRadius: 'var(--r2)',
    padding: '10px',
    overflow: 'auto',
    fontSize: 'var(--fs3)',
    lineHeight: '1.8',
    color: 'var(--ink2)',
    whiteSpace: 'normal',
});
atLegacy('.editgrid .pv table', {
    width: '100%',
    tableLayout: 'auto',
});
atLegacy('.editgrid .pv del', {
    color: '#e05a4e',
});
atLegacy('.editgrid .pv ins', {
    color: '#8fe3b4',
    textDecoration: 'none',
    background: '#274434',
});
atLegacy('.ctxbar', {
    display: 'flex',
    gap: 'var(--s2)',
    alignItems: 'center',
    padding: 'var(--s2) var(--s4)',
    borderBottom: '1px solid var(--line)',
    fontSize: 'var(--fs1)',
    color: 'var(--ink3)',
    flexWrap: 'wrap',
});
atLegacy('.curve canvas', {
    cursor: 'crosshair',
});
atLegacy('.det .kv,.lrow .kv', {
    position: 'relative',
});
atLegacy('.inl', {
    display: 'block',
    width: '100%',
    margin: '2px 0',
    background: 'var(--layer3)',
    border: '1px solid var(--accent)',
    borderRadius: '4px',
    color: 'var(--ink)',
    font: 'inherit',
    fontSize: 'var(--fs2)',
    lineHeight: '1.6',
    padding: '4px 6px',
    resize: 'vertical',
});
/* 划词批注卡：引文在上·输入为焦点·动作右对齐（同一份间距与圆角节奏） */
atLegacy('.notebox', {
    position: 'fixed',
    zIndex: '53',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    width: 'min(420px,86vw)',
    padding: '14px 14px 12px',
    background: 'var(--layer2)',
    border: '1px solid var(--line2)',
    borderRadius: '10px',
    boxShadow: '0 16px 44px rgba(0,0,0,.5)',
});
atLegacy('.notebox .nb-tag', {
    fontSize: '10px',
    letterSpacing: '.16em',
    color: 'var(--ink3)',
});
atLegacy('.notebox .nb-quote', {
    margin: '0',
    padding: '7px 10px',
    borderLeft: '2px solid var(--accent)',
    background: 'var(--layer3)',
    borderRadius: '0 6px 6px 6px',
    color: 'var(--ink)',
    fontSize: 'var(--fs2)',
    lineHeight: '1.65',
    maxHeight: '6.2em',
    overflow: 'auto',
});
atLegacy('.notebox .nb-bind', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
});
atLegacy('.notebox textarea.inl', {
    margin: '0',
    padding: '9px 10px',
    minHeight: '74px',
    borderColor: 'var(--line2)',
    borderRadius: '6px',
    background: 'var(--layer3)',
});
atLegacy('.notebox textarea.inl:focus', {
    borderColor: 'var(--accent)',
    outline: 'none',
});
atLegacy('.notebox .nb-foot', {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
});
atLegacy('.notebox .nb-keys', {
    marginRight: 'auto',
    fontSize: '10px',
    color: 'var(--ink3)',
    letterSpacing: '.02em',
});
atLegacy('.empty', {
    padding: 'var(--s5)',
    color: 'var(--ink3)',
    fontSize: 'var(--fs2)',
});
atLegacy('.wrap', {
    '@media': {
        '(max-width:1180px)': {
            gridTemplateColumns: '170px minmax(0,1fr)',
        },
    },
});

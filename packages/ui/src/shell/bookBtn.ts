/** 顶栏那一枚书胶囊＝「首字小方块＋书名＋下拉小角」的钮（旧 `paintBookBtn()`·`legacy-2.css:83` 是它的样式）。
 *  使用时机：`shell/topBar.ts` 开局画一次、书目变了（删了一本）再画一次。
 *  口径：只换这枚钮自己的三个子节点——顶栏的页签与工具条跟书目无关，不跟着整块清空重画（§0.2 ③：没必要的重画就是闪一下）；
 *        点开＝书库菜单（`shell/bookPop.ts`），这一段监听只挂一次，重画时不再挂第二遍。
 *  限制：只画不取数（书名由调用侧喂进来）；钮不在页面上＝什么也不做（不拦启动）。 */
import * as styles from './bookPop.css';
import { hostId } from '@ui/shell/scaffold';

export interface BookBtn {
    /** 按书名重画这一枚（空书名摆「…」，与启动时读数还没到的那一帧同口径）。 */
    paint(title: string): void;
}

export function createBookBtn(onToggle: (anchor: HTMLElement) => void): BookBtn {
    /** 点开书库菜单那一下只挂一次（重画不重挂：挂两次就是一次点击开合一回）。 */
    let wired = false;

    function paint(title: string): void {
        const button = document.getElementById(hostId.bookBtn);
        if (button === null) {
            return;
        }
        const text = title === '' ? '…' : title;
        const icon = document.createElement('span');
        icon.className = styles.icon;
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = text.slice(0, 1);
        const name = document.createElement('b');
        name.textContent = text;
        const caret = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        caret.setAttribute('class', styles.arrow);
        caret.setAttribute('viewBox', '0 0 16 16');
        caret.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M4.6 6.4 8 9.8l3.4-3.4');
        caret.append(path);
        button.replaceChildren(icon, name, caret);
        if (wired) {
            return;
        }
        wired = true;
        // 旧平台那一排入口里没有「书目」标签·建书与书目清单从这一枚书胶囊进（旧 `ensureBookBtn()` `:2615`）。
        button.title = '书库：切换书 / 新建书';
        button.addEventListener('click', (event) => {
            event.stopPropagation();
            onToggle(button);
        });
    }

    return { paint };
}

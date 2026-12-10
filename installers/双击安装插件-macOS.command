#!/bin/bash
# 小说创作平台插件 dsh-novel-creator —— macOS 一键安装
# 双击本文件即可在「终端」中运行；请确保它与 dsh-novel-creator-*.tgz 在同一目录。

set -u
cd "$(dirname "$0")" || exit 1

echo
echo "============================================================"
echo "  小说创作平台插件  dsh-novel-creator"
echo "  一键安装到 DSH web profile（macOS）"
echo "============================================================"
echo

# 1. 找同目录下的插件 tgz（不写死版本号；按文件名排序取最后一个）
TGZ=""
for f in dsh-novel-creator-*.tgz; do
    [ -e "$f" ] || continue
    TGZ="$(pwd)/$f"
done
if [ -z "$TGZ" ]; then
    echo "[错误] 没在脚本同目录找到插件包 dsh-novel-creator-*.tgz"
    echo "        脚本所在目录：$(pwd)"
    echo "        请把本脚本和 dsh-novel-creator-x.x.x.tgz 放在同一个文件夹再运行。"
    echo
    echo "安装未完成。处理好后重新双击本脚本即可重试。"
    exit 1
fi
echo "[1/4] 找到插件包：$TGZ"

# 2. 检查 dsh 命令
if ! command -v dsh >/dev/null 2>&1; then
    echo "[错误] 没找到 dsh 命令。请先安装 DSH，并确保 dsh 在 PATH 中。"
    echo
    echo "安装未完成。处理好后重新双击本脚本即可重试。"
    exit 1
fi
echo "[2/4] 已找到 dsh 命令。"

# 3. 版本闸门：插件声明 engines.dsh >= 0.2.0-rc.1，dsh 安装时会拒；这里先挡一道说清楚。
#    只比前三段（rc 后缀不参与「够不够新」的判断）。
VER="$(dsh --version 2>/dev/null | head -1)"
MAJOR="$(printf '%s' "$VER" | sed -n 's/^\([0-9][0-9]*\)\.\([0-9][0-9]*\)\.\([0-9][0-9]*\).*/\1/p')"
MINOR="$(printf '%s' "$VER" | sed -n 's/^\([0-9][0-9]*\)\.\([0-9][0-9]*\)\.\([0-9][0-9]*\).*/\2/p')"
PATCH="$(printf '%s' "$VER" | sed -n 's/^\([0-9][0-9]*\)\.\([0-9][0-9]*\)\.\([0-9][0-9]*\).*/\3/p')"
if [ -z "$MAJOR" ]; then
    echo "[3/4] 读不到 DSH 版本号（'$VER'）——继续尝试安装；若被拒绝，请先升级 DSH。"
else
    NUM=$((MAJOR * 10000 + MINOR * 100 + PATCH))
    if [ "$NUM" -lt 200 ]; then
        echo "[错误] DSH 版本过低（当前 $VER）。本插件要求 DSH 0.2.0-rc.1 或更高。"
        echo "        请先升级 DSH，再重新双击本脚本。"
        echo
        echo "安装未完成。处理好后重新双击本脚本即可重试。"
        exit 1
    fi
    echo "[3/4] DSH 版本满足要求（$VER）。"
fi

# 4. 提醒先退出 DSH（profile 被占用时 pnpm 会报权限错）
echo
echo "------------------------------------------------------------"
echo "  安装前请确认：DSH Web 已【完全退出】"
echo "  （⌘Q 或从菜单栏图标退出，不是关窗口）"
echo "  否则 profile 目录被占用，安装会失败。"
echo "------------------------------------------------------------"
echo
read -r -p "确认 DSH 已退出，按回车继续（Ctrl+C 取消）……" _

echo
echo "[4/4] 正在安装插件，可能需要一两分钟，请稍候……"
echo
dsh plugin --profile web add "$TGZ"
RC=$?
echo
if [ "$RC" -eq 0 ]; then
    echo "============================================================"
    echo "  安装成功！"
    echo "  请重新启动 DSH Web。"
    echo "  会话区出现「小说创作平台」标签即表示装成。"
    echo "============================================================"
    exit 0
else
    echo "[错误] 安装失败（退出码 $RC）。请根据上面的日志排查。"
    echo "        常见原因：pnpm 不在 PATH、DSH 没完全退出、或 dsh 版本过低。"
    echo
    echo "安装未完成。处理好后重新双击本脚本即可重试。"
    exit 1
fi

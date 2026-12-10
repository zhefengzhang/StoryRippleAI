@echo off
chcp 65001 >nul
setlocal
title 安装小说创作平台插件
echo.
echo ============================================================
echo   小说创作平台插件  dsh-novel-creator
echo   一键安装到 DSH web profile（Windows）
echo ============================================================
echo.

set "SCRIPT_DIR=%~dp0"
set "TGZ="
for %%f in ("%SCRIPT_DIR%dsh-novel-creator-*.tgz") do (
    if exist "%%~ff" set "TGZ=%%~ff"
)
if not defined TGZ (
    echo [错误] 没在脚本同目录找到插件包 dsh-novel-creator-*.tgz
    echo         脚本所在目录：%SCRIPT_DIR%
    echo         请把本脚本和 dsh-novel-creator-x.x.x.tgz 放在同一个文件夹再运行。
    goto :fail
)
echo [1/4] 找到插件包：%TGZ%

where dsh >nul 2>nul
if errorlevel 1 (
    echo [错误] 没找到 dsh 命令。请先安装 DSH，并确保 dsh 在 PATH 中。
    goto :fail
)
echo [2/4] 已找到 dsh 命令。

rem 版本闸门：本插件 engines.dsh 要求 >= 0.2.0-rc.1，dsh 安装时会拒。
rem 这里先挡一道，把「版本太低」在动手之前就说清楚。只比前三段（rc 后缀不参与比较）。
powershell -NoProfile -Command "$v=(& dsh --version 2>$null) -join ''; $m=[regex]::Match($v,'(\d+)\.(\d+)\.(\d+)'); if(-not $m.Success){exit 2}; $n=[int]$m.Groups[1].Value*10000+[int]$m.Groups[2].Value*100+[int]$m.Groups[3].Value; if($n -ge 200){exit 0}else{exit 1}" >nul 2>nul
if errorlevel 2 goto :ver_unknown
if errorlevel 1 goto :ver_low
echo [3/4] DSH 版本满足要求（需要 0.2.0-rc.1 或更高）。
goto :ready

:ver_unknown
echo [3/4] 读不到 DSH 版本号——继续尝试安装；若被拒绝，请先升级 DSH。
goto :ready

:ver_low
echo [错误] DSH 版本过低。本插件要求 DSH 0.2.0-rc.1 或更高。
echo         请先升级 DSH，再重新双击本脚本。
goto :fail

:ready
echo.
echo ------------------------------------------------------------
echo   安装前请确认：DSH Web 已【完全退出】
echo   （关闭主窗口，并从托盘图标退出，不是最小化）
echo   否则 profile 目录被占用，安装会失败（EPERM）。
echo ------------------------------------------------------------
echo.
pause
echo.
echo [4/4] 正在安装插件，可能需要一两分钟，请稍候……
echo.
call dsh plugin --profile web add "%TGZ%"
set "RC=%ERRORLEVEL%"
echo.
if "%RC%"=="0" goto :ok
echo [错误] 安装失败（退出码 %RC%）。请根据上面的日志排查。
echo         常见原因：pnpm 不在 PATH、DSH 没完全退出、或 dsh 版本过低。
goto :fail

:ok
echo ============================================================
echo   安装成功！
echo   请重新启动 DSH Web。
echo   会话区出现「小说创作平台」标签即表示装成。
echo ============================================================
endlocal
pause
exit /b 0

:fail
echo.
echo 安装未完成。处理好后重新双击本脚本即可重试。
endlocal
pause
exit /b 1

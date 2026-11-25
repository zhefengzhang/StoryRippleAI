/** 弹系统文件夹选择窗＝真系统窗口（不是页面里手打路径）：选一个盘上的文件夹·可以当场新建一个。
 *  使用时机：建书卡片里的「目录」那一行（§4 Q(a)·2026-11-26 判：建书要能指定建在本机哪个目录）；
 *            服务端在 `POST /api/book` 的 `op: 'pick'` 那一笔里调它，把选中的绝对路径交回页面。
 *  限制：窗口必须在跑服务的那个用户会话里弹（所以只能服务端起·页面弹不了）；macOS 这版不做
 *        （负责人 2026-11-26 判：先不做 macOS·非 macOS 一律明确回「不支持」·不静默退成手打路径）；
 *        选中结果只给绝对路径，「是不是项目内」由调用侧判（这一层不认项目）。
 *        Linux 走 zenity／kdialog（有就弹·没有就明确说没有·不装东西）。
 *  临时落点：选中结果靠临时文件回传（Windows 控制台会把中文路径打乱）·那一格不在就先补出来（`pickTempDir`）·
 *        补不出来回一句创作侧的原话·不把裸系统话（ENOENT 这类）抛到页面上。 */
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/** 一次弹窗的结果：`picked`＝用户选了一个（取消＝false）；`absPath`＝选中的绝对路径（取消＝空串）。 */
export interface FolderPickResult {
    readonly picked: boolean;
    readonly absPath: string;
    /** 非空＝这一台机器上弹不了／出错了（文案说清原因·调用侧要显性报出来·禁静默）。 */
    readonly error: string;
}

/** Windows 下的弹窗脚本：WinForms 的 `FolderBrowserDialog`（新版壳·带「新建文件夹」钮）。
 *  结果写进一个临时文件而不是 stdout——Windows 控制台编码会把中文路径打乱。 */
const windowsScript = (startAbs: string, outFile: string, title: string, files: boolean): string => {
    const q = (text: string): string => `'${text.replace(/'/g, "''")}'`;
    const dialog = files
        ? [
              '$dlg = New-Object System.Windows.Forms.OpenFileDialog',
              `$dlg.Title = ${q(title)}`,
              `$dlg.Filter = ${q('书档（txt／epub／pdf／mobi／doc／docx）|*.txt;*.epub;*.pdf;*.mobi;*.doc;*.docx|所有文件(*.*)|*.*')}`,
              '$dlg.CheckFileExists = $true',
              `$start = ${q(startAbs)}`,
              'if (Test-Path -LiteralPath $start) { $dlg.InitialDirectory = $start }',
              "$sel = ''",
              'if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { $sel = $dlg.FileName }',
          ]
        : [
              '$dlg = New-Object System.Windows.Forms.FolderBrowserDialog',
              `$dlg.Description = ${q(title)}`,
              '$dlg.ShowNewFolderButton = $true',
              `$start = ${q(startAbs)}`,
              'if (Test-Path -LiteralPath $start) { $dlg.SelectedPath = $start }',
              '$res = $dlg.ShowDialog()',
              "$sel = ''",
              'if ($res -eq [System.Windows.Forms.DialogResult]::OK) { $sel = $dlg.SelectedPath }',
          ];
    return [
        "$ErrorActionPreference='Stop'",
        'Add-Type -AssemblyName System.Windows.Forms',
        ...dialog,
        `[System.IO.File]::WriteAllText(${q(outFile)}, $sel, (New-Object System.Text.UTF8Encoding($false)))`,
    ].join('; ');
};

/** 跑一条命令·把 stdout 按 UTF-8 读出来（中文路径要按 UTF-8 解·不然是乱码）。 */
function runText(cmd: string, args: readonly string[]): Promise<{ code: number; out: string }> {
    return new Promise((resolve) => {
        execFile(cmd, [...args], { encoding: 'buffer', windowsHide: true }, (error, stdout) => {
            const code = error === null ? 0 : typeof error.code === 'number' ? error.code : 1;
            resolve({ code, out: stdout.toString('utf8').trim() });
        });
    });
}

/** 弹窗结果的临时落点：`tmpdir()` 指到哪儿就用哪儿·那一格不在就先补出来再开。
 *  不是多此一举：服务被脚本带起来时常见 `TMP`／`TEMP` 还指着一格已被删掉的目录（真出过：`mkdtemp` 裸抛 ENOENT
 *  落到页面上变成一句系统话）。补不出来才报错·不抛裸系统话。 */
function pickTempDir(): string {
    const base = tmpdir();
    mkdirSync(base, { recursive: true });
    return mkdtempSync(path.join(base, 'dsh-pick-'));
}

/** Windows：PowerShell 弹系统文件夹窗（可新建文件夹）·结果从临时文件读回。 */
async function pickOnWindows(startAbs: string, title: string, files: boolean): Promise<FolderPickResult> {
    let dir = '';
    try {
        dir = pickTempDir();
    } catch {
        return {
            picked: false,
            absPath: '',
            error: `这台机器的临时目录开不出来（${tmpdir()}）——弹窗要靠它存选中结果；不选目录也能建书（用默认位置）`,
        };
    }
    const outFile = path.join(dir, 'picked.txt');
    try {
        const script = windowsScript(startAbs, outFile, title, files);
        const encoded = Buffer.from(script, 'utf16le').toString('base64');
        const { code } = await runText('powershell.exe', [
            '-NoProfile',
            '-STA',
            '-ExecutionPolicy',
            'Bypass',
            '-EncodedCommand',
            encoded,
        ]);
        if (code !== 0) {
            return { picked: false, absPath: '', error: '系统文件夹窗口没打开（PowerShell 没能起这个窗口）' };
        }
        let picked = '';
        try {
            picked = readFileSync(outFile, 'utf8').trim();
        } catch {
            picked = '';
        }
        if (picked === '') {
            return { picked: false, absPath: '', error: '' };
        }
        return { picked: true, absPath: picked, error: '' };
    } catch (error) {
        return {
            picked: false,
            absPath: '',
            error: `系统文件夹窗口没打开：${error instanceof Error ? error.message : String(error)}`,
        };
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

/** Linux：zenity 优先·kdialog 次之（都没有就明确说没有·不装东西）。 */
async function pickOnLinux(startAbs: string, title: string, files: boolean): Promise<FolderPickResult> {
    const zenityArgs = files
        ? ['--file-selection', `--title=${title}`]
        : ['--file-selection', '--directory', `--title=${title}`];
    const zenity = await runText('zenity', zenityArgs);
    if (zenity.code === 0) {
        return { picked: true, absPath: zenity.out, error: '' };
    }
    const kdialogArgs = files
        ? ['--getopenfilename', startAbs, '--title', title]
        : ['--getexistingdirectory', startAbs, '--title', title];
    const kdialog = await runText('kdialog', kdialogArgs);
    if (kdialog.code === 0) {
        return { picked: true, absPath: kdialog.out, error: '' };
    }
    return {
        picked: false,
        absPath: '',
        error: '这台机器上没有能弹文件夹窗口的组件（要 zenity 或 kdialog·这一版不替你装）',
    };
}

/** 弹一次系统选择窗（`kind: 'file'`＝选一份文件·默认选文件夹）·返回选中结果（取消＝`picked:false`·不是错误）。 */
export async function pickFolderDialog(options: {
    readonly title: string;
    /** 窗口从哪儿打开（通常＝项目根）。 */
    readonly startAbs: string;
    /** 选文件还是选文件夹（缺＝文件夹）。 */
    readonly kind?: 'folder' | 'file';
}): Promise<FolderPickResult> {
    const files = options.kind === 'file';
    if (process.platform === 'win32') {
        return await pickOnWindows(options.startAbs, options.title, files);
    }
    if (process.platform === 'linux') {
        return await pickOnLinux(options.startAbs, options.title, files);
    }
    return {
        picked: false,
        absPath: '',
        error: '这一版只做了 Windows 与 Linux 的系统文件夹窗口·macOS 还没做（负责人 2026-11-26 判：先不做）',
    };
}

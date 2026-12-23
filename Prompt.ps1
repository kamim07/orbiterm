# Parse only a direct Git command. No command text is written or sent to the renderer.
function Get-OrbitermAction([string]$Line) {
    if ($Line -notmatch '^\s*git(?:\.exe)?\s+(commit|push)(?:\s|$)') { return }
    $action = $Matches[1].ToLowerInvariant()
    $tree = [Management.Automation.Language.Parser]::ParseInput($Line,[ref]$null,[ref]$null)
    $stmt = $tree.EndBlock.Statements
    if ($stmt.Count -ne 1 -or $stmt[0] -isnot [Management.Automation.Language.PipelineAst] -or
        $stmt[0].PipelineElements.Count -ne 1) { return }
    $cmd = $stmt[0].PipelineElements[0]
    if ($cmd.Redirections.Count) { return }
    foreach ($part in $cmd.CommandElements) {
        $arg = $part.Extent.Text
        if ($arg -eq '--') { break }
        if ($arg -match '^--(quiet|dry-run|porcelain|help|short|long|branch|null|version)(=|$)|^-[qzh]' -or
            ($action -eq 'push' -and $arg -match '^-[^-]*n$')) { return }
    }
    return $action
}

# Explain common PowerShell errors by ID, not by localized text. Return meaning and fix, or nothing.
# Keep this file UTF-8 with BOM. Windows PowerShell 5.1 misreads the Japanese text without it.
function Get-OrbitermHint($Record) {
    if ($Record -isnot [Management.Automation.ErrorRecord]) { $Record = $Record.ErrorRecord }
    if (!$Record) { return }
    switch (($Record.FullyQualifiedErrorId -split ',')[0]) {
        'CommandNotFoundException' {
            $name = [string]$Record.TargetObject
            if ($name -notmatch '^\P{C}{1,40}$') { $name = 'その名前' }
            return "「${name}」というコマンドが見つからないニャ", 'つづりを確認。合っていればインストールと PATH を確認'
        }
        'PathNotFound' { return 'そのファイルかフォルダが見つからないニャ', 'つづりと今いる場所を確認。ls で一覧を見られる' }
        'DirectoryExist' { return '同じ名前のフォルダがもうあるニャ', 'そのまま使うか、別の名前にする' }
        'NamedParameterNotFound' { return 'そのオプションはこのコマンドにないニャ', 'つづりを確認。Get-Help コマンド名 で使い方を見られる' }
        'PositionalParameterNotFound' { return '引数が多すぎるニャ', '空白を含むパスや文字は "..." で囲む' }
        'MissingArgument' { return 'オプションに渡す値が抜けているニャ', 'オプション名のうしろに値を書く' }
        'InvalidEndOfLine' { return 'この PowerShell では && や || を使えないニャ', '1 行ずつ実行するか、A; if ($?) { B } と書く' }
        'TerminatorExpectedAtEndOfString' { return '文字列の引用符が閉じていないニャ', '引用符の数がそろっているか確認' }
        'MissingEndCurlyBrace' { return '} が足りないニャ', '{ と } の数がそろっているか確認' }
        'InvokeMethodOnNull' { return '中身が空 ($null) の変数を使おうとしたニャ', '変数名のつづりと、値が入っているかを確認' }
        'WebCmdletWebResponseException' { return 'Web からうまく受け取れなかったニャ', 'URL とネット接続を確認' }
    }
    if ($Record.Exception -is [Management.Automation.PSSecurityException]) {
        return 'スクリプトの実行が止められたニャ', '入手元と中身を確認。Get-ExecutionPolicy -List で設定を見られる'
    }
    if ($Record.Exception -is [UnauthorizedAccessException]) {
        return 'アクセスする権限がないニャ', '場所が正しいか、読み取り専用でないかを確認'
    }
}

# Play one animation in its own short-lived process. Only the animation name is passed.
function Start-OrbitermOverlay([string]$Name) {
    $dir = [IO.Path]::Combine($env:LOCALAPPDATA,'Orbiterm')
    if ([IO.File]::Exists("$dir\quiet") -or ![IO.File]::Exists("$dir\Prompt.ps1") -or ![IO.File]::Exists("$dir\Overlay.exe")) { return }
    $start = [Diagnostics.ProcessStartInfo]::new()
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    $start.WorkingDirectory = $dir
    $start.FileName = "$dir\Overlay.exe"
    $start.Arguments = $Name
    [Diagnostics.Process]::Start($start).Dispose()
}

if (!$env:WT_SESSION -or $env:CI -or (Test-Path variable:global:OrbitermOriginalPrompt) -or
    $Host.Name -ne 'ConsoleHost' -or [Console]::IsOutputRedirected) { return }
$global:OrbitermOriginalPrompt = $function:prompt
$global:OrbitermLastId = 0
$global:OrbitermLastError = $null
$global:OrbitermLastPounce = [DateTime]::MinValue
function global:prompt {
    $ok = $?
    $err = if ($global:Error.Count) { $global:Error[0] }
    $text = & $global:OrbitermOriginalPrompt
    try {
        if ($ok -and $global:LASTEXITCODE -eq 0 -and $env:ORBITERM_QUIET -ne '1') {
            $entry = Get-History -Count 1 -ErrorAction Stop
            if ($entry -and $entry.Id -ne $global:OrbitermLastId) {
                $global:OrbitermLastId = $entry.Id
                $action = Get-OrbitermAction $entry.CommandLine
                if ($action) { Start-OrbitermOverlay $action }
            }
        }
        # A syntax error never runs, so $? keeps the previous command's value.
        $syntax = $err -is [Management.Automation.ParseException]
        # Failed native commands add no error record, so an already seen record means stay silent.
        if ((!$ok -or $syntax) -and $err -and ![object]::ReferenceEquals($err,$global:OrbitermLastError) -and
            $env:ORBITERM_QUIET -ne '1' -and ![IO.File]::Exists("$env:LOCALAPPDATA\Orbiterm\quiet")) {
            $entry = Get-History -Count 1 -ErrorAction Stop
            if ($syntax -or ($entry -and $entry.CommandLine -notmatch 'SilentlyContinue')) {
                $hint = Get-OrbitermHint $err
                if ($hint) {
                    Write-Host "`n /\_/\   $($hint[0])" -ForegroundColor Cyan
                    Write-Host "( o.o )  直し方: $($hint[1])`n" -ForegroundColor Yellow
                    # Repeated mistakes get the text only.
                    if (([DateTime]::UtcNow - $global:OrbitermLastPounce).TotalSeconds -ge 30) {
                        $global:OrbitermLastPounce = [DateTime]::UtcNow
                        Start-OrbitermOverlay 'error'
                    }
                }
            }
        }
    } catch { }
    # Also mark errors raised by the original prompt as seen.
    $global:OrbitermLastError = if ($global:Error.Count) { $global:Error[0] }
    $text
}

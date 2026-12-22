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

if (!$env:WT_SESSION -or $env:CI -or (Test-Path variable:global:OrbitermOriginalPrompt) -or
    $Host.Name -ne 'ConsoleHost' -or [Console]::IsOutputRedirected) { return }
$global:OrbitermOriginalPrompt = $function:prompt
$global:OrbitermLastId = 0
function global:prompt {
    $ok = $?
    $text = & $global:OrbitermOriginalPrompt
    try {
        if ($ok -and $global:LASTEXITCODE -eq 0 -and $env:ORBITERM_QUIET -ne '1') {
            $entry = Get-History -Count 1 -ErrorAction Stop
            if ($entry -and $entry.Id -ne $global:OrbitermLastId) {
                $global:OrbitermLastId = $entry.Id
                $action = Get-OrbitermAction $entry.CommandLine
                if ($action) {
                    $dir = [IO.Path]::Combine($env:LOCALAPPDATA,'Orbiterm')
                    if (![IO.File]::Exists("$dir\quiet") -and [IO.File]::Exists("$dir\Prompt.ps1") -and [IO.File]::Exists("$dir\Overlay.exe")) {
                        $start = [Diagnostics.ProcessStartInfo]::new()
                        $start.UseShellExecute = $false
                        $start.CreateNoWindow = $true
                        $start.WorkingDirectory = $dir
                        $start.FileName = "$dir\Overlay.exe"
                        $start.Arguments = $action
                        [Diagnostics.Process]::Start($start).Dispose()
                    }
                }
            }
        }
    } catch { }
    $text
}

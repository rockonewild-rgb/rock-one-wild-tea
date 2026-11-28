Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$src = "D:\My PJ\Tea Factory\build_docx"
$dst = "D:\My PJ\Tea Factory\CLIENT_HANDOVER_USER_MANUAL.docx"

if (Test-Path $dst) {
    Remove-Item $dst -Force
}

$mode = [System.IO.Compression.ZipArchiveMode]::Create
$zip = [System.IO.Compression.ZipFile]::Open($dst, $mode)

Get-ChildItem -Path $src -Recurse -File | ForEach-Object {
    $relPath = $_.FullName.Substring($src.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $relPath, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    Write-Host "Added entry: $relPath"
}

$zip.Dispose()

Write-Host "Successfully packaged: $dst"
$check = [System.IO.Compression.ZipFile]::OpenRead($dst)
$check.Entries | Select-Object FullName, Length
$check.Dispose()

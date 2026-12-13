# 差异图：.\qa\diff.ps1 -A a.jpg -B b.jpg -Out diff.png [-Gain 4]
param([string]$InA, [string]$InB, [string]$OutFile, [double]$Gain = 4)
Add-Type -AssemblyName System.Drawing
$imgA = [System.Drawing.Bitmap]::FromFile((Resolve-Path -LiteralPath $InA).Path)
$imgB = [System.Drawing.Bitmap]::FromFile((Resolve-Path -LiteralPath $InB).Path)
$wd = [int][Math]::Min($imgA.Width, $imgB.Width)
$ht = [int][Math]::Min($imgA.Height, $imgB.Height)
Write-Output "size $wd x $ht"
$outBmp = New-Object System.Drawing.Bitmap -ArgumentList $wd, $ht
$rect = New-Object System.Drawing.Rectangle -ArgumentList 0, 0, $wd, $ht
$da = $imgA.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$db = $imgB.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$do = $outBmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::WriteOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$bytes = $wd * $ht * 4
$ba = New-Object byte[] $bytes; $bb = New-Object byte[] $bytes; $bo = New-Object byte[] $bytes
[System.Runtime.InteropServices.Marshal]::Copy($da.Scan0, $ba, 0, $bytes)
[System.Runtime.InteropServices.Marshal]::Copy($db.Scan0, $bb, 0, $bytes)
for ($i = 0; $i -lt $bytes; $i += 4) {
  $dr = [Math]::Abs($ba[$i + 2] - $bb[$i + 2]); $dg = [Math]::Abs($ba[$i + 1] - $bb[$i + 1]); $dbl = [Math]::Abs($ba[$i] - $bb[$i])
  $v = [int][Math]::Min(255, ($dr + $dg + $dbl) / 3 * $Gain)
  $bo[$i] = $v; $bo[$i + 1] = $v; $bo[$i + 2] = $v; $bo[$i + 3] = 255
}
[System.Runtime.InteropServices.Marshal]::Copy($bo, 0, $do.Scan0, $bytes)
$imgA.UnlockBits($da); $imgB.UnlockBits($db); $outBmp.UnlockBits($do)
$outBmp.Save((Join-Path (Get-Location) $OutFile), [System.Drawing.Imaging.ImageFormat]::Png)
$imgA.Dispose(); $imgB.Dispose(); $outBmp.Dispose()
Write-Output "saved $OutFile"

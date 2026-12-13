# 采样一行像素的亮度：.\qa\probe.ps1 -In <img> -Y <y> -X0 <x0> -X1 <x1> -Step <n>
param([string]$In, [int]$Y = 400, [int]$X0 = 1380, [int]$X1 = 1900, [int]$Step = 20)
Add-Type -AssemblyName System.Drawing
$bmp = [System.Drawing.Bitmap]::FromFile((Resolve-Path -LiteralPath $In).Path)
$out = @()
for ($x = $X0; $x -le $X1; $x += $Step) {
  $p = $bmp.GetPixel($x, $Y)
  $lum = [int](0.299 * $p.R + 0.587 * $p.G + 0.114 * $p.B)
  $out += "$x=$lum"
}
$bmp.Dispose()
$out -join '  '

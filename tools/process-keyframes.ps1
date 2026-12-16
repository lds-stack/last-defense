Add-Type -AssemblyName System.Drawing

function Trim-Resize($src, $dst, $targetH) {
  $img = [System.Drawing.Bitmap]::FromFile($src)
  $w = $img.Width; $h = $img.Height
  $rect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
  $data = $img.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $bytes = New-Object byte[] ($data.Stride * $h)
  [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $bytes.Length)
  $img.UnlockBits($data)

  $minX = $w; $minY = $h; $maxX = 0; $maxY = 0; $found = $false
  for ($y = 0; $y -lt $h; $y++) {
    for ($x = 0; $x -lt $w; $x++) {
      $a = $bytes[$y * $data.Stride + $x * 4 + 3]
      if ($a -gt 12) {
        $found = $true
        if ($x -lt $minX) { $minX = $x }; if ($x -gt $maxX) { $maxX = $x }
        if ($y -lt $minY) { $minY = $y }; if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }
  if ($found) {
    $cw = $maxX - $minX + 1; $ch = $maxY - $minY + 1
    $crop = New-Object System.Drawing.Bitmap($cw, $ch)
    $g = [System.Drawing.Graphics]::FromImage($crop)
    $g.DrawImage($img, (New-Object System.Drawing.Rectangle(0, 0, $cw, $ch)), $minX, $minY, $cw, $ch, [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose(); $img.Dispose(); $img = $crop
  }

  $scale = $targetH / $img.Height
  $nw = [Math]::Max(1, [Math]::Round($img.Width * $scale))
  $nh = $targetH
  $out = New-Object System.Drawing.Bitmap($nw, $nh)
  $og = [System.Drawing.Graphics]::FromImage($out)
  $og.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $og.DrawImage($img, 0, 0, $nw, $nh)
  $og.Dispose(); $img.Dispose()
  $out.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
  $out.Dispose()
  Write-Output ("{0} {1}x{2}" -f (Split-Path $dst -Leaf), $nw, $nh)
}

$tools = Split-Path $MyInvocation.MyCommand.Path -Parent
$imgDir = Join-Path (Split-Path $tools -Parent) 'images'
Trim-Resize (Join-Path $tools 'c_maid_idle.png') (Join-Path $imgDir 'f150.png') 92
Trim-Resize (Join-Path $tools 'c_tao_idle.png')   (Join-Path $imgDir 'f151.png') 100
Trim-Resize (Join-Path $tools 'c_maid_atk.png')   (Join-Path $imgDir 'f152.png') 88
Trim-Resize (Join-Path $tools 'c_tao_atk.png')    (Join-Path $imgDir 'f153.png') 100

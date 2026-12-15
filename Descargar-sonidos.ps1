# Descarga las muestras reales (MusyngKite: guitarras, pianos y violin) a la carpeta sounds\musy
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$dir = Join-Path $PSScriptRoot 'sounds\musy'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$base = 'https://gleitz.github.io/midi-js-soundfonts/MusyngKite/'
$ok = $true
foreach ($n in 'acoustic_guitar_nylon','acoustic_guitar_steel','electric_guitar_clean','electric_guitar_jazz','overdriven_guitar','distortion_guitar','acoustic_grand_piano','bright_acoustic_piano','honkytonk_piano','violin','pizzicato_strings') {
  $out = Join-Path $dir ($n + '-mp3.js')
  Write-Host ("Descargando " + $n + " ...")
  try {
    Invoke-WebRequest -UseBasicParsing -Uri ($base + $n + '-mp3.js') -OutFile $out
    Write-Host ("  listo: {0:N1} MB" -f ((Get-Item $out).Length / 1MB))
  } catch { $ok = $false; Write-Host ("  ERROR: " + $_.Exception.Message) }
}
if ($ok) { Write-Host "`nTodo listo. Abre index.html otra vez: el encabezado dira 'real'." } else { Write-Host "`nHubo errores. Revisa tu conexion y vuelve a ejecutar este archivo." }

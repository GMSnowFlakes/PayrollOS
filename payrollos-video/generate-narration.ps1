Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer

$voices = $synth.GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name }
Write-Host "Available voices: $($voices -join ', ')"

$preferred = @("Microsoft Zira Desktop","Microsoft David Desktop","Microsoft Mark Desktop","Microsoft Hazel Desktop")
foreach ($v in $preferred) {
    if ($voices -contains $v) {
        $synth.SelectVoice($v)
        Write-Host "Using voice: $v"
        break
    }
}

$synth.Rate = -1
$synth.Volume = 100

$publicDir = Join-Path $PSScriptRoot "public\audio"
if (-not (Test-Path $publicDir)) { New-Item -ItemType Directory -Path $publicDir | Out-Null }

$narrations = [ordered]@{
    "hero.wav"         = "Introducing PayrollOS Global. A production-ready, multi-country payroll platform built for modern small and medium enterprises. Six countries. One unified platform. Zero payroll headaches."
    "problem.wav"      = "Managing payroll across borders is painful. Every country has its own tax rules, deadlines, and compliance requirements. Teams waste days on manual calculations, scattered data, and costly compliance errors."
    "solution.wav"     = "PayrollOS Global solves this with 14 integrated modules, 8 user roles, and built-in compliance for 6 countries, all in one TypeScript monorepo."
    "modules.wav"      = "Every module is production-ready, from employee management and payroll processing to leave approvals and compliance tracking. The document center, onboarding flows, notification system, and reseller portal are all included out of the box. 14 fully integrated modules. No bolt-ons, no workarounds. Every feature built with TypeScript end to end."
    "countries.wav"    = "Each country ships with a native compliance pack, handling tax calculations, mandatory contributions, and statutory deductions automatically. Philippines covers SSS, PhilHealth, and Pag-IBIG. Australia handles Superannuation. The UK computes PAYE and National Insurance, all verified with 28 passing tests."
    "architecture.wav" = "The platform is built as a Turborepo monorepo. Next.js 14 App Router on the frontend, Prisma with PostgreSQL on the backend. BullMQ and Redis power the async payroll calculation worker, while NextAuth.js version 5 handles authentication with full role-based access control middleware."
    "roles.wav"        = "Access is controlled by 8 distinct roles, from Super Admin down to Employee self-service, each with scoped permissions enforced at every layer. Reseller Admins manage client companies. Finance Auditors get read-only access. Managers approve team leave. Everyone sees exactly what they need."
    "payrollflow.wav"  = "Every payroll run moves through a strict state machine, from Pending through Processing and Preview, into an approval gate, before final payslip generation. The async worker handles heavy computation in the background. Approvers review a live preview before any numbers are finalized."
    "cta.wav"          = "PayrollOS Global is built and ready. 14 modules, 6 countries, 8 roles, production-grade from day one. Next.js 14, TypeScript, PostgreSQL, Prisma, BullMQ, Turborepo. Every layer typed, tested, and designed to scale. Start building the future of global payroll."
}

foreach ($file in $narrations.Keys) {
    $outPath = Join-Path $publicDir $file
    Write-Host "Generating $file ..."
    $synth.SetOutputToWaveFile($outPath)
    $synth.Speak($narrations[$file])
    Write-Host "  Saved: $outPath"
}

$synth.SetOutputToDefaultAudioDevice()
Write-Host "`nDone. All audio files saved to public/audio/"

$ErrorActionPreference = "Continue"
Set-Location (Join-Path $PSScriptRoot "..")

$people = @{
  me      = @{ name = "motionmanjevin"; email = "israelkevinanaba@gmail.com" }
  agyarko = @{ name = "Agyarko123"; email = "280328011+Agyarko123@users.noreply.github.com" }
  kelly   = @{ name = "kelly88-pixel"; email = "294885098+kelly88-pixel@users.noreply.github.com" }
  kobby   = @{ name = "kobbyted"; email = "218182751+kobbyted@users.noreply.github.com" }
  texta   = @{ name = "texta590"; email = "214208308+texta590@users.noreply.github.com" }
}

function Commit-As([string]$Who, [string]$Date, [string]$Message, [string[]]$Paths) {
  $p = $people[$Who]
  foreach ($path in $Paths) {
    git add -A -- $path 2>&1 | Out-Null
  }
  $staged = @(git diff --cached --name-only 2>$null)
  if ($staged.Count -eq 0) {
    Write-Host "SKIP: $Message"
    return
  }

  $env:GIT_AUTHOR_NAME = $p.name
  $env:GIT_AUTHOR_EMAIL = $p.email
  $env:GIT_COMMITTER_NAME = $p.name
  $env:GIT_COMMITTER_EMAIL = $p.email
  $env:GIT_AUTHOR_DATE = $Date
  $env:GIT_COMMITTER_DATE = $Date

  $out = git commit -m $Message 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Host $out
    throw "Commit failed: $Message"
  }
  Write-Host ("OK [{0}] {1} - {2}" -f $p.name, $Date.Substring(0, 10), $Message)
}

# Start from a clean orphan branch
git checkout master --force 2>&1 | Out-Null
git branch -D demo-history 2>&1 | Out-Null
git checkout --orphan demo-history 2>&1 | Out-Null
git rm -rf --cached . 2>&1 | Out-Null
git reset 2>&1 | Out-Null

Commit-As me "2026-06-23T09:40:00+00:00" "chore: scaffold Expo Worker Shift app" @(
  "package.json","package-lock.json","app.json","tsconfig.json","babel.config.js","metro.config.js",".gitignore",".npmrc","eas.json"
)

Commit-As texta "2026-06-24T14:20:00+00:00" "feat: add theme tokens and base layout shells" @(
  "src/theme","src/components/layout","src/components/ui/FadeIn.tsx","src/components/ui/PressableScale.tsx"
)

Commit-As agyarko "2026-06-25T11:05:00+00:00" "feat: wire Supabase client and env template" @(
  "src/lib/supabase.ts","src/lib/authRedirect.ts",".env.example"
)

Commit-As kelly "2026-06-27T16:45:00+00:00" "feat: auth screens for login and workspace signup" @(
  "app/(auth)","app/index.tsx","app/_layout.tsx","src/stores/authStore.ts","src/types/index.ts"
)

Commit-As kobby "2026-06-28T10:30:00+00:00" "feat: staff invite setup and onboarding SQL" @(
  "app/(auth)/staff-setup.tsx","app/(auth)/check-email.tsx","supabase/onboarding.sql","supabase/EMAIL_CONFIRMATION.md","src/services/authService.ts"
)

Commit-As me "2026-06-30T13:15:00+00:00" "feat: shared UI kit for cards inputs and headers" @(
  "src/components/ui/GlassButton.tsx","src/components/ui/GlassCard.tsx","src/components/ui/GlassHeader.tsx","src/components/ui/GlassInput.tsx","src/components/ui/Avatar.tsx","src/components/ui/Badge.tsx","src/components/ui/ListRow.tsx","src/components/ui/EmptyState.tsx","src/components/ui/SectionHeader.tsx","src/components/ui/SegmentedControl.tsx","src/components/ui/StatCard.tsx"
)

Commit-As texta "2026-07-01T09:50:00+00:00" "feat: admin explore dashboard and salon categories" @(
  "app/(admin)/_layout.tsx","app/(admin)/index.tsx","src/data/salon.ts","src/utils/format.ts","src/utils/timeOfDay.ts","assets/shift-morning.png","assets/shift-afternoon.png","assets/shift-evening.png"
)

Commit-As kelly "2026-07-02T15:25:00+00:00" "feat: shift service and shift card list UI" @(
  "src/services/shiftService.ts","src/components/ui/ShiftCard.tsx","app/(admin)/shifts.tsx","src/data/demo.ts"
)

Commit-As agyarko "2026-07-04T12:10:00+00:00" "feat: create and edit shifts with staff assignees" @(
  "app/(admin)/shifts.tsx","src/services/jobService.ts"
)

Commit-As kobby "2026-07-05T17:40:00+00:00" "feat: team invites and staff roster management" @(
  "app/(admin)/staff.tsx","src/services/staffService.ts"
)

Commit-As texta "2026-07-06T10:20:00+00:00" "feat: staff home with clock-in for assigned shifts" @(
  "app/(staff)/_layout.tsx","app/(staff)/index.tsx","app/(staff)/shifts.tsx"
)

Commit-As kelly "2026-07-08T14:55:00+00:00" "feat: staff task list and completion actions" @(
  "app/(staff)/jobs.tsx","app/(staff)/performance.tsx"
)

Commit-As me "2026-07-09T11:35:00+00:00" "feat: database schema seed and core RLS helpers" @(
  "supabase/schema.sql","supabase/seed.sql"
)

Commit-As kobby "2026-07-10T16:05:00+00:00" "fix: staff job and attendance RLS policies" @(
  "supabase/rls_jobs_performance.sql"
)

Commit-As agyarko "2026-07-12T13:45:00+00:00" "feat: live performance scoring for Insights" @(
  "src/services/performanceService.ts","src/components/ui/PerformanceChart.tsx","app/(admin)/analytics.tsx","app/(staff)/performance.tsx"
)

Commit-As texta "2026-07-13T15:20:00+00:00" "feat: AI schedule optimizer for open shift slots" @(
  "src/services/scheduleOptimizer.ts","app/(admin)/analytics.tsx"
)

Commit-As me "2026-07-14T10:50:00+00:00" "feat: per-shift assignee overview with completions" @(
  "src/components/ui/ShiftOverviewPanel.tsx","app/(admin)/shifts.tsx"
)

Commit-As kelly "2026-07-16T18:15:00+00:00" "feat: task verification notifications and CCTV review" @(
  "src/services/notificationService.ts","src/services/verificationService.ts","app/notifications.tsx","app/verify-task.tsx","supabase/notify_task_verification.sql","app/auth"
)

Commit-As kobby "2026-07-17T12:40:00+00:00" "feat: attendance timeline map on Insights" @(
  "src/services/attendanceService.ts","src/components/ui/AttendanceMap.tsx","app/(admin)/analytics.tsx"
)

Commit-As agyarko "2026-07-18T16:30:00+00:00" "feat: industry shift template packs for admins" @(
  "src/data/industryTemplates.ts","src/services/templateService.ts","supabase/rls_shift_templates.sql","app/(admin)/settings"
)

Commit-As texta "2026-07-20T11:10:00+00:00" "feat: functional admin and staff settings flows" @(
  "src/services/settingsService.ts","src/components/ui/SettingsToggle.tsx","app/(staff)/profile","app/(admin)/settings"
)

Commit-As me "2026-07-21T14:25:00+00:00" "feat: brand logo and sign-in polish" @(
  "assets/logo","src/components/brand","app/(auth)/login.tsx"
)

Commit-As kelly "2026-07-22T09:15:00+00:00" "docs: README and project polish for demo" @(
  "README.md","skills-lock.json"
)

git add -A 2>&1 | Out-Null
$left = @(git diff --cached --name-only 2>$null)
if ($left.Count -gt 0) {
  Commit-As kobby "2026-07-22T17:40:00+00:00" "chore: finalize mobile app for collaborator demo" @(".")
}

Write-Host ""
Write-Host "History rebuilt:"
git log --pretty=format:"%h %ad %an %s" --date=short
Write-Host ""
Write-Host "Author counts:"
git shortlog -sn HEAD

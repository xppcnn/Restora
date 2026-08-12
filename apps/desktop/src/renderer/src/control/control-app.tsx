import type { AppSnapshot, RestPolicyContract } from '@restora/shared-types'
import {
  Activity,
  Bell,
  CheckCircle2,
  Clock3,
  Coffee,
  Database,
  History,
  Monitor,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Sun,
  XCircle
} from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis
} from 'recharts'

import { Button } from '../components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '../components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '../components/ui/select'
import { Switch } from '../components/ui/switch'
import { cn } from '../lib/utils'
import { formatClock, formatCountdown, formatDuration } from '../lib/format'
import { useAppStore, type ControlView } from '../store/app-store'

const views: Array<{ id: ControlView; label: string; icon: typeof Activity }> = [
  { id: 'today', label: '今日', icon: Activity },
  { id: 'records', label: '休息记录', icon: History },
  { id: 'settings', label: '设置', icon: Settings }
]

export function ControlApp(): ReactNode {
  const snapshot = useAppStore((state) => state.snapshot)
  const setSnapshot = useAppStore((state) => state.setSnapshot)
  const view = useAppStore((state) => state.view)
  const setView = useAppStore((state) => state.setView)
  const theme = snapshot?.settings.theme

  useEffect(() => {
    let active = true
    window.restora.ready()
    void window.restora.getAppSnapshot().then((value) => {
      if (active) setSnapshot(value)
    })
    const unsubscribe = window.restora.onAppSnapshotChanged(setSnapshot)
    return () => {
      active = false
      unsubscribe()
    }
  }, [setSnapshot])

  useEffect(() => {
    if (!theme) return
    const dark =
      theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.classList.toggle('dark', dark)
  }, [theme])

  if (!snapshot) {
    return (
      <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">
        正在启动 Restora...
      </div>
    )
  }

  if (!snapshot.settings.onboardingCompleted) {
    return <Onboarding snapshot={snapshot} />
  }

  return (
    <div className="flex h-screen min-h-[620px] overflow-hidden bg-background">
      <aside className="flex w-[184px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-3 pb-4 pt-12 text-sidebar-foreground">
        <div className="mb-7 flex items-center gap-2.5 px-2">
          <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
            <Coffee className="size-4" aria-hidden="true" />
          </span>
          <strong className="text-[15px] font-semibold">Restora</strong>
        </div>
        <nav className="space-y-1" aria-label="主导航">
          {views.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={cn(
                  'flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm transition-colors',
                  view === item.id
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                    : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {item.label}
              </button>
            )
          })}
        </nav>
        <div className="mt-auto px-2 text-xs text-muted-foreground">
          <div className="mb-1 flex items-center gap-2">
            <span
              className={cn(
                'size-2 rounded-full',
                snapshot.phase === 'paused' ? 'bg-chart-3' : 'bg-chart-2'
              )}
            />
            {phaseLabel(snapshot.phase)}
          </div>
          <div>{snapshot.settings.restPolicy.timingMode === 'smart' ? '智能模式' : '计时模式'}</div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-background/95 px-7 backdrop-blur">
          <div>
            <h1 className="text-[15px] font-semibold">
              {views.find((item) => item.id === view)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {snapshot.phase === 'paused' ? (
              <Button size="sm" onClick={() => void window.restora.resume()}>
                <Play />
                恢复
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={snapshot.phase === 'breaking'}
                onClick={() => void window.restora.pause()}
              >
                <Pause />
                暂停
              </Button>
            )}
            <Button
              size="sm"
              disabled={snapshot.phase === 'breaking' || snapshot.phase === 'paused'}
              onClick={() => void window.restora.startBreak()}
            >
              <Coffee />
              立即休息
            </Button>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1120px] px-7 py-6">
          {view === 'today' && <TodayView snapshot={snapshot} />}
          {view === 'records' && <RecordsView snapshot={snapshot} />}
          {view === 'settings' && <SettingsView snapshot={snapshot} />}
        </div>
      </main>
    </div>
  )
}

function Onboarding({ snapshot }: { snapshot: AppSnapshot }): ReactNode {
  const [policy, setPolicy] = useState(snapshot.settings.restPolicy)
  const [launchAtLogin, setLaunchAtLogin] = useState(snapshot.settings.launchAtLogin)

  const finish = async (): Promise<void> => {
    await window.restora.updateSettings({
      restPolicy: policy,
      launchAtLogin,
      onboardingCompleted: true
    })
  }

  return (
    <main className="min-h-screen bg-background px-8 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-10 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-md bg-primary text-primary-foreground">
            <Coffee className="size-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold">Restora</h1>
            <p className="text-sm text-muted-foreground">设置你的第一个工作与休息周期</p>
          </div>
        </div>

        <div className="space-y-8 border-y py-8">
          <OptionRow title="工作时长">
            <SegmentedNumber
              label="自定义工作时长"
              values={[25, 45, 60]}
              value={policy.workDurationSeconds / 60}
              suffix="分钟"
              onChange={(minutes) => setPolicy({ ...policy, workDurationSeconds: minutes * 60 })}
            />
          </OptionRow>
          <OptionRow title="休息时长">
            <SegmentedNumber
              label="自定义休息时长"
              values={[3, 5, 10]}
              value={policy.breakDurationSeconds / 60}
              suffix="分钟"
              onChange={(minutes) => setPolicy({ ...policy, breakDurationSeconds: minutes * 60 })}
            />
          </OptionRow>
          <OptionRow title="计时方式">
            <div className="grid w-full grid-cols-2 gap-2">
              {(['smart', 'timer'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPolicy({ ...policy, timingMode: mode })}
                  className={cn(
                    'rounded-md border px-4 py-3 text-left text-sm transition-colors',
                    policy.timingMode === mode
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'bg-card'
                  )}
                >
                  <span className="block font-medium">
                    {mode === 'smart' ? '智能模式' : '计时模式'}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {mode === 'smart' ? '按交互活动累计' : '按解锁使用时间累计'}
                  </span>
                </button>
              ))}
            </div>
          </OptionRow>
          <OptionRow title="登录后启动">
            <Switch
              checked={launchAtLogin}
              onCheckedChange={setLaunchAtLogin}
              aria-label="登录后启动"
            />
          </OptionRow>
        </div>

        <div className="mt-8 flex justify-end">
          <Button size="lg" onClick={() => void finish()}>
            开始使用
          </Button>
        </div>
      </div>
    </main>
  )
}

function TodayView({ snapshot }: { snapshot: AppSnapshot }): ReactNode {
  const chartData = useMemo(
    () =>
      snapshot.today.activityBuckets.map((bucket) => ({
        minute: bucket.startMinute,
        activity:
          bucket.interactiveRatio === null ? null : Math.round(bucket.interactiveRatio * 100)
      })),
    [snapshot.today.activityBuckets]
  )

  return (
    <section className="space-y-7">
      <div className="grid grid-cols-4 gap-3">
        <Metric
          label="当前周期"
          value={`${Math.round((snapshot.workProgressMs / Math.max(1, snapshot.settings.restPolicy.workDurationSeconds * 1_000)) * 100)}%`}
          icon={<Activity />}
        />
        <Metric
          label="距离休息"
          value={
            snapshot.phase === 'breaking'
              ? formatCountdown(snapshot.breakRemainingMs ?? 0)
              : formatCountdown(snapshot.workRemainingMs)
          }
          icon={<Clock3 />}
        />
        <Metric
          label="今日使用"
          value={formatDuration(snapshot.today.activeWorkMs)}
          icon={<Monitor />}
        />
        <Metric
          label="完成休息"
          value={`${snapshot.today.completedGuidedBreakCount} 次`}
          icon={<CheckCircle2 />}
        />
      </div>

      <div className="border-t pt-6">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <h2 className="text-base font-semibold">今日使用</h2>
            <p className="mt-1 text-xs text-muted-foreground">15 分钟活动分布</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <i className="size-2 rounded-full bg-chart-1" />
              交互活动
            </span>
            <span>未知区间保持空白</span>
          </div>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="minute"
                type="number"
                domain={[0, 1440]}
                ticks={[0, 240, 480, 720, 960, 1200, 1440]}
                tickFormatter={(minute) => String(Math.floor(Number(minute) / 60)).padStart(2, '0')}
                tickLine={false}
                axisLine={false}
                fontSize={11}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(value) => `${value}%`}
                tickLine={false}
                axisLine={false}
                fontSize={11}
              />
              <ChartTooltip
                formatter={(value) => [`${value}%`, '交互活动']}
                labelFormatter={(minute) =>
                  `${String(Math.floor(Number(minute) / 60)).padStart(2, '0')}:${String(Number(minute) % 60).padStart(2, '0')}`
                }
                contentStyle={{
                  borderRadius: 6,
                  borderColor: 'var(--border)',
                  background: 'var(--popover)',
                  color: 'var(--popover-foreground)'
                }}
              />
              <Area
                type="monotone"
                dataKey="activity"
                stroke="var(--chart-1)"
                strokeWidth={2}
                fill="url(#activityFill)"
                connectNulls={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x border-y py-4">
        <SummaryStat
          label="引导休息"
          value={formatDuration(snapshot.today.completedGuidedRestMs)}
        />
        <SummaryStat label="自然休息" value={formatDuration(snapshot.today.naturalRestMs)} />
        <SummaryStat
          label="提醒未完成"
          value={`${snapshot.today.interruptedPromptedBreakCount + snapshot.today.skippedPromptedBreakCount} 次`}
        />
      </div>
    </section>
  )
}

function RecordsView({ snapshot }: { snapshot: AppSnapshot }): ReactNode {
  return (
    <section>
      <div className="mb-5">
        <h2 className="text-base font-semibold">最近休息</h2>
        <p className="mt-1 text-sm text-muted-foreground">完成、中断、跳过与自然休息分别记录</p>
      </div>
      <div className="overflow-hidden rounded-md border bg-card">
        {snapshot.recentRestRecords.length === 0 ? (
          <div className="grid h-48 place-items-center text-sm text-muted-foreground">
            今天还没有休息记录
          </div>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead className="bg-muted/70 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">时间</th>
                <th className="px-4 py-3 font-medium">结果</th>
                <th className="px-4 py-3 font-medium">来源</th>
                <th className="px-4 py-3 text-right font-medium">时长</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.recentRestRecords.map((record) => (
                <tr key={record.id} className="border-t">
                  <td className="px-4 py-3">{formatClock(record.startedAtMs)}</td>
                  <td className="px-4 py-3">
                    <Outcome outcome={record.outcome} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {record.source === 'user_initiated'
                      ? '主动发起'
                      : record.source === 'prompted'
                        ? '系统提醒'
                        : '自然休息'}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatDuration(record.restDurationMs || record.attemptDurationMs)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}

function SettingsView({ snapshot }: { snapshot: AppSnapshot }): ReactNode {
  const settings = snapshot.settings
  const updatePolicy = (patch: Partial<RestPolicyContract>): void => {
    void window.restora.updateSettings({ restPolicy: { ...settings.restPolicy, ...patch } })
  }

  return (
    <section className="max-w-3xl space-y-9">
      <SettingsSection title="工作与休息">
        <SettingRow label="工作时长">
          <DurationSelect
            label="自定义工作时长"
            value={settings.restPolicy.workDurationSeconds}
            values={[25, 45, 60]}
            onChange={(value) => updatePolicy({ workDurationSeconds: value })}
          />
        </SettingRow>
        <SettingRow label="休息时长">
          <DurationSelect
            label="自定义休息时长"
            value={settings.restPolicy.breakDurationSeconds}
            values={[3, 5, 10]}
            onChange={(value) => updatePolicy({ breakDurationSeconds: value })}
          />
        </SettingRow>
        <SettingRow label="计时方式">
          <Select
            value={settings.restPolicy.timingMode}
            onValueChange={(value: 'smart' | 'timer') => updatePolicy({ timingMode: value })}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="smart">智能模式</SelectItem>
              <SelectItem value="timer">计时模式</SelectItem>
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow label="提醒强度">
          <Select
            value={settings.restPolicy.reminderMode}
            onValueChange={(value: 'normal' | 'strict') => updatePolicy({ reminderMode: value })}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="normal">普通模式</SelectItem>
              <SelectItem value="strict">严格模式</SelectItem>
            </SelectContent>
          </Select>
        </SettingRow>
      </SettingsSection>

      <SettingsSection title="系统">
        <SettingRow label="登录后启动">
          <div className="flex items-center gap-2">
            {settings.launchAtLogin && !snapshot.system.launchAtLoginEnabled && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void window.restora.updateSettings({ launchAtLogin: true })}
              >
                系统已关闭，重新启用
              </Button>
            )}
            <Switch
              checked={settings.launchAtLogin}
              aria-label="登录后启动"
              onCheckedChange={(value) =>
                void window.restora.updateSettings({ launchAtLogin: value })
              }
            />
          </div>
        </SettingRow>
        <SettingRow label="通知">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {notificationLabel(snapshot.system.notificationAuthorization)}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void window.restora.openNotificationSettings()}
            >
              <Bell />
              系统设置
            </Button>
          </div>
        </SettingRow>
        <SettingRow label="外观">
          <div className="flex rounded-md border p-0.5">
            {(
              [
                ['light', Sun],
                ['dark', Moon],
                ['system', Monitor]
              ] as const
            ).map(([theme, Icon]) => (
              <Button
                key={theme}
                variant={settings.theme === theme ? 'secondary' : 'ghost'}
                size="icon-sm"
                title={theme}
                onClick={() => void window.restora.updateSettings({ theme })}
              >
                <Icon />
              </Button>
            ))}
          </div>
        </SettingRow>
      </SettingsSection>

      <SettingsSection title="本地数据">
        <SettingRow label="数据库">
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Database className="size-4" />
            {formatBytes(snapshot.system.databaseSizeBytes)}
          </span>
        </SettingRow>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" onClick={() => void window.restora.clearHistory()}>
            <History />
            清除历史
          </Button>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive">
                <RotateCcw />
                重置应用
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>重置 Restora？</DialogTitle>
                <DialogDescription>
                  历史、设置和登录启动状态都会被清除。系统还会再次确认。
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="destructive"
                  onClick={() => void window.restora.resetApplication()}
                >
                  继续重置
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </SettingsSection>
    </section>
  )
}

function Metric({
  label,
  value,
  icon
}: {
  label: string
  value: string
  icon: ReactNode
}): ReactNode {
  return (
    <div className="rounded-md border bg-card p-4">
      <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span className="[&_svg]:size-4">{icon}</span>
      </div>
      <div className="truncate text-xl font-semibold tabular-nums">{value}</div>
    </div>
  )
}

function SummaryStat({ label, value }: { label: string; value: string }): ReactNode {
  return (
    <div className="px-5 first:pl-0">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-base font-medium">{value}</div>
    </div>
  )
}

function OptionRow({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <div className="grid grid-cols-[160px_1fr] items-start gap-6">
      <div className="pt-2 text-sm font-medium">{title}</div>
      <div>{children}</div>
    </div>
  )
}

function SegmentedNumber({
  label,
  values,
  value,
  suffix,
  onChange
}: {
  label: string
  values: number[]
  value: number
  suffix: string
  onChange(value: number): void
}): ReactNode {
  return (
    <div className="flex flex-wrap gap-2">
      {values.map((item) => (
        <Button
          key={item}
          type="button"
          variant={value === item ? 'default' : 'outline'}
          onClick={() => onChange(item)}
        >
          {item} {suffix}
        </Button>
      ))}
      <label className="flex h-9 items-center gap-2 rounded-md border bg-card px-3 text-sm">
        <span className="text-muted-foreground">自定义</span>
        <input
          aria-label={label}
          type="number"
          min={1}
          max={1440}
          value={value}
          onChange={(event) => {
            const next = Number(event.target.value)
            if (Number.isInteger(next) && next > 0 && next <= 1440) onChange(next)
          }}
          className="w-14 bg-transparent text-right tabular-nums outline-none"
        />
        <span>{suffix}</span>
      </label>
    </div>
  )
}

function SettingsSection({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      <div className="divide-y border-y">{children}</div>
    </div>
  )
}

function SettingRow({ label, children }: { label: string; children: ReactNode }): ReactNode {
  return (
    <div className="flex min-h-14 items-center justify-between gap-6 py-2">
      <span className="text-sm">{label}</span>
      <div>{children}</div>
    </div>
  )
}

function DurationSelect({
  label,
  value,
  values,
  onChange
}: {
  label: string
  value: number
  values: number[]
  onChange(value: number): void
}): ReactNode {
  const minutes = value / 60
  const presetValue = values.includes(minutes) ? String(minutes) : 'custom'
  return (
    <div className="flex items-center gap-2">
      <Select
        value={presetValue}
        onValueChange={(next) => {
          if (next !== 'custom') onChange(Number(next) * 60)
        }}
      >
        <SelectTrigger className="w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {values.map((presetMinutes) => (
            <SelectItem key={presetMinutes} value={String(presetMinutes)}>
              {presetMinutes} 分钟
            </SelectItem>
          ))}
          <SelectItem value="custom">自定义</SelectItem>
        </SelectContent>
      </Select>
      <label className="flex h-9 items-center gap-1 rounded-md border bg-background px-2 text-sm">
        <input
          aria-label={label}
          type="number"
          min={1}
          max={1440}
          value={minutes}
          onChange={(event) => {
            const next = Number(event.target.value)
            if (Number.isInteger(next) && next > 0 && next <= 1440) onChange(next * 60)
          }}
          className="w-14 bg-transparent text-right tabular-nums outline-none"
        />
        <span className="text-muted-foreground">分钟</span>
      </label>
    </div>
  )
}

function Outcome({
  outcome
}: {
  outcome: AppSnapshot['recentRestRecords'][number]['outcome']
}): ReactNode {
  const styles =
    outcome === 'completed' || outcome === 'natural'
      ? 'text-chart-2'
      : outcome === 'interrupted'
        ? 'text-chart-3'
        : 'text-chart-4'
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-medium', styles)}>
      {outcome === 'completed' || outcome === 'natural' ? (
        <CheckCircle2 className="size-4" />
      ) : (
        <XCircle className="size-4" />
      )}
      {outcome === 'completed'
        ? '已完成'
        : outcome === 'natural'
          ? '自然休息'
          : outcome === 'interrupted'
            ? '已中断'
            : '已跳过'}
    </span>
  )
}

function phaseLabel(phase: AppSnapshot['phase']): string {
  return {
    idle: '空闲',
    working: '工作中',
    break_required: '等待休息',
    breaking: '休息中',
    paused: '已暂停'
  }[phase]
}

function notificationLabel(value: AppSnapshot['system']['notificationAuthorization']): string {
  return { unknown: '由系统管理', granted: '已允许', denied: '已拒绝', unavailable: '不可用' }[
    value
  ]
}

function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${(value / 1024 / 1024).toFixed(1)} MB`
}

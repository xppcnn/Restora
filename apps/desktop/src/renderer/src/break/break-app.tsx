import type { AppSnapshot } from '@restora/shared-types'
import { Eye, Leaf, Move, SkipForward } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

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
import { formatCountdown } from '../lib/format'

const guidance = [
  { icon: Eye, title: '看向远处', detail: '让视线离开屏幕，放松眼睛' },
  { icon: Move, title: '活动肩颈', detail: '缓慢转动肩膀，舒展背部' },
  { icon: Leaf, title: '自然呼吸', detail: '放松下颌，做几次缓慢呼吸' }
]

export function BreakApp(): ReactNode {
  const [snapshot, setSnapshot] = useState<AppSnapshot>()

  useEffect(() => {
    let active = true
    window.restoraBreak.ready()
    void window.restoraBreak.getAppSnapshot().then((value) => {
      if (active) setSnapshot(value)
    })
    const unsubscribe = window.restoraBreak.onAppSnapshotChanged(setSnapshot)
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  if (!snapshot || snapshot.phase !== 'breaking') {
    return (
      <main className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
        正在结束休息...
      </main>
    )
  }

  const guide =
    guidance[Math.floor((snapshot.breakDurationMs ?? 0) / 60_000) % guidance.length] ?? guidance[0]!
  const GuideIcon = guide.icon

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[var(--background)] px-8 text-foreground">
      <div className="absolute inset-x-0 top-0 h-1 bg-border">
        <div
          className="h-full bg-primary transition-[width] duration-1000 ease-linear"
          style={{
            width: `${Math.max(0, Math.min(100, (((snapshot.breakDurationMs ?? 1) - (snapshot.breakRemainingMs ?? 0)) / (snapshot.breakDurationMs ?? 1)) * 100))}%`
          }}
        />
      </div>

      <section className="w-full max-w-xl text-center">
        <div className="mx-auto mb-7 grid size-20 place-items-center rounded-full border border-primary/25 bg-accent text-primary">
          <GuideIcon className="size-9 break-breathe" strokeWidth={1.6} />
        </div>
        <p className="mb-2 text-sm font-medium text-primary">{guide.title}</p>
        <h1 className="text-3xl font-semibold">该休息一下了</h1>
        <div className="my-8 font-mono text-6xl font-medium tabular-nums tracking-normal">
          {formatCountdown(snapshot.breakRemainingMs ?? 0)}
        </div>
        <p className="text-base text-muted-foreground">{guide.detail}</p>

        <div className="mt-12 flex justify-center">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" className="text-muted-foreground">
                <SkipForward />
                跳过本次休息
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>跳过本次休息？</DialogTitle>
                <DialogDescription>
                  这次休息会记录为已跳过，并立即开始下一个工作周期。
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="destructive" onClick={() => void window.restoraBreak.skipBreak()}>
                  确认跳过
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </section>

      <style>{`
        @keyframes break-breathe {
          0%, 100% { transform: scale(0.96); opacity: 0.8; }
          50% { transform: scale(1.06); opacity: 1; }
        }
        .break-breathe { animation: break-breathe 4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .break-breathe { animation: none; }
        }
      `}</style>
    </main>
  )
}

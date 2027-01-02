/** 用服务器开始、结束时间计算派遣进度，避免界面写死百分比。 */

export function elapsedRatio(startedAt: number | undefined, endsAt: number, clock: number, ready?: boolean) {
  if (ready || clock >= endsAt) return 1
  const start = Number(startedAt)
  const end = Number(endsAt)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0
  return Math.min(1, Math.max(0, (clock - start) / (end - start)))
}

export function progressWidth(startedAt: number | undefined, endsAt: number, clock: number, ready?: boolean) {
  return `${Math.round(elapsedRatio(startedAt, endsAt, clock, ready) * 100)}%`
}

export function jobStartedAt(
  job: { startedAt?: number; endsAt: number; durationId?: string },
  durations?: { id: string; ms?: number }[],
) {
  if (job.startedAt != null && Number.isFinite(Number(job.startedAt))) return Number(job.startedAt)
  const span = durations?.find((item) => item.id === job.durationId)?.ms
  if (span && span > 0) return job.endsAt - span
  return undefined
}

export function petCanScout(
  pet: { busy?: boolean; work?: string; templateId?: string },
  pets?: { id: string; work?: string; dispatch?: { explore?: number } }[],
) {
  if (pet.busy) return false
  if ((pet.work ?? '').includes('探索')) return true
  const def = pets?.find((item) => item.id === pet.templateId)
  return Number(def?.dispatch?.explore) > 0 || Boolean(def?.work?.includes('探索'))
}

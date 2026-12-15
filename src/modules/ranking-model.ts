import type { TrainingSession } from '../data/model.ts'
import { scoreReactions, type Difficulty } from './reaction-model.ts'
import type { SchulteSize } from './schulte-engine.ts'

export interface GoRankingConfig {
  difficulty: Difficulty
  trials: number
  yellow: boolean
}

export type RankingGroup =
  | { module: 'tablice-schultego'; size: SchulteSize }
  | ({ module: 'go-no-go' } & GoRankingConfig)

type EntryBase = { id: string; completedAt: number; timeMs: number }
export type RankingEntry = EntryBase & ({ errors: number } | { accuracy: number })
export interface RankingBucket { key: string; group: RankingGroup; entries: RankingEntry[] }
export interface RankingPlacement { position: number; newRecord: boolean }
export type MedalPlace = 1 | 2 | 3

export function rankingKey(group: RankingGroup) {
  return group.module === 'tablice-schultego'
    ? `schulte:${group.size}`
    : `go:v1:${group.difficulty}:${group.trials}:${Number(group.yellow)}`
}

export function medalPlace(placement: RankingPlacement | undefined): MedalPlace | undefined {
  const position = placement?.position
  return position === 1 || position === 2 || position === 3 ? position : undefined
}

export function rankCandidate(session: TrainingSession): { group: RankingGroup; entry: RankingEntry } | undefined {
  const { id, completedAt } = session
  if (session.module === 'tablice-schultego' && session.schulte) {
    const { size, errors } = session.schulte
    if (!Number.isFinite(session.elapsedMs) || session.elapsedMs < 0 || !Number.isInteger(errors) || errors < 0) return
    return {
      group: { module: session.module, size },
      entry: { id, completedAt, timeMs: Math.round(session.elapsedMs / 10) * 10, errors },
    }
  }
  if (session.module !== 'go-no-go' || session.reaction?.mode !== 'go-no-go' || !session.goRanking) return
  const score = scoreReactions(session.reaction)
  if (score.mode !== 'screen' || score.completed !== session.goRanking.trials || score.go < 5
    || score.accuracy === undefined || score.accuracy < 0.9
    || score.averageMs === undefined || !Number.isFinite(score.averageMs) || score.averageMs < 0) return
  return {
    group: { ...session.goRanking, module: session.module },
    entry: { id, completedAt, timeMs: Math.round(score.averageMs * 100) / 100, accuracy: score.accuracy },
  }
}

function tieScore(entry: RankingEntry) {
  return 'errors' in entry ? entry.errors : -entry.accuracy
}

export function compareRankingEntries(left: RankingEntry, right: RankingEntry) {
  return left.timeMs - right.timeMs || tieScore(left) - tieScore(right)
}

export function insertRankingEntry(entries: RankingEntry[], entry: RankingEntry) {
  if (entries.some((previous) => previous.id === entry.id)) return
  const firstSlower = entries.findIndex((previous) => compareRankingEntries(entry, previous) < 0)
  const index = firstSlower < 0 ? entries.length : firstSlower
  if (index >= 10) return

  const ranked = [...entries]
  ranked.splice(index, 0, entry)
  return {
    entries: ranked.slice(0, 10),
    placement: { position: index + 1, newRecord: index === 0 && entries.length > 0 },
  }
}

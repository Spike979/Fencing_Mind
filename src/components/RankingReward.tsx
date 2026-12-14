import { Medal } from 'lucide-react'
import type { MovementAudio } from '../modules/movement-audio'
import { medalPlace, type MedalPlace, type RankingPlacement } from '../modules/ranking-model'
import './rankings.css'

const cues = { 1: 'rank-first', 2: 'rank-second', 3: 'rank-third' } as const
const medals = { 1: 'Złoty medal', 2: 'Srebrny medal', 3: 'Brązowy medal' } as const

export function playRankingReward(audio: MovementAudio | undefined, place: MedalPlace | undefined) {
  if (place) audio?.play([cues[place]])
}

export function RankingReward({ placement }: { placement?: RankingPlacement }) {
  if (!placement) return null
  const place = medalPlace(placement)
  if (!place) return <p className="ranking-qualification" role="status">{placement.position}. miejsce w TOP 10</p>

  return (
    <div className="ranking-reward" data-medal={place} role="status">
      <span className="ranking-medal"><Medal size={31} strokeWidth={1.7} aria-hidden="true" /></span>
      <span>
        <strong>{medals[place]} · {place}. miejsce</strong>
        {placement.newRecord && <small>Nowy rekord!</small>}
      </span>
    </div>
  )
}

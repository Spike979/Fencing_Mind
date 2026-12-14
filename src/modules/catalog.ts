import { Focus, Footprints, Grid3X3, OctagonPause } from 'lucide-react'

export const modules = {
  'go-no-go': {
    title: 'GO / NO-GO',
    description: 'Kontrola reakcji',
    icon: Focus,
    accent: 'blue',
  },
  'reakcje-ruchowe': {
    title: 'Reakcje ruchowe',
    description: 'Praca nóg i broni',
    icon: Footprints,
    accent: 'mint',
  },
  'tablice-schultego': {
    title: 'Tablice Schultego',
    description: 'Koncentracja wzrokowa',
    icon: Grid3X3,
    accent: 'violet',
  },
  'stop-signal': {
    title: 'Stop-Signal',
    description: 'Hamowanie reakcji',
    icon: OctagonPause,
    accent: 'amber',
  },
} as const

export type ModuleId = keyof typeof modules
export const moduleIds = Object.keys(modules) as ModuleId[]

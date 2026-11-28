/** Miroir typé de l'état localStorage `infinity-planner-v1` (format v2). */

export type PlannerSkin = 'rose' | 'bleu'
export type PlannerView = 'parcours' | 'mois' | 'semaine' | 'jour'
export type WeekLayout = 'vertical' | 'horizontal'

export type PlannerProfile = {
  name: string
  skin: PlannerSkin
  verse: boolean
  started: boolean
  weekLayout: WeekLayout
  devise: string
  owner: Record<string, string>
}

export type PlannerState = {
  v: 2
  profile: PlannerProfile
  view: PlannerView
  step: number
  moisTab?: string
  year?: number
  years: Record<string, Record<string, unknown>>
  months: Record<string, Record<string, unknown>>
  weeks: Record<string, Record<string, unknown>>
  days: Record<string, Record<string, unknown>>
}

export const PLANNER_STORAGE_KEY = 'infinity-planner-v1'
export const PLANNER_IMAGES_DB = 'infinity-images'

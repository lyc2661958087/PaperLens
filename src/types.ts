export type Rect = { x: number; y: number; w: number; h: number }
export type Anchor = { page: number; rect?: Rect }
export type Figure = { key: string; page: number; rect: Rect; caption: string; originalCaption?: string; candidate?: boolean }
export type Formula = {
  id: string
  number: string
  label?: string
  title?: string
  latex: string
  description?: string
  refs?: string[]
  anchor?: Anchor
}
export type Definition = { symbol: string; name: string; description: string }
export type Relation = { from: string; to: string; label: string }
export type Note = { id: string; text: string; quote: string; anchor: Anchor }
export type Mark = { id: string; rect: Rect; type: string }
export type Report = { id: string; name: string; date: number; ratio: number; mode: string; png: Blob }
export type Paper = {
  id: string
  title: string
  authors?: string
  source?: string
  file?: Blob
  pages?: number
  openedAt: number
  progress: { page: number; zoom: number; offset?: number }
  figures: Record<string, Figure>
  pins: string[]
  formulas: Formula[]
  definitions: Definition[]
  relations: Relation[]
  notes: Note[]
  reports: Report[]
}
export type Module = 'reader' | 'formula' | 'visual'
export type ImageSource = { name: string; url: string; figure?: Figure }

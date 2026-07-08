export type PageOrientation = 'portrait' | 'landscape'
export type PageSize = 'A4'
export type LayerRole =
  | 'background'
  | 'recipientName'
  | 'body'
  | 'issuer'
  | 'schoolName'
  | 'teacherName'
  | 'freeText'

export interface PageSettings {
  size: PageSize
  orientation: PageOrientation
  dpi: number
  widthMm: number
  heightMm: number
  pixelWidth: number
  pixelHeight: number
}

export interface BaseLayer {
  id: string
  role: LayerRole
  label: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  zIndex: number
}

export interface ImageLayer extends BaseLayer {
  type: 'image'
  src: string
  fileName: string
  crop: {
    x: number
    y: number
    width: number
    height: number
  }
  adjustments: {
    brightness: number
    contrast: number
  }
}

export interface TextLayer extends BaseLayer {
  type: 'text'
  bind?: 'name'
  text: string
  template?: string
  font: string
  fontSize: number
  align: 'left' | 'center' | 'right'
}

export type CertificateLayer = ImageLayer | TextLayer

export interface RosterData {
  fileName: string
  columns: string[]
  rows: Record<string, string>[]
  nameColumn: string
}

export const A4_DPI = 300

export const A4_SIZE_MM = {
  portrait: {
    width: 210,
    height: 297,
  },
  landscape: {
    width: 297,
    height: 210,
  },
} as const satisfies Record<PageOrientation, { width: number; height: number }>

export function mmToPixels(mm: number, dpi = A4_DPI) {
  return Math.round((mm / 25.4) * dpi)
}

export function getPageSettings(orientation: PageOrientation): PageSettings {
  const size = A4_SIZE_MM[orientation]

  return {
    size: 'A4',
    orientation,
    dpi: A4_DPI,
    widthMm: size.width,
    heightMm: size.height,
    pixelWidth: mmToPixels(size.width),
    pixelHeight: mmToPixels(size.height),
  }
}

export function createDefaultLayers(page: PageSettings): CertificateLayer[] {
  const pageWidth = page.widthMm
  const pageHeight = page.heightMm

  return [
    {
      id: 'text-title',
      type: 'text',
      role: 'body',
      label: '表題',
      x: pageWidth * 0.35,
      y: pageHeight * 0.13,
      width: pageWidth * 0.3,
      height: pageHeight * 0.1,
      rotation: 0,
      zIndex: 10,
      font: 'Yu Mincho',
      fontSize: 34,
      align: 'center',
      text: '表彰状',
    },
    {
      id: 'text-name',
      type: 'text',
      role: 'recipientName',
      label: '氏名欄',
      x: pageWidth * 0.27,
      y: pageHeight * 0.34,
      width: pageWidth * 0.46,
      height: pageHeight * 0.12,
      rotation: 0,
      zIndex: 20,
      font: 'Yu Mincho',
      fontSize: 28,
      align: 'center',
      bind: 'name',
      template: '{{name}}　さん',
      text: '{{name}}　さん',
    },
    {
      id: 'text-body',
      type: 'text',
      role: 'body',
      label: '本文',
      x: pageWidth * 0.2,
      y: pageHeight * 0.52,
      width: pageWidth * 0.6,
      height: pageHeight * 0.16,
      rotation: 0,
      zIndex: 30,
      font: 'Yu Mincho',
      fontSize: 13,
      align: 'center',
      text: 'あなたは日々の学習と生活に真剣に取り組み\n友だちと協力しながら立派な成果をおさめました\nよってここにその努力をたたえ表彰します',
    },
    {
      id: 'text-school',
      type: 'text',
      role: 'schoolName',
      label: '学校名',
      x: pageWidth * 0.63,
      y: pageHeight * 0.77,
      width: pageWidth * 0.25,
      height: pageHeight * 0.05,
      rotation: 0,
      zIndex: 40,
      font: 'Yu Mincho',
      fontSize: 14,
      align: 'left',
      text: '〇〇小学校',
    },
    {
      id: 'text-teacher',
      type: 'text',
      role: 'teacherName',
      label: '担任名',
      x: pageWidth * 0.63,
      y: pageHeight * 0.83,
      width: pageWidth * 0.25,
      height: pageHeight * 0.05,
      rotation: 0,
      zIndex: 50,
      font: 'Yu Mincho',
      fontSize: 14,
      align: 'left',
      text: '担任　〇〇　〇〇',
    },
  ]
}

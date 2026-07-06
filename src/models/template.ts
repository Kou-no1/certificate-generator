export type PageOrientation = 'portrait' | 'landscape'
export type PageSize = 'A4'
export type LayerType = 'image' | 'text'
export type LayerRole = 'background' | 'recipientName' | 'body' | 'issuer' | 'guide'

export interface PageSettings {
  size: PageSize
  orientation: PageOrientation
  dpi: number
  widthMm: number
  heightMm: number
  pixelWidth: number
  pixelHeight: number
}

interface BaseLayer {
  id: string
  type: LayerType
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
  crop: {
    x: number
    y: number
    width: number
    height: number
  }
  adjustments: {
    brightness: number
    contrast: number
    saturation: number
  }
}

export interface TextLayer extends BaseLayer {
  type: 'text'
  bind?: string
  text?: string
  template?: string
  font: string
  fontSize: number
  align: 'left' | 'center' | 'right'
}

export type CertificateLayer = ImageLayer | TextLayer

export interface CertificateTemplate {
  page: PageSettings
  layers: CertificateLayer[]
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

export function createDefaultTemplate(orientation: PageOrientation): CertificateTemplate {
  const page = getPageSettings(orientation)
  const pageWidth = page.widthMm
  const pageHeight = page.heightMm

  return {
    page,
    layers: [
      {
        id: 'guide-background',
        type: 'image',
        role: 'guide',
        label: '背景ガイド',
        src: '',
        x: 0,
        y: 0,
        width: pageWidth,
        height: pageHeight,
        rotation: 0,
        zIndex: 0,
        crop: { x: 0, y: 0, width: 100, height: 100 },
        adjustments: { brightness: 0, contrast: 0, saturation: 0 },
      },
      {
        id: 'text-title',
        type: 'text',
        role: 'body',
        label: '表題',
        x: pageWidth * 0.34,
        y: pageHeight * 0.14,
        width: pageWidth * 0.32,
        height: pageHeight * 0.09,
        rotation: 0,
        zIndex: 1,
        font: 'Noto Serif JP',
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
        height: pageHeight * 0.11,
        rotation: 0,
        zIndex: 2,
        font: 'Noto Serif JP',
        fontSize: 28,
        align: 'center',
        bind: 'name',
        template: '{{name}}　様',
      },
      {
        id: 'text-issuer',
        type: 'text',
        role: 'issuer',
        label: '学校名・担任名',
        x: pageWidth * 0.62,
        y: pageHeight * 0.78,
        width: pageWidth * 0.27,
        height: pageHeight * 0.1,
        rotation: 0,
        zIndex: 3,
        font: 'Noto Serif JP',
        fontSize: 14,
        align: 'left',
        text: '〇〇小学校\n担任　〇〇　〇〇',
      },
    ],
  }
}

import { useEffect, useRef } from 'react'
import type { PageSettings } from '../../models/template'

interface CertificateCanvasProps {
  page: PageSettings
  previewScale: number
}

function drawRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath()
  context.moveTo(x + radius, y)
  context.lineTo(x + width - radius, y)
  context.quadraticCurveTo(x + width, y, x + width, y + radius)
  context.lineTo(x + width, y + height - radius)
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  context.lineTo(x + radius, y + height)
  context.quadraticCurveTo(x, y + height, x, y + height - radius)
  context.lineTo(x, y + radius)
  context.quadraticCurveTo(x, y, x + radius, y)
  context.closePath()
}

function drawGuide(canvas: HTMLCanvasElement, page: PageSettings) {
  const context = canvas.getContext('2d')

  if (!context) {
    return
  }

  const width = page.pixelWidth
  const height = page.pixelHeight
  const shortSide = Math.min(width, height)
  const outerMargin = Math.round(shortSide * 0.052)
  const innerMargin = Math.round(shortSide * 0.077)
  const titleSize = Math.round(shortSide * 0.074)
  const bodySize = Math.round(shortSide * 0.027)
  const smallSize = Math.round(shortSide * 0.021)

  context.clearRect(0, 0, width, height)
  context.fillStyle = '#fffdf7'
  context.fillRect(0, 0, width, height)

  const gradient = context.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#c79a32')
  gradient.addColorStop(0.5, '#e9d88a')
  gradient.addColorStop(1, '#9f7020')

  context.strokeStyle = gradient
  context.lineWidth = Math.max(8, Math.round(shortSide * 0.004))
  drawRoundedRect(
    context,
    outerMargin,
    outerMargin,
    width - outerMargin * 2,
    height - outerMargin * 2,
    Math.round(shortSide * 0.018),
  )
  context.stroke()

  context.strokeStyle = '#d8c47a'
  context.lineWidth = Math.max(3, Math.round(shortSide * 0.002))
  drawRoundedRect(
    context,
    innerMargin,
    innerMargin,
    width - innerMargin * 2,
    height - innerMargin * 2,
    Math.round(shortSide * 0.012),
  )
  context.stroke()

  context.fillStyle = '#2b2620'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.font = `700 ${titleSize}px "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif`
  context.fillText('表彰状', width / 2, height * 0.2)

  const nameBoxWidth = width * (page.orientation === 'landscape' ? 0.42 : 0.58)
  const nameBoxHeight = height * 0.09
  const nameX = width / 2 - nameBoxWidth / 2
  const nameY = height * 0.34

  context.setLineDash([18, 14])
  context.strokeStyle = '#b8a062'
  context.lineWidth = Math.max(2, Math.round(shortSide * 0.0014))
  drawRoundedRect(context, nameX, nameY, nameBoxWidth, nameBoxHeight, 18)
  context.stroke()
  context.setLineDash([])

  context.fillStyle = '#5f574b'
  context.font = `500 ${Math.round(shortSide * 0.036)}px "Yu Gothic", "Noto Sans JP", sans-serif`
  context.fillText('氏名欄', width / 2, nameY + nameBoxHeight / 2)

  context.fillStyle = '#332f2a'
  context.font = `400 ${bodySize}px "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif`
  const bodyLines = ['あなたは日々の学習と生活に真摯に取り組み、', '友だちと協力しながら立派な成果をおさめました。', 'よってここにその努力をたたえ表彰します。']
  const bodyStart = height * 0.52
  const lineGap = bodySize * 1.8
  bodyLines.forEach((line, index) => {
    context.fillText(line, width / 2, bodyStart + lineGap * index)
  })

  context.textAlign = 'left'
  context.font = `400 ${smallSize}px "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif`
  const issuerX = width * (page.orientation === 'landscape' ? 0.64 : 0.52)
  const issuerY = height * 0.78
  context.fillText('令和〇年〇月〇日', issuerX, issuerY)
  context.fillText('〇〇小学校', issuerX, issuerY + smallSize * 1.7)
  context.fillText('担任　〇〇　〇〇', issuerX, issuerY + smallSize * 3.4)

  context.fillStyle = '#f8f2d8'
  context.beginPath()
  context.arc(width * 0.18, height * 0.2, shortSide * 0.038, 0, Math.PI * 2)
  context.fill()
  context.strokeStyle = '#c39a35'
  context.lineWidth = Math.max(3, Math.round(shortSide * 0.002))
  context.stroke()
  context.fillStyle = '#846018'
  context.textAlign = 'center'
  context.font = `600 ${Math.round(shortSide * 0.018)}px "Yu Gothic", "Noto Sans JP", sans-serif`
  context.fillText('校章', width * 0.18, height * 0.2)
}

export function CertificateCanvas({ page, previewScale }: CertificateCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas) {
      return
    }

    canvas.width = page.pixelWidth
    canvas.height = page.pixelHeight
    drawGuide(canvas, page)
  }, [page])

  const displayWidth = Math.round(page.pixelWidth * previewScale)
  const displayHeight = Math.round(page.pixelHeight * previewScale)

  return (
    <section className="preview-panel" aria-label="賞状プレビュー">
      <div className="canvas-ruler canvas-ruler-top" aria-hidden="true">
        <span>{page.widthMm}mm</span>
      </div>
      <div className="canvas-row">
        <div className="canvas-ruler canvas-ruler-side" aria-hidden="true">
          <span>{page.heightMm}mm</span>
        </div>
        <div className="canvas-shell">
          <canvas
            ref={canvasRef}
            className="certificate-canvas"
            style={{ width: displayWidth, height: displayHeight }}
            aria-label={`A4${page.orientation === 'landscape' ? '横' : '縦'}の賞状キャンバス`}
          />
        </div>
      </div>
    </section>
  )
}

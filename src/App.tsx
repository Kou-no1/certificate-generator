import { useMemo, useRef, useState } from 'react'
import './App.css'
import { CertificateCanvas } from './components/Canvas/CertificateCanvas'
import {
  createDefaultLayers,
  getPageSettings,
  type CertificateLayer,
  type ImageLayer,
  type PageOrientation,
  type RosterData,
  type TextLayer,
} from './models/template'

const FONT_OPTIONS = ['Yu Mincho', 'Yu Gothic', 'Noto Serif JP', 'Noto Sans JP', 'serif', 'sans-serif']

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function parseCsv(text: string) {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const next = text[index + 1]

    if (quoted) {
      if (char === '"' && next === '"') {
        cell += '"'
        index += 1
      } else if (char === '"') {
        quoted = false
      } else {
        cell += char
      }
      continue
    }

    if (char === '"') {
      quoted = true
    } else if (char === ',') {
      row.push(cell.trim())
      cell = ''
    } else if (char === '\n') {
      row.push(cell.trim())
      rows.push(row)
      row = []
      cell = ''
    } else if (char !== '\r') {
      cell += char
    }
  }

  row.push(cell.trim())
  rows.push(row)

  return rows.filter((line) => line.some((value) => value.length > 0))
}

function decodeCsv(buffer: ArrayBuffer) {
  const decoders = [
    () => new TextDecoder('utf-8', { fatal: true }).decode(buffer),
    () => new TextDecoder('shift_jis').decode(buffer),
  ]

  for (const decode of decoders) {
    try {
      return decode()
    } catch {
      // Try the next decoder.
    }
  }

  return new TextDecoder().decode(buffer)
}

function tableToRoster(fileName: string, table: string[][]): RosterData {
  const columns = (table[0] ?? []).map((column, index) => column || `列${index + 1}`)
  const rows = table.slice(1).map((line) =>
    Object.fromEntries(columns.map((column, index) => [column, line[index] ?? ''])),
  )
  const guessedColumn = columns.find((column) => /氏名|名前|name/i.test(column)) ?? columns[0] ?? ''

  return {
    fileName,
    columns,
    rows,
    nameColumn: guessedColumn,
  }
}

async function readRosterFile(file: File): Promise<RosterData> {
  const buffer = await file.arrayBuffer()
  const lowerName = file.name.toLowerCase()

  if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    const sheetJsUrl = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs'
    const xlsx = (await import(
      /* @vite-ignore */ sheetJsUrl
    )) as {
      read: (data: ArrayBuffer, options: { type: 'array' }) => {
        SheetNames: string[]
        Sheets: Record<string, unknown>
      }
      utils: {
        sheet_to_json: (sheet: unknown, options: { header: 1; defval: string }) => string[][]
      }
    }
    const workbook = xlsx.read(buffer, { type: 'array' })
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
    return tableToRoster(file.name, xlsx.utils.sheet_to_json(firstSheet, { header: 1, defval: '' }))
  }

  return tableToRoster(file.name, parseCsv(decodeCsv(buffer)))
}

function selectedTextLayer(layer: CertificateLayer | undefined): TextLayer | undefined {
  return layer?.type === 'text' ? layer : undefined
}

function selectedImageLayer(layer: CertificateLayer | undefined): ImageLayer | undefined {
  return layer?.type === 'image' ? layer : undefined
}

function App() {
  const [orientation, setOrientation] = useState<PageOrientation>('landscape')
  const page = useMemo(() => getPageSettings(orientation), [orientation])
  const [layers, setLayers] = useState<CertificateLayer[]>(() => createDefaultLayers(getPageSettings('landscape')))
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>('text-name')
  const [previewScale, setPreviewScale] = useState(0.18)
  const [roster, setRoster] = useState<RosterData | null>(null)
  const [rosterIndex, setRosterIndex] = useState(0)
  const [rosterMessage, setRosterMessage] = useState('CSVまたはExcelを読み込むと氏名差し込みが使えます。')
  const imageInputRef = useRef<HTMLInputElement | null>(null)
  const rosterInputRef = useRef<HTMLInputElement | null>(null)

  const selectedLayer = layers.find((layer) => layer.id === selectedLayerId)
  const textLayer = selectedTextLayer(selectedLayer)
  const imageLayer = selectedImageLayer(selectedLayer)
  const names = useMemo(() => {
    if (!roster?.nameColumn) {
      return []
    }

    return roster.rows.map((row) => row[roster.nameColumn]?.trim() ?? '').filter(Boolean)
  }, [roster])
  const duplicateNames = useMemo(() => {
    const counts = new Map<string, number>()
    names.forEach((name) => counts.set(name, (counts.get(name) ?? 0) + 1))
    return [...counts.entries()].filter(([, count]) => count > 1).map(([name]) => name)
  }, [names])
  const previewName = names[rosterIndex] ?? '佐藤　花子'

  const updateLayer = (id: string, patch: Partial<CertificateLayer>) => {
    setLayers((current) =>
      current.map((layer) => (layer.id === id ? ({ ...layer, ...patch } as CertificateLayer) : layer)),
    )
  }

  const updateTextLayer = (id: string, patch: Partial<TextLayer>) => {
    setLayers((current) =>
      current.map((layer) => (layer.id === id && layer.type === 'text' ? { ...layer, ...patch } : layer)),
    )
  }

  const updateImageLayer = (id: string, patch: Partial<ImageLayer>) => {
    setLayers((current) =>
      current.map((layer) => (layer.id === id && layer.type === 'image' ? { ...layer, ...patch } : layer)),
    )
  }

  const changeOrientation = (nextOrientation: PageOrientation) => {
    if (nextOrientation === orientation) {
      return
    }

    const confirmed = window.confirm(
      '用紙の向きを変更します。現在の配置はそのまま残るため、必要に応じて位置を調整してください。',
    )

    if (confirmed) {
      setOrientation(nextOrientation)
    }
  }

  const addTextLayer = () => {
    const id = createId('text')
    const maxZ = Math.max(...layers.map((layer) => layer.zIndex), 0)
    const nextLayer: TextLayer = {
      id,
      type: 'text',
      role: 'freeText',
      label: '追加テキスト',
      x: page.widthMm * 0.35,
      y: page.heightMm * 0.44,
      width: page.widthMm * 0.3,
      height: page.heightMm * 0.08,
      rotation: 0,
      zIndex: maxZ + 10,
      font: 'Yu Mincho',
      fontSize: 16,
      align: 'center',
      text: '追加テキスト',
    }
    setLayers((current) => [...current, nextLayer])
    setSelectedLayerId(id)
  }

  const deleteSelectedLayer = () => {
    if (!selectedLayerId) {
      return
    }

    setLayers((current) => current.filter((layer) => layer.id !== selectedLayerId))
    setSelectedLayerId(null)
  }

  const handleImageUpload = async (fileList: FileList | null) => {
    const file = fileList?.[0]

    if (!file || !/^image\/(jpeg|png)$/.test(file.type)) {
      return
    }

    const src = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = reject
      element.src = src
    })

    const id = createId('image')
    const maxZ = Math.max(...layers.map((layer) => layer.zIndex), 0)
    const aspect = image.naturalWidth / image.naturalHeight
    const width = Math.min(page.widthMm * 0.42, 95)
    const nextLayer: ImageLayer = {
      id,
      type: 'image',
      role: 'background',
      label: file.name,
      fileName: file.name,
      src,
      x: page.widthMm * 0.12,
      y: page.heightMm * 0.2,
      width,
      height: width / aspect,
      rotation: 0,
      zIndex: maxZ + 10,
      crop: { x: 0, y: 0, width: 100, height: 100 },
      adjustments: { brightness: 0, contrast: 0 },
    }

    setLayers((current) => [...current, nextLayer])
    setSelectedLayerId(id)
  }

  const handleRosterUpload = async (fileList: FileList | null) => {
    const file = fileList?.[0]

    if (!file) {
      return
    }

    try {
      const nextRoster = await readRosterFile(file)
      setRoster(nextRoster)
      setRosterIndex(0)
      setRosterMessage(`${nextRoster.fileName} を読み込みました。${nextRoster.rows.length}件の行があります。`)
    } catch (error) {
      setRosterMessage(
        `名簿の読み込みに失敗しました。CSVはUTF-8/Shift_JIS、Excelはxlsx形式を確認してください。${String(error)}`,
      )
    }
  }

  const changeNameColumn = (column: string) => {
    if (!roster) {
      return
    }
    setRoster({ ...roster, nameColumn: column })
    setRosterIndex(0)
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="app-kicker">Certificate Generator</p>
          <h1>賞状ジェネレーター</h1>
        </div>
        <div className="local-badge" aria-label="処理方式">
          <span className="local-badge-dot" aria-hidden="true" />
          ブラウザ内処理
        </div>
      </header>

      <div className="workspace">
        <aside className="side-panel tool-panel" aria-label="ツール">
          <section className="panel-section">
            <div className="panel-heading">
              <p className="section-label">用紙</p>
              <strong>A4</strong>
            </div>
            <div className="segmented-control" role="group" aria-label="用紙の向き">
              <button
                type="button"
                className={orientation === 'portrait' ? 'selected' : ''}
                aria-pressed={orientation === 'portrait'}
                onClick={() => changeOrientation('portrait')}
              >
                <span className="paper-icon portrait" aria-hidden="true" />
                縦
              </button>
              <button
                type="button"
                className={orientation === 'landscape' ? 'selected' : ''}
                aria-pressed={orientation === 'landscape'}
                onClick={() => changeOrientation('landscape')}
              >
                <span className="paper-icon landscape" aria-hidden="true" />
                横
              </button>
            </div>
            <dl className="metric-list">
              <div>
                <dt>サイズ</dt>
                <dd>
                  {page.widthMm} x {page.heightMm}mm
                </dd>
              </div>
              <div>
                <dt>解像度</dt>
                <dd>
                  {page.pixelWidth} x {page.pixelHeight}px
                </dd>
              </div>
            </dl>
          </section>

          <section className="panel-section">
            <p className="section-label">画像</p>
            <input
              ref={imageInputRef}
              className="hidden-input"
              type="file"
              accept="image/png,image/jpeg"
              onChange={(event) => handleImageUpload(event.target.files)}
            />
            <button className="primary-button" type="button" onClick={() => imageInputRef.current?.click()}>
              画像を追加
            </button>
          </section>

          <section className="panel-section">
            <p className="section-label">テキスト</p>
            <div className="button-row">
              <button type="button" onClick={addTextLayer}>
                テキスト追加
              </button>
              <button type="button" onClick={deleteSelectedLayer} disabled={!selectedLayerId}>
                削除
              </button>
            </div>
          </section>

          <section className="panel-section">
            <p className="section-label">名簿</p>
            <input
              ref={rosterInputRef}
              className="hidden-input"
              type="file"
              accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(event) => handleRosterUpload(event.target.files)}
            />
            <button className="primary-button" type="button" onClick={() => rosterInputRef.current?.click()}>
              CSV/Excelを読み込む
            </button>
            <p className="panel-note">{rosterMessage}</p>
            {roster ? (
              <div className="roster-controls">
                <label>
                  氏名列
                  <select value={roster.nameColumn} onChange={(event) => changeNameColumn(event.target.value)}>
                    {roster.columns.map((column) => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="pager">
                  <button type="button" onClick={() => setRosterIndex(Math.max(0, rosterIndex - 1))}>
                    前へ
                  </button>
                  <span>
                    {Math.min(rosterIndex + 1, Math.max(names.length, 1))} / {names.length || 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRosterIndex(Math.min(Math.max(names.length - 1, 0), rosterIndex + 1))}
                  >
                    次へ
                  </button>
                </div>
                <strong className="current-name">{previewName}</strong>
                {duplicateNames.length > 0 ? (
                  <p className="warning-text">重複: {duplicateNames.slice(0, 3).join('、')}</p>
                ) : null}
              </div>
            ) : null}
          </section>

          <section className="panel-section">
            <label className="range-label" htmlFor="preview-scale">
              <span>表示倍率</span>
              <strong>{Math.round(previewScale * 100)}%</strong>
            </label>
            <input
              id="preview-scale"
              type="range"
              min="12"
              max="24"
              value={Math.round(previewScale * 100)}
              onChange={(event) => setPreviewScale(Number(event.target.value) / 100)}
            />
          </section>
        </aside>

        <CertificateCanvas
          layers={layers}
          page={page}
          previewName={previewName}
          previewScale={previewScale}
          selectedLayerId={selectedLayerId}
          onChangeLayer={updateLayer}
          onSelectLayer={setSelectedLayerId}
        />

        <aside className="side-panel property-panel" aria-label="プロパティ">
          <section className="panel-section">
            <div className="panel-heading">
              <p className="section-label">レイヤー</p>
              <strong>{layers.length}</strong>
            </div>
            <ol className="layer-list">
              {[...layers]
                .sort((a, b) => b.zIndex - a.zIndex)
                .map((layer) => (
                  <li key={layer.id} className={selectedLayerId === layer.id ? 'active' : ''}>
                    <button type="button" onClick={() => setSelectedLayerId(layer.id)}>
                      <span className={`layer-dot ${layer.type}`} aria-hidden="true" />
                      <span>
                        <strong>{layer.label}</strong>
                        <small>
                          {Math.round(layer.x)} / {Math.round(layer.y)}mm
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
            </ol>
          </section>

          {selectedLayer ? (
            <section className="panel-section property-form">
              <div className="panel-heading">
                <p className="section-label">選択中</p>
                <strong>{selectedLayer.type === 'image' ? '画像' : 'テキスト'}</strong>
              </div>

              <label>
                ラベル
                <input
                  value={selectedLayer.label}
                  onChange={(event) => updateLayer(selectedLayer.id, { label: event.target.value })}
                />
              </label>

              <div className="field-grid">
                <label>
                  X
                  <input
                    type="number"
                    value={Math.round(selectedLayer.x)}
                    onChange={(event) => updateLayer(selectedLayer.id, { x: Number(event.target.value) })}
                  />
                </label>
                <label>
                  Y
                  <input
                    type="number"
                    value={Math.round(selectedLayer.y)}
                    onChange={(event) => updateLayer(selectedLayer.id, { y: Number(event.target.value) })}
                  />
                </label>
                <label>
                  幅
                  <input
                    type="number"
                    value={Math.round(selectedLayer.width)}
                    onChange={(event) => updateLayer(selectedLayer.id, { width: Number(event.target.value) })}
                  />
                </label>
                <label>
                  高さ
                  <input
                    type="number"
                    value={Math.round(selectedLayer.height)}
                    onChange={(event) => updateLayer(selectedLayer.id, { height: Number(event.target.value) })}
                  />
                </label>
              </div>

              <label>
                回転 {selectedLayer.rotation}°
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={selectedLayer.rotation}
                  onChange={(event) => updateLayer(selectedLayer.id, { rotation: Number(event.target.value) })}
                />
              </label>

              {textLayer ? (
                <>
                  <label>
                    文字
                    <textarea
                      rows={textLayer.bind === 'name' ? 2 : 5}
                      value={textLayer.bind === 'name' ? (textLayer.template ?? textLayer.text) : textLayer.text}
                      onChange={(event) =>
                        updateTextLayer(textLayer.id, {
                          [textLayer.bind === 'name' ? 'template' : 'text']: event.target.value,
                        })
                      }
                    />
                  </label>
                  <label>
                    フォント
                    <select
                      value={textLayer.font}
                      onChange={(event) => updateTextLayer(textLayer.id, { font: event.target.value })}
                    >
                      {FONT_OPTIONS.map((font) => (
                        <option key={font} value={font}>
                          {font}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    サイズ {textLayer.fontSize}px
                    <input
                      type="range"
                      min="8"
                      max="56"
                      value={textLayer.fontSize}
                      onChange={(event) => updateTextLayer(textLayer.id, { fontSize: Number(event.target.value) })}
                    />
                  </label>
                </>
              ) : null}

              {imageLayer ? (
                <>
                  <label>
                    明るさ {imageLayer.adjustments.brightness}
                    <input
                      type="range"
                      min="-60"
                      max="60"
                      value={imageLayer.adjustments.brightness}
                      onChange={(event) =>
                        updateImageLayer(imageLayer.id, {
                          adjustments: { ...imageLayer.adjustments, brightness: Number(event.target.value) },
                        })
                      }
                    />
                  </label>
                  <label>
                    コントラスト {imageLayer.adjustments.contrast}
                    <input
                      type="range"
                      min="-60"
                      max="80"
                      value={imageLayer.adjustments.contrast}
                      onChange={(event) =>
                        updateImageLayer(imageLayer.id, {
                          adjustments: { ...imageLayer.adjustments, contrast: Number(event.target.value) },
                        })
                      }
                    />
                  </label>
                  <div className="field-grid">
                    <label>
                      crop X
                      <input
                        type="number"
                        min="0"
                        max="95"
                        value={imageLayer.crop.x}
                        onChange={(event) =>
                          updateImageLayer(imageLayer.id, {
                            crop: { ...imageLayer.crop, x: Number(event.target.value) },
                          })
                        }
                      />
                    </label>
                    <label>
                      crop Y
                      <input
                        type="number"
                        min="0"
                        max="95"
                        value={imageLayer.crop.y}
                        onChange={(event) =>
                          updateImageLayer(imageLayer.id, {
                            crop: { ...imageLayer.crop, y: Number(event.target.value) },
                          })
                        }
                      />
                    </label>
                    <label>
                      crop W
                      <input
                        type="number"
                        min="5"
                        max="100"
                        value={imageLayer.crop.width}
                        onChange={(event) =>
                          updateImageLayer(imageLayer.id, {
                            crop: { ...imageLayer.crop, width: Number(event.target.value) },
                          })
                        }
                      />
                    </label>
                    <label>
                      crop H
                      <input
                        type="number"
                        min="5"
                        max="100"
                        value={imageLayer.crop.height}
                        onChange={(event) =>
                          updateImageLayer(imageLayer.id, {
                            crop: { ...imageLayer.crop, height: Number(event.target.value) },
                          })
                        }
                      />
                    </label>
                  </div>
                </>
              ) : null}
            </section>
          ) : (
            <section className="panel-section empty-selection">キャンバス上の画像またはテキストを選択してください。</section>
          )}
        </aside>
      </div>
    </main>
  )
}

export default App

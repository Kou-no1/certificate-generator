import { useMemo, useState } from 'react'
import './App.css'
import { CertificateCanvas } from './components/Canvas/CertificateCanvas'
import {
  createDefaultTemplate,
  getPageSettings,
  type PageOrientation,
} from './models/template'

function App() {
  const [orientation, setOrientation] = useState<PageOrientation>('landscape')
  const [previewScale, setPreviewScale] = useState(0.18)
  const page = useMemo(() => getPageSettings(orientation), [orientation])
  const template = useMemo(() => createDefaultTemplate(orientation), [orientation])

  const changeOrientation = (nextOrientation: PageOrientation) => {
    if (nextOrientation === orientation) {
      return
    }

    const confirmed = window.confirm(
      '用紙の向きを変更します。既存レイアウトの位置は次フェーズで再調整が必要になる場合があります。',
    )

    if (confirmed) {
      setOrientation(nextOrientation)
    }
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
        <aside className="side-panel paper-panel" aria-label="用紙設定">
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
          </section>

          <section className="panel-section">
            <div className="metric-grid">
              <div>
                <span>物理サイズ</span>
                <strong>
                  {page.widthMm} x {page.heightMm}mm
                </strong>
              </div>
              <div>
                <span>出力解像度</span>
                <strong>{page.dpi}dpi</strong>
              </div>
              <div>
                <span>ピクセル</span>
                <strong>
                  {page.pixelWidth} x {page.pixelHeight}px
                </strong>
              </div>
            </div>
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

        <CertificateCanvas page={page} previewScale={previewScale} />

        <aside className="side-panel layer-panel" aria-label="ページ構造">
          <section className="panel-section">
            <div className="panel-heading">
              <p className="section-label">ページ</p>
              <strong>{orientation === 'landscape' ? '横向き' : '縦向き'}</strong>
            </div>
            <dl className="page-definition">
              <div>
                <dt>サイズ</dt>
                <dd>{template.page.size}</dd>
              </div>
              <div>
                <dt>基準</dt>
                <dd>300dpi</dd>
              </div>
            </dl>
          </section>

          <section className="panel-section">
            <p className="section-label">既定オブジェクト</p>
            <ol className="layer-list">
              {template.layers.map((layer) => (
                <li key={layer.id}>
                  <span className={`layer-dot ${layer.type}`} aria-hidden="true" />
                  <div>
                    <strong>{layer.label}</strong>
                    <span>
                      {Math.round(layer.x)} / {Math.round(layer.y)}mm
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </main>
  )
}

export default App

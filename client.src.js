/**
 * Client half of dsh-plugin-whale-launch.
 *
 * A frame-wide launch splash registered into `shell.overlay`. It paints the
 * official pixel-whale frame atlas (MIT — see NOTICE.md) on a canvas, then
 * fades out and unmounts. The fill alternates between a dot matrix and code
 * lettering on every launch.
 *
 * This is the readable source; `client.js` is the built artifact with the
 * atlas inlined as a data URL.
 */
window.__ModuleLoader__.load({
  id: 'dsh-plugin-whale-launch',
  factory(require) {
    const React = require('react')
    let createPortal = null
    try {
      createPortal = require('react-dom').createPortal
    } catch {
      // Older hosts may not expose react-dom; fall back to the slot host.
    }

    /** Geometry of assets/breach-atlas.webp. */
    const ATLAS = { width: 192, height: 108, columns: 12, frames: 137 }
    /** Replaced by the build step with the webp data URL. */
    const ATLAS_URL = '__ATLAS_DATA_URL__'
    /** Session flag: the splash already played in this tab. */
    const SEEN_KEY = 'dsh-whale-launch.seen'
    /** Local flag: the fill used by the previous launch. */
    const MODE_KEY = 'dsh-whale-launch.mode'
    const PLAY_MS = 2500
    const HOLD_MS = 80
    const FADE_MS = 360
    const FPS = 24

    /** Code lettering of the second fill; wording follows the official whale. */
    const PHRASES = [
      '// Everything is a plugin', 'ctx.plugin(Agent)', 'await agent.run()',
      'ctx.on("turn/end", next)', 'const tools = ctx.tools', 'await session.append(event)',
      'return next()', 'ctx.effect(() => dispose)', 'const { skills } = ctx',
      'yield tool.result', 'type Context = Harness', 'MCP.connect()',
      'useSession()', 'const workspace = cwd', 'await runtime.start()', '// Creator Mode',
    ]

    function store(kind) {
      try {
        return kind === 'session' ? window.sessionStorage : window.localStorage
      } catch {
        return undefined
      }
    }

    function readFlag(kind, key) {
      try {
        const target = store(kind)
        return target ? target.getItem(key) : null
      } catch {
        return null
      }
    }

    function writeFlag(kind, key, value) {
      try {
        const target = store(kind)
        if (target) target.setItem(key, value)
      } catch {
        // Storage can be denied; the splash then simply replays on reload.
      }
    }

    function reducedMotion() {
      try {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches
      } catch {
        return false
      }
    }

    /** Toggle the fill between launches so the second launch shows code. */
    function nextFill() {
      const fill = readFlag('local', MODE_KEY) === 'dots' ? 'code' : 'dots'
      writeFlag('local', MODE_KEY, fill)
      return fill
    }

    /**
     * Paint one splash on the canvas until it ends, is stopped, or fails.
     * @param {HTMLCanvasElement} canvas - the splash canvas.
     * @param {'dots' | 'code'} fill - which silhouette fill to draw.
     * @param {() => void} onEnd - called once when the playback finishes.
     * @returns {() => void} cancels the playback.
     */
    function startWhale(canvas, fill, onEnd) {
      const context = canvas.getContext('2d')
      if (context === null) {
        onEnd()
        return () => {}
      }

      let stopped = false
      let raf = 0
      let pixels
      let startedAt = -1
      let last = -Infinity
      let sceneW = 0
      let sceneH = 0
      let dpr = 1
      let lettering
      let matte
      let matteContext
      let ink

      const style = getComputedStyle(canvas)
      let inkColor = style.getPropertyValue('--dsw-alias-label-primary').trim() || style.color
      const codeFont = style.getPropertyValue('--ds-font-family-code').trim()
        || 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

      /** Re-sample the theme ink so a mid-boot light/dark flip stays legible. */
      function refreshInk() {
        const current = getComputedStyle(canvas)
        const next = current.getPropertyValue('--dsw-alias-label-primary').trim() || current.color
        if (!next || next === inkColor) return false
        inkColor = next
        return true
      }

      function release() {
        if (raf) cancelAnimationFrame(raf)
        raf = 0
        pixels = void 0
        lettering = matte = matteContext = ink = undefined
      }

      function stop() {
        if (stopped) return
        stopped = true
        release()
      }

      function measure() {
        const rect = canvas.getBoundingClientRect()
        sceneW = Math.max(1, Math.round(rect.width))
        sceneH = Math.max(1, Math.round(rect.height || rect.width * ATLAS.height / ATLAS.width))
        dpr = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = Math.round(sceneW * dpr)
        canvas.height = Math.round(sceneH * dpr)
        context.setTransform(dpr, 0, 0, dpr, 0, 0)
      }

      function readAtlas() {
        const off = document.createElement('canvas')
        off.width = ATLAS.width * ATLAS.columns
        off.height = ATLAS.height * Math.ceil(ATLAS.frames / ATLAS.columns)
        const source = off.getContext('2d')
        if (source === null) return false
        source.drawImage(image, 0, 0)
        try {
          pixels = source.getImageData(0, 0, off.width, off.height).data
        } catch {
          return false
        }
        return true
      }

      function buildLettering() {
        if (fill !== 'code') return
        lettering = document.createElement('canvas')
        lettering.width = canvas.width
        lettering.height = canvas.height
        ink = lettering.getContext('2d')
        if (ink === null) {
          lettering = void 0
          return
        }
        matte = document.createElement('canvas')
        matte.width = ATLAS.width
        matte.height = ATLAS.height
        matteContext = matte.getContext('2d')
        if (matteContext === null) {
          lettering = void 0
          matte = void 0
          return
        }
        ink.setTransform(dpr, 0, 0, dpr, 0, 0)
        ink.fillStyle = inkColor
        const fontPx = Math.max(6, (sceneW / ATLAS.width) * 1.5)
        ink.font = '500 ' + fontPx + 'px ' + codeFont
        ink.textBaseline = 'middle'
        let seed = 0x9e3779b9
        const random = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return seed / 4294967296
        }
        const words = []
        for (let y = fontPx; y < sceneH; y += fontPx * 1.2) {
          for (let x = -random() * fontPx * 10; x < sceneW;) {
            const text = PHRASES[Math.floor(random() * PHRASES.length)]
            const room = ink.measureText(text).width
            words.push({ text, x, y, alpha: 0.65 + random() * 0.35 })
            x += room + fontPx * (0.35 + random() * 0.65)
          }
        }
        for (const word of words) {
          ink.globalAlpha = word.alpha
          ink.fillText(word.text, word.x, word.y)
        }
        ink.globalAlpha = 1
      }

      function paintDots(index, fade) {
        const offsetX = (index % ATLAS.columns) * ATLAS.width
        const offsetY = Math.floor(index / ATLAS.columns) * ATLAS.height
        const stride = ATLAS.width * ATLAS.columns
        const cell = sceneW / ATLAS.width
        context.clearRect(0, 0, sceneW, sceneH)
        context.fillStyle = inkColor
        for (let y = 0; y < ATLAS.height; y += 1) {
          for (let x = 0; x < ATLAS.width; x += 1) {
            const offset = ((offsetY + y) * stride + offsetX + x) * 4
            const opacity = pixels[offset + 1] / 255
            if (opacity < 0.02) continue
            const radius = (pixels[offset] / 255) * cell
            if (radius < 0.05) continue
            context.globalAlpha = Math.min(1, opacity * fade)
            context.beginPath()
            context.arc((x + 0.5) * cell, (y + 0.5) * cell, radius, 0, Math.PI * 2)
            context.fill()
          }
        }
        context.globalAlpha = 1
      }

      function paintCode(index, fade) {
        if (!lettering || !matte || !matteContext) return
        const alpha = matteContext.createImageData(ATLAS.width, ATLAS.height)
        const offsetX = (index % ATLAS.columns) * ATLAS.width
        const offsetY = Math.floor(index / ATLAS.columns) * ATLAS.height
        const stride = ATLAS.width * ATLAS.columns
        for (let y = 0; y < ATLAS.height; y += 1) {
          for (let x = 0; x < ATLAS.width; x += 1) {
            const offset = ((offsetY + y) * stride + offsetX + x) * 4
            alpha.data[(y * ATLAS.width + x) * 4 + 3] = pixels[offset + 1]
          }
        }
        matteContext.putImageData(alpha, 0, 0)
        context.clearRect(0, 0, sceneW, sceneH)
        context.globalAlpha = Math.min(1, fade)
        context.drawImage(lettering, 0, 0, sceneW, sceneH)
        context.globalAlpha = 1
        context.globalCompositeOperation = 'destination-in'
        context.drawImage(matte, 0, 0, sceneW, sceneH)
        context.globalCompositeOperation = 'source-over'
      }

      function tick(now) {
        if (stopped) return
        if (startedAt < 0) startedAt = now
        const progress = Math.min(1, (now - startedAt) / PLAY_MS)
        if (now - last + 0.5 >= 1000 / FPS) {
          const index = Math.min(ATLAS.frames - 1, Math.floor(progress * ATLAS.frames))
          // Fade in only: the layer's own fade-out covers the exit.
          const fade = Math.min(1, progress * 12)
          if (refreshInk() && fill === 'code') buildLettering()
          if (fill === 'code' && lettering && matte) paintCode(index, fade)
          else paintDots(index, fade)
          last = now
        }
        if (progress < 1) raf = requestAnimationFrame(tick)
        else {
          release()
          onEnd()
        }
      }

      const image = new Image()
      image.decoding = 'async'
      image.onload = () => {
        if (stopped) return
        measure()
        if (!readAtlas()) {
          onEnd()
          return
        }
        buildLettering()
        raf = requestAnimationFrame(tick)
      }
      image.onerror = () => {
        if (!stopped) onEnd()
      }
      image.src = ATLAS_URL

      return stop
    }

    /** Whether this page load should show the splash at all. */
    function initialPhase() {
      if (reducedMotion()) return 'off'
      if (readFlag('session', SEEN_KEY) === '1') return 'off'
      return 'playing'
    }

    /**
     * Opaque backdrop for the splash. Deliberately uses the static base palette
     * instead of `--dsw-alias-bg-base`: theming plugins (e.g. the wallpaper
     * engine) are allowed to turn the alias transparent, and a transparent
     * splash lets the workspace/conversation show through the whale and
     * lettering for the whole animation.
     */
    function isDarkTheme() {
      try {
        return Boolean(document.body && document.body.hasAttribute('data-ds-dark-theme'))
      } catch {}
      return false
    }

    function splashBackdrop(dark) {
      return dark
        ? 'var(--dsw-static-neutral-bluish-950, #151517)'
        : 'var(--dsw-static-neutral-bluish-00, #ffffff)'
    }

    /** Frame-wide splash layer; renders nothing once it is over. */
    function Splash() {
      const [phase, setPhase] = React.useState(initialPhase)
      const [shown, setShown] = React.useState(false)
      const [dark, setDark] = React.useState(isDarkTheme)
      const canvasRef = React.useRef(null)
      const ending = React.useRef(false)
      const exitTimer = React.useRef(0)

      React.useEffect(() => () => window.clearTimeout(exitTimer.current), [])

      React.useEffect(() => {
        if (phase === 'off' || typeof MutationObserver === 'undefined') return undefined
        const body = document.body
        if (!body) return undefined
        setDark(isDarkTheme())
        const observer = new MutationObserver(() => setDark(isDarkTheme()))
        observer.observe(body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
        return () => observer.disconnect()
      }, [phase])

      const finish = React.useCallback(() => {
        if (ending.current) return
        ending.current = true
        writeFlag('session', SEEN_KEY, '1')
        setPhase('leaving')
        exitTimer.current = window.setTimeout(() => setPhase('off'), FADE_MS)
      }, [])

      React.useEffect(() => {
        if (phase !== 'playing') return undefined
        const canvas = canvasRef.current
        const fill = nextFill()
        const pending = []
        const stop = canvas
          ? startWhale(canvas, fill, () => pending.push(window.setTimeout(finish, HOLD_MS)))
          : null
        const reveal = requestAnimationFrame(() => setShown(true))
        // Hard stop: a canvas or atlas that never settles must not hold the UI.
        const guard = window.setTimeout(finish, PLAY_MS + HOLD_MS + FADE_MS + 1400)
        const onKey = (event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          finish()
        }
        window.addEventListener('keydown', onKey, true)
        return () => {
          cancelAnimationFrame(reveal)
          window.clearTimeout(guard)
          for (const timer of pending) window.clearTimeout(timer)
          window.removeEventListener('keydown', onKey, true)
          if (stop) stop()
        }
      }, [phase, finish])

      if (phase === 'off') return null
      const leaving = phase === 'leaving'
      const root = React.createElement(
        'div',
        {
          role: 'presentation',
          'data-dsh-whale-launch': '',
          onClick: finish,
          style: {
            position: 'fixed',
            inset: 0,
            zIndex: 2147483000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: splashBackdrop(dark),
            opacity: leaving ? 0 : 1,
            transition: 'opacity ' + FADE_MS + 'ms cubic-bezier(.4, 0, .2, 1)',
            pointerEvents: leaving ? 'none' : 'auto',
            cursor: 'default',
          },
        },
        React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'clamp(16px, 2.6vh, 30px)',
            },
          },
          React.createElement('canvas', {
            ref: canvasRef,
            'aria-hidden': true,
            style: {
              width: 'min(74vw, 780px)',
              aspectRatio: '16 / 9',
              height: 'auto',
              display: 'block',
              color: 'var(--dsw-alias-label-primary, #e9edf4)',
            },
          }),
          React.createElement(
            'div',
            {
              style: {
                fontFamily: 'var(--ds-font-family-code, ui-monospace, monospace)',
                fontSize: 'clamp(10px, 1.3vw, 13px)',
                letterSpacing: '0.42em',
                textIndent: '0.42em',
                color: 'var(--dsw-alias-label-secondary, #9aa3b2)',
                opacity: shown ? 0.8 : 0,
                transition: 'opacity 700ms ease 220ms',
              },
            },
            'DEEPSEEK HARNESS',
          ),
          React.createElement(
            'div',
            {
              'aria-hidden': true,
              style: {
                width: 'clamp(120px, 20vw, 260px)',
                height: 1,
                overflow: 'hidden',
                background: 'var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.25))',
              },
            },
            React.createElement('div', {
              style: {
                width: '100%',
                height: '100%',
                background: 'var(--dsw-alias-label-secondary, #9aa3b2)',
                transformOrigin: 'left center',
                transform: shown ? 'scaleX(1)' : 'scaleX(0)',
                transition: 'transform ' + PLAY_MS + 'ms linear',
              },
            }),
          ),
          // Language-free affordance: the splash can be dismissed, and "ESC" says how.
          React.createElement(
            'div',
            {
              'aria-hidden': true,
              style: {
                fontFamily: 'var(--ds-font-family-code, ui-monospace, monospace)',
                fontSize: 'clamp(9px, 1.1vw, 11px)',
                letterSpacing: '0.22em',
                textIndent: '0.22em',
                lineHeight: '1.4',
                color: 'var(--dsw-alias-label-secondary, #9aa3b2)',
                border: '1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.25))',
                borderRadius: 999,
                padding: '2px 9px 2px 11px',
                opacity: shown ? 0.45 : 0,
                transition: 'opacity 700ms ease 900ms',
              },
            },
            'ESC',
          ),
        ),
      )
      // Render at the document root so the splash is not trapped in the
      // AppFrame overlay's z-index: 20 stacking context: host modals/toasts
      // and wallpaper layers would otherwise paint over the animation.
      if (createPortal && document.body) return createPortal(root, document.body)
      return root
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({
            name: 'shell.overlay',
            id: 'whale-launch',
            order: 60,
          }, Splash))
      },
    }
  },
})

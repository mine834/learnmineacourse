'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import styles from './hangul.module.css'
import { hangulFontVars } from './fonts'

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

const NAV = [
  ['Нүүр', '/'],
  ['TOPIK', '/topik'],
  ['K-Drama', '/k-drama'],
  ['Цахим ном', '/books'],
  ['Үсэг', '/hangul'],
]

const VIEWS = [
  {
    id: 'whole',
    label: 'Бүтэн',
    plate: 'Хавтан I / IV',
    title: 'Бүтэн үе: 한',
    text: 'Гийгүүлэгч ㅎ, эгшиг ㅏ, төгсгөлийн ㄴ нэг дөрвөлжин блокт багтана. Солонгос бичигт үсгүүд ингэж нийлж нэг үе болдог.',
    camera: [6.8, 5.4, 12.4],
    target: [0, 2.3, 0],
  },
  {
    id: 'h',
    label: 'ㅎ',
    plate: 'Хавтан II / IV',
    title: 'ㅎ · 히읗 [h]',
    text: 'Эхний гийгүүлэгч. Хоолойноос гарах сул амьсгал, монгол "х"-ээс илүү зөөлөн сонсогдоно.',
    camera: [-4.4, 5.8, 9.0],
    target: [-0.55, 3.4, 0],
  },
  {
    id: 'a',
    label: 'ㅏ',
    plate: 'Хавтан III / IV',
    title: 'ㅏ · 아 [a]',
    text: 'Босоо эгшиг тул гийгүүлэгчийнхээ баруун талд бичигдэнэ. Монгол "а"-тай бараг адил дуудагдана.',
    camera: [5.2, 5.0, 8.6],
    target: [1.0, 3.4, 0],
  },
  {
    id: 'n',
    label: 'ㄴ',
    plate: 'Хавтан IV / IV',
    title: 'ㄴ · 니은 [n] 받침',
    text: 'Доор суусан төгсгөлийн гийгүүлэгч буюу 받침. Үеийг "н" авиагаар хаана: 하 + ㄴ = 한.',
    camera: [2.2, 2.6, 9.2],
    target: [0.1, 1.5, 0],
  },
]

const JAMO = [
  { key: 'h', glyph: 'ㅎ', name: '히읗', sound: 'h', say: '히읗', offset: [-120, -70] },
  { key: 'a', glyph: 'ㅏ', name: '아', sound: 'a', say: '아', offset: [110, -80] },
  { key: 'n', glyph: 'ㄴ', name: '니은', sound: 'n', say: '니은', offset: [120, 60] },
]

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const clamp01 = v => Math.min(1, Math.max(0, v))
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOutBack = t => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

function speak(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ko-KR'
  u.rate = 0.8
  const voice = synth.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('ko'))
  if (voice) u.voice = voice
  synth.speak(u)
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

async function buildScene(canvas, stateRef, hooks, opts = {}) {
  const THREE = await import('three')
  const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js')
  const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js')

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envTex
  scene.environmentIntensity = 0.75

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
  camera.position.set(...VIEWS[0].camera)

  const controls = new OrbitControls(camera, canvas)
  controls.target.set(...VIEWS[0].target)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enablePan = false
  controls.minDistance = 4.5
  controls.maxDistance = 20
  controls.maxPolarAngle = 1.48
  controls.update()

  /* Lights: one low "window" key and a soft sky fill */
  const key = new THREE.DirectionalLight(0xfff3e2, 2.6)
  key.position.set(-7, 9, 6)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera.left = -7
  key.shadow.camera.right = 7
  key.shadow.camera.top = 7
  key.shadow.camera.bottom = -7
  key.shadow.camera.near = 1
  key.shadow.camera.far = 30
  key.shadow.bias = -0.0004
  key.shadow.radius = 6
  scene.add(key)
  scene.add(new THREE.HemisphereLight(0xe8f1ff, 0xd9c8a8, 0.7))

  /* Ground that only shows shadow */
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.ShadowMaterial({ opacity: 0.18 })
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  /* ---------------- The book ---------------- */
  const disposables = []
  const track = o => (disposables.push(o), o)

  function canvasTexture(w, h, draw) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d'), w, h)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = renderer.capabilities.getMaxAnisotropy()
    return track(t)
  }

  const coverTex = canvasTexture(1024, 720, (g, w, h) => {
    g.fillStyle = '#24467f'
    g.fillRect(0, 0, w, h)
    // cloth grain
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`
      g.fillRect(Math.random() * w, Math.random() * h, 2, 1)
    }
    g.strokeStyle = '#d4b06a'
    g.lineWidth = 4
    g.strokeRect(46, 46, w - 92, h - 92)
    g.lineWidth = 1.5
    g.strokeRect(62, 62, w - 124, h - 124)
    g.fillStyle = '#e2c17d'
    g.textAlign = 'center'
    g.font = 'italic 84px Georgia, serif'
    g.fillText('learnminea', w / 2, h / 2 - 10)
    g.font = '30px Georgia, serif'
    g.fillText('한 국 어  ·  K O R E A N', w / 2, h / 2 + 64)
  })

  const pageTex = canvasTexture(64, 256, (g, w, h) => {
    g.fillStyle = '#f4ecdc'
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 3) {
      g.fillStyle = `rgba(120,95,60,${0.08 + Math.random() * 0.1})`
      g.fillRect(0, y, w, 1)
    }
  })
  pageTex.wrapS = pageTex.wrapT = THREE.RepeatWrapping
  pageTex.repeat.set(6, 1)

  const cloth = track(new THREE.MeshStandardMaterial({ color: 0x24467f, roughness: 0.85 }))
  const coverTop = track(new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.8 }))
  const pages = track(new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.95 }))
  const pagesTop = track(new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.95 }))
  const gold = track(
    new THREE.MeshStandardMaterial({ color: 0xe0b866, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 })
  )

  const book = new THREE.Group()
  const mk = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(track(geo), mat)
    m.position.set(x, y, z)
    m.castShadow = true
    m.receiveShadow = true
    book.add(m)
    return m
  }
  mk(new THREE.BoxGeometry(4.6, 0.1, 3.2), cloth, 0, 0.05, 0)
  mk(new THREE.BoxGeometry(4.4, 0.52, 3.04), [pages, pages, pagesTop, pagesTop, pages, pages], 0.06, 0.36, 0)
  mk(new THREE.BoxGeometry(4.6, 0.1, 3.2), [cloth, cloth, coverTop, cloth, cloth, cloth], 0, 0.67, 0)
  mk(new THREE.BoxGeometry(0.14, 0.72, 3.2), cloth, -2.27, 0.36, 0)
  mk(new THREE.BoxGeometry(0.15, 0.04, 3.21), gold, -2.27, 0.52, 0)
  mk(new THREE.BoxGeometry(0.15, 0.04, 3.21), gold, -2.27, 0.2, 0)
  // a ribbon bookmark
  const ribbon = mk(new THREE.BoxGeometry(0.22, 0.012, 0.9), track(new THREE.MeshStandardMaterial({ color: 0xd2493a, roughness: 0.6 })), 1.3, 0.62, 1.85)
  ribbon.rotation.x = 0.5
  scene.add(book)

  /* The brass socket the syllable stands in */
  const socket = new THREE.Mesh(track(new THREE.BoxGeometry(3.7, 0.16, 1.05)), gold)
  socket.position.set(0.15, 0.8, 0)
  socket.castShadow = true
  socket.receiveShadow = true
  scene.add(socket)

  /* ---------------- The syllable 한 ---------------- */
  function roundedRect(x, y, w, h, r) {
    const s = new THREE.Shape()
    s.moveTo(x + r, y)
    s.lineTo(x + w - r, y)
    s.quadraticCurveTo(x + w, y, x + w, y + r)
    s.lineTo(x + w, y + h - r)
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    s.lineTo(x + r, y + h)
    s.quadraticCurveTo(x, y + h, x, y + h - r)
    s.lineTo(x, y + r)
    s.quadraticCurveTo(x, y, x + r, y)
    return s
  }
  function ring(cx, cy, ro, ri) {
    const s = new THREE.Shape()
    s.absarc(cx, cy, ro, 0, Math.PI * 2, false)
    const hole = new THREE.Path()
    hole.absarc(cx, cy, ri, 0, Math.PI * 2, true)
    s.holes.push(hole)
    return s
  }

  const shapes = {
    h: [
      roundedRect(-0.98, 1.78, 0.56, 0.2, 0.06),
      roundedRect(-1.45, 1.38, 1.5, 0.22, 0.07),
      ring(-0.7, 0.72, 0.5, 0.29),
    ],
    a: [roundedRect(0.48, 0.2, 0.24, 1.9, 0.08), roundedRect(0.62, 1.0, 0.62, 0.22, 0.07)],
    n: [roundedRect(-1.42, -1.42, 0.24, 1.15, 0.08), roundedRect(-1.42, -1.62, 2.72, 0.24, 0.08)],
  }

  const extrude = {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.045,
    bevelSegments: 5,
    curveSegments: 40,
  }

  const consonant = { color: 0x2f7ff5, emissive: 0x2f7ff5 }
  const vowel = { color: 0xff7657, emissive: 0xff7657 }

  const block = new THREE.Group()
  block.position.set(0.15, 2.55, 0)
  scene.add(block)

  const jamo = {}
  for (const id of ['h', 'a', 'n']) {
    const geo = track(new THREE.ExtrudeGeometry(shapes[id], extrude))
    geo.computeBoundingBox()
    const center = new THREE.Vector3()
    geo.boundingBox.getCenter(center)
    geo.translate(-center.x, -center.y, -center.z)
    const tone = id === 'a' ? vowel : consonant
    const mat = track(
      new THREE.MeshPhysicalMaterial({
        color: tone.color,
        emissive: tone.emissive,
        emissiveIntensity: 0,
        roughness: 0.32,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
      })
    )
    const mesh = new THREE.Mesh(geo, mat)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.position.copy(center)
    block.add(mesh)
    jamo[id] = { mesh, mat, home: center.clone() }
  }

  const apartOffset = {
    h: new THREE.Vector3(-0.95, 0.5, 0.6),
    a: new THREE.Vector3(1.0, 0.4, 0.4),
    n: new THREE.Vector3(0.05, -0.12, 1.25),
  }
  const apartSpin = { h: -0.35, a: 0.4, n: 0.25 }

  /* Sound ring that spreads over the socket when the syllable is said */
  const waveMat = track(
    new THREE.MeshBasicMaterial({ color: 0x2f7ff5, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  )
  const wave = new THREE.Mesh(track(new THREE.RingGeometry(0.96, 1, 96)), waveMat)
  wave.rotation.x = -Math.PI / 2
  wave.position.set(0.15, 0.89, 0)
  scene.add(wave)

  /* ---------------- Camera tweening ---------------- */
  let tween = null
  function flyTo(view) {
    tween = {
      t0: performance.now(),
      dur: 1300,
      fromPos: camera.position.clone(),
      fromTgt: controls.target.clone(),
      toPos: new THREE.Vector3(...view.camera),
      toTgt: new THREE.Vector3(...view.target),
    }
  }
  controls.addEventListener('start', () => {
    tween = null
  })

  /* Keyboard: arrows turn, + and - zoom */
  const sph = new THREE.Spherical()
  const tmp = new THREE.Vector3()
  function onKey(e) {
    let dTheta = 0
    let dPhi = 0
    let zoom = 1
    if (e.key === 'ArrowLeft') dTheta = -0.12
    else if (e.key === 'ArrowRight') dTheta = 0.12
    else if (e.key === 'ArrowUp') dPhi = -0.08
    else if (e.key === 'ArrowDown') dPhi = 0.08
    else if (e.key === '+' || e.key === '=') zoom = 0.9
    else if (e.key === '-' || e.key === '_') zoom = 1.1
    else return
    e.preventDefault()
    tween = null
    tmp.copy(camera.position).sub(controls.target)
    sph.setFromVector3(tmp)
    sph.theta += dTheta
    sph.phi = Math.min(controls.maxPolarAngle, Math.max(0.15, sph.phi + dPhi))
    sph.radius = Math.min(controls.maxDistance, Math.max(controls.minDistance, sph.radius * zoom))
    tmp.setFromSpherical(sph)
    camera.position.copy(controls.target).add(tmp)
  }
  canvas.addEventListener('keydown', onKey)

  /* ---------------- Resize ---------------- */
  function resize() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // keep the object comfortably framed on narrow screens
    camera.fov = (camera.aspect < 0.9 ? 44 : 32) * (opts.fovScale || 1)
    // on wide screens push the object right, clear of the text panel
    if (opts.shiftRight && camera.aspect > 1.1) camera.setViewOffset(w, h, -w * 0.1, 0, w, h)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()

  /* ---------------- Loop ---------------- */
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let apartNow = 0
  let pulseT0 = -1e9
  const drawScale = { h: 1, a: 1, n: 1 }
  let orderT0 = 0
  let lastOrder = false
  const proj = new THREE.Vector3()
  let raf = 0

  function frame(now) {
    raf = requestAnimationFrame(frame)
    const s = stateRef.current

    // camera tween
    if (tween) {
      const k = easeInOut(clamp01((now - tween.t0) / tween.dur))
      camera.position.lerpVectors(tween.fromPos, tween.toPos, k)
      controls.target.lerpVectors(tween.fromTgt, tween.toTgt, k)
      if (k >= 1) tween = null
    }
    controls.update()

    // take apart, eased toward slider value
    apartNow += (s.apart - apartNow) * (reduced ? 1 : 0.12)
    const a = easeInOut(apartNow)

    // stroke order: jamo appear one after another, in writing order
    if (s.order && !lastOrder) orderT0 = now
    lastOrder = s.order
    const ids = ['h', 'a', 'n']
    ids.forEach((id, i) => {
      let target = 1
      if (s.order) {
        const cycle = ((now - orderT0) / 1000) % 4.2
        target = easeOutBack(clamp01((cycle - i * 0.9) / 0.55))
        if (cycle > 3.7) target = 1 - clamp01((cycle - 3.7) / 0.4)
      }
      drawScale[id] = s.order ? target : drawScale[id] + (1 - drawScale[id]) * 0.2
    })

    // said aloud: each jamo pulses in turn
    const pt = (now - pulseT0) / 1000
    const float = reduced ? 0 : Math.sin(now / 1400) * 0.035
    block.position.y = 2.55 + a * 0.4 + float
    block.rotation.y = a * 0.12

    ids.forEach((id, i) => {
      const j = jamo[id]
      const local = pt - i * 0.22
      const env = local > 0 && local < 0.7 ? Math.sin((local / 0.7) * Math.PI) : 0
      const focus = s.view === id ? 1 : 0
      j.mesh.position.copy(j.home).addScaledVector(apartOffset[id], a)
      j.mesh.rotation.y = apartSpin[id] * a
      j.mesh.rotation.z = reduced ? 0 : env * 0.06 * Math.sin(local * 40)
      const sc = Math.max(0.0001, drawScale[id] * (1 + env * 0.12))
      j.mesh.scale.setScalar(sc)
      j.mat.emissiveIntensity += (env * 0.55 + focus * 0.18 - j.mat.emissiveIntensity) * 0.2
    })

    // spreading ring
    if (pt >= 0 && pt < 1.6) {
      const k = pt / 1.6
      wave.scale.setScalar(0.4 + k * 3.2)
      waveMat.opacity = (1 - k) * 0.45
    } else waveMat.opacity = 0

    renderer.render(scene, camera)

    // labels for "Нэр, авиа"
    if (s.measure && hooks.onTags) {
      const rect = canvas.getBoundingClientRect()
      const out = ids.map(id => {
        jamo[id].mesh.getWorldPosition(proj)
        proj.project(camera)
        return {
          id,
          x: (proj.x * 0.5 + 0.5) * rect.width,
          y: (-proj.y * 0.5 + 0.5) * rect.height,
          visible: proj.z < 1 && drawScale[id] > 0.3,
        }
      })
      hooks.onTags(out)
    }
  }
  raf = requestAnimationFrame(frame)

  return {
    flyTo: id => flyTo(VIEWS.find(v => v.id === id) || VIEWS[0]),
    pulse: () => {
      pulseT0 = performance.now()
    },
    dispose: () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('keydown', onKey)
      controls.dispose()
      disposables.forEach(d => d.dispose())
      envTex.dispose()
      pmrem.dispose()
      renderer.dispose()
    },
  }
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function HangulViewer({ variant = 'page' }) {
  const isHero = variant === 'hero'
  const canvasRef = useRef(null)
  const apiRef = useRef(null)
  const stateRef = useRef({ apart: 0, view: 'whole', measure: false, order: false })

  const [view, setView] = useState('whole')
  const [apart, setApart] = useState(0)
  const [measure, setMeasure] = useState(false)
  const [order, setOrder] = useState(false)
  const [sound, setSound] = useState(true)
  const [speaking, setSpeaking] = useState(false)
  const [status, setStatus] = useState('loading') // loading | ready | fallback
  const [tags, setTags] = useState([])

  useEffect(() => {
    stateRef.current = { apart, view, measure, order }
  }, [apart, view, measure, order])

  useEffect(() => {
    let cancelled = false
    let api = null
    buildScene(canvasRef.current, stateRef, { onTags: t => !cancelled && setTags(t) }, { shiftRight: !isHero, fovScale: isHero ? 0.82 : 1 })
      .then(a => {
        if (cancelled) return a.dispose()
        api = a
        apiRef.current = a
        setStatus('ready')
      })
      .catch(err => {
        console.error('Hangul viewer:', err)
        if (!cancelled) setStatus('fallback')
      })
    return () => {
      cancelled = true
      if (api) api.dispose()
      apiRef.current = null
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    }
    // the scene is built once; variant never changes for a mounted viewer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const chooseView = useCallback(id => {
    setView(id)
    apiRef.current?.flyTo(id)
  }, [])

  const say = useCallback(
    (text = '한') => {
      apiRef.current?.pulse()
      if (!sound) return
      speak(text)
      setSpeaking(true)
      window.setTimeout(() => setSpeaking(false), 1200)
    },
    [sound]
  )

  const card = VIEWS.find(v => v.id === view) || VIEWS[0]

  const soundButton = (
          <button
            type="button"
            className={`${styles.sound} ${speaking ? styles.soundLive : ''}`}
            aria-pressed={sound}
            onClick={() => setSound(s => !s)}
          >
            <span className={styles.bars} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            {sound ? 'Дуу асаалттай' : 'Дуу унтраалттай'}
          </button>
  )

  return (
    <div className={`${styles.page} ${isHero ? styles.hero : ''} ${hangulFontVars}`}>
      {!isHero && (
      <header className={styles.masthead}>
        <Link className={styles.wordmark} href="/">
          learnminea<span>.</span>
        </Link>
        <nav className={styles.nav} aria-label="Үндсэн цэс">
          {NAV.map(([label, href]) => (
            <Link key={href} href={href} aria-current={href === '/hangul' ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        {soundButton}
      </header>
      )}

      <div className={styles.stage}>
        <p className={styles.cover} aria-hidden="true">
          <span className={styles.coverOutline}>한</span>
          <span className={styles.coverSolid}>글</span>
        </p>

        <canvas
          ref={canvasRef}
          className={styles.viewer}
          tabIndex={0}
          aria-label="Солонгос 한 үе, номон дээр гурван хэмжээсээр. Чирж эсвэл сумтай товчоор эргүүлж, нэмэх, хасах товчоор ойртуулна."
        />

        {measure && status === 'ready' && (
          <div className={styles.tags} aria-hidden="true">
            <svg className={styles.overlay}>
              {tags.map(t => {
                const j = JAMO.find(x => x.key === t.id)
                if (!t.visible) return null
                return (
                  <g key={t.id}>
                    <circle cx={t.x} cy={t.y} r="4" />
                    <line x1={t.x} y1={t.y} x2={t.x + j.offset[0]} y2={t.y + j.offset[1]} />
                  </g>
                )
              })}
            </svg>
            {tags.map(t => {
              const j = JAMO.find(x => x.key === t.id)
              if (!t.visible) return null
              return (
                <span
                  key={t.id}
                  className={styles.tag}
                  style={{
                    transform: `translate(${t.x + j.offset[0]}px, ${t.y + j.offset[1]}px) translate(${j.offset[0] < 0 ? '-100%' : '0'}, -50%)`,
                  }}
                >
                  <b>{j.glyph}</b> {j.name} <em>[{j.sound}]</em>
                </span>
              )
            })}
          </div>
        )}

        {status === 'loading' && <p className={styles.waiting}>Үсгийг бэлдэж байна</p>}
        {status === 'fallback' && (
          <p className={styles.waiting}>Таны хөтөч 3D зураг харуулж чадсангүй. Доорх товчлуурууд дуудлагыг тоглуулсаар байна.</p>
        )}

        <section className={styles.panel} aria-label="3D үсгийн удирдлага">
          {!isHero && (
            <>
              <p className={styles.eyebrow}>Хичээл № 1 · 한글</p>
              <h1>
                Хангул <em>үсэг</em>
              </h1>
              <p className={styles.note}>Гийгүүлэгч, эгшиг, 받침. Чирж эргүүлээрэй.</p>
            </>
          )}

          <div className={styles.group} role="group" aria-label="Харах">
            {VIEWS.map(v => (
              <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => chooseView(v.id)}>
                {v.label}
              </button>
            ))}
          </div>

          <label className={styles.slide}>
            Салгаж үзэх
            <input
              type="range"
              min="0"
              max="1"
              step="0.001"
              value={apart}
              onChange={e => setApart(Number(e.target.value))}
            />
          </label>

          <div className={styles.group} role="group" aria-label="Нэр, бичих дараалал">
            <button type="button" aria-pressed={measure} onClick={() => setMeasure(m => !m)}>
              Нэр, авиа
            </button>
            <button type="button" aria-pressed={order} onClick={() => setOrder(o => !o)}>
              Бичих дараалал
            </button>
          </div>

          <div className={styles.actions}>
            <button type="button" className={styles.solid} onClick={() => say('한')}>
              Дуудах · 한
            </button>
            {view !== 'whole' && (
              <button
                type="button"
                className={styles.ghost}
                onClick={() => say(JAMO.find(j => j.key === view).say)}
              >
                {JAMO.find(j => j.key === view).glyph} нэрийг сонсох
              </button>
            )}
            {isHero && soundButton}
          </div>
        </section>

        <div className={styles.card} aria-live="polite">
          <p className={styles.plate}>{card.plate}</p>
          <h2>{card.title}</h2>
          <p>{card.text}</p>
        </div>
      </div>
    </div>
  )
}

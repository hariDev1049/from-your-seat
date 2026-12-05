import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import type { Hall, Seat } from '../data/theatres'
import type { Trailer } from '../data/trailers'
import { Move, Volume, VolumeOff } from './Icons'

type Props = {
  hall: Hall
  seat: Seat
  trailer: Trailer
}

function coverVideo(texture: THREE.VideoTexture, video: HTMLVideoElement, screenAspect: number) {
  const videoAspect = video.videoWidth / video.videoHeight
  if (!videoAspect || !screenAspect) return
  if (videoAspect > screenAspect) {
    const repeatX = screenAspect / videoAspect
    texture.repeat.set(repeatX, 1)
    texture.offset.set((1 - repeatX) / 2, 0)
  } else {
    const repeatY = videoAspect / screenAspect
    texture.repeat.set(1, repeatY)
    texture.offset.set(0, (1 - repeatY) / 2)
  }
}

export function ScreenView({ hall, seat, trailer }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)
  const seatRef = useRef(seat)
  const hallRef = useRef(hall)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [failed, setFailed] = useState(false)
  const [muted, setMuted] = useState(true)
  seatRef.current = seat
  hallRef.current = hall

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    } catch {
      setFailed(true)
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    renderer.setClearColor(0x070605)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(52, 1, 0.06, 140)
    scene.fog = new THREE.Fog(0x070605, 18, 42)
    const currentHall = hallRef.current
    const seats = currentHall.seats
    const maxZ = Math.max(...seats.map((item) => item.z))
    const maxX = Math.max(...seats.map((item) => Math.abs(item.x)))
    const ceilingY = Math.max(...seats.map((item) => item.eyeY)) + 1.7
    const roomWidth = maxX * 2 + 4
    const roomDepth = maxZ + 8

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(roomWidth, roomDepth),
      new THREE.MeshStandardMaterial({ color: 0x100e0c, roughness: 1 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.set(0, 0, roomDepth / 2 - 2)
    scene.add(floor)

    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(roomWidth, roomDepth),
      new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 1, side: THREE.DoubleSide }),
    )
    ceiling.rotation.x = Math.PI / 2
    ceiling.position.set(0, ceilingY, roomDepth / 2 - 2)
    scene.add(ceiling)

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 1 })
    const sideGeo = new THREE.BoxGeometry(0.35, ceilingY, roomDepth)
    const leftWall = new THREE.Mesh(sideGeo, wallMat)
    leftWall.position.set(-roomWidth / 2, ceilingY / 2, roomDepth / 2 - 2)
    const rightWall = new THREE.Mesh(sideGeo, wallMat)
    rightWall.position.set(roomWidth / 2, ceilingY / 2, roomDepth / 2 - 2)
    scene.add(leftWall, rightWall)

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomWidth, ceilingY, 0.35), wallMat)
    backWall.position.set(0, ceilingY / 2, maxZ + 3.2)
    scene.add(backWall)

    const video = document.createElement('video')
    video.src = trailer.src
    video.loop = true
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.setAttribute('playsinline', '')
    video.style.display = 'none'
    mount.appendChild(video)
    videoRef.current = video
    const texture = new THREE.VideoTexture(video)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    const fit = () => coverVideo(texture, video, currentHall.screenWidth / currentHall.screenHeight)
    video.addEventListener('loadedmetadata', fit)
    void video.play().catch(() => {
      video.muted = true
      void video.play().catch(() => undefined)
    })

    const screenY = currentHall.screenBottom + currentHall.screenHeight / 2
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(currentHall.screenWidth, currentHall.screenHeight),
      new THREE.MeshBasicMaterial({ map: texture, fog: false }),
    )
    screen.position.set(0, screenY, 0)
    scene.add(screen)

    const frame = new THREE.Mesh(
      new THREE.PlaneGeometry(currentHall.screenWidth + 0.55, currentHall.screenHeight + 0.55),
      new THREE.MeshBasicMaterial({ color: 0x050403, fog: false }),
    )
    frame.position.set(0, screenY, -0.08)
    scene.add(frame)

    const curtainMat = new THREE.MeshStandardMaterial({ color: 0x3d1218, roughness: 1 })
    const curtainGeo = new THREE.BoxGeometry(0.85, currentHall.screenHeight + 1.4, 0.35)
    const leftCurtain = new THREE.Mesh(curtainGeo, curtainMat)
    leftCurtain.position.set(-currentHall.screenWidth / 2 - 0.15, screenY, 0.05)
    const rightCurtain = new THREE.Mesh(curtainGeo, curtainMat)
    rightCurtain.position.set(currentHall.screenWidth / 2 + 0.15, screenY, 0.05)
    scene.add(leftCurtain, rightCurtain)

    const balcony = seats.filter((item) => item.kind === 'balcony')
    if (balcony.length > 0) {
      const frontZ = Math.min(...balcony.map((item) => item.z))
      const front = balcony.find((item) => Math.abs(item.z - frontZ) < 0.05)
      if (front) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(roomWidth - 1.2, 0.5, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x2a221c, roughness: 0.85 }),
        )
        rail.position.set(0, front.floorY + 0.72, frontZ - 0.55)
        scene.add(rail)
      }
    }

    const seatMat = new THREE.MeshStandardMaterial({ color: 0x4a1820, roughness: 0.88 })
    const backs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), seatMat, seats.length)
    const cushions = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), seatMat, seats.length)
    backs.frustumCulled = false
    cushions.frustumCulled = false
    scene.add(backs, cushions)
    const dummy = new THREE.Object3D()

    const syncSeats = (viewer: Seat) => {
      let index = 0
      for (const item of seats) {
        if (item.id === viewer.id) continue
        const wide = item.kind === 'recliner' ? 0.66 : 0.46
        const deep = item.kind === 'recliner' ? 0.7 : 0.48
        dummy.position.set(item.x, item.floorY + 0.46, item.z + 0.02)
        dummy.scale.set(wide, 0.14, deep)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        cushions.setMatrixAt(index, dummy.matrix)

        // Empty seat backs stop below the next row's eyes. The old 78 cm backs
        // rose above eye level in the flat single-screen stalls and hid the screen.
        const backHeight = item.kind === 'recliner' ? 0.42 : 0.46
        const backTop = item.floorY + (item.kind === 'recliner' ? 0.9 : 0.98)
        dummy.position.set(item.x, backTop - backHeight / 2, item.z + deep * 0.36)
        dummy.scale.set(wide * 0.92, backHeight, 0.08)
        dummy.updateMatrix()
        backs.setMatrixAt(index, dummy.matrix)
        index += 1
      }
      cushions.count = index
      backs.count = index
      cushions.instanceMatrix.needsUpdate = true
      backs.instanceMatrix.needsUpdate = true
    }

    const armMat = new THREE.MeshStandardMaterial({ color: 0x2c1618, roughness: 0.75 })
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.42), armMat)
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.42), armMat)
    scene.add(leftArm, rightArm)

    scene.add(new THREE.AmbientLight(0xfff4e8, 0.55))
    scene.add(new THREE.HemisphereLight(0x2a241c, 0x0a0908, 0.45))
    const glowLight = new THREE.PointLight(0xffd7b0, 30, 55, 2)
    glowLight.position.set(0, screenY, 1.6)
    scene.add(glowLight)

    let lastSeatId = ''
    let yaw = 0
    let pitch = 0
    const ahead = new THREE.Vector3()
    const placeCamera = () => {
      const viewer = seatRef.current
      if (viewer.id !== lastSeatId) {
        lastSeatId = viewer.id
        yaw = 0
        pitch = 0
        syncSeats(viewer)
        const reach = viewer.kind === 'recliner' ? 0.4 : 0.28
        const armY = viewer.floorY + 0.64
        const armZ = viewer.z + 0.02
        leftArm.position.set(viewer.x - reach, armY, armZ)
        rightArm.position.set(viewer.x + reach, armY, armZ)
      }
      camera.position.set(viewer.x, viewer.eyeY, viewer.z)
      // Eyes stay in the seat. The gaze is on the middle of the screen,
      // so the picture is centred even from a side seat.
      ahead.set(-viewer.x, screenY - viewer.eyeY, -viewer.z).normalize()
      ahead.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
      const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
      ahead.applyAxisAngle(right, -pitch)
      camera.up.set(0, 1, 0)
      camera.lookAt(
        viewer.x + ahead.x,
        viewer.eyeY + ahead.y,
        viewer.z + ahead.z,
      )
    }

    const clampLook = () => {
      yaw = THREE.MathUtils.clamp(yaw, -1.15, 1.15)
      pitch = THREE.MathUtils.clamp(pitch, -0.65, 0.5)
    }
    let dragging = false
    let lastX = 0
    let lastY = 0
    const onPointerDown = (event: PointerEvent) => {
      if ((event.target as HTMLElement).closest('button')) return
      dragging = true
      lastX = event.clientX
      lastY = event.clientY
      mount.classList.add('dragging')
      try {
        mount.setPointerCapture(event.pointerId)
      } catch {
        // Pointer capture needs a real browser gesture. Drag still tracks the move events.
      }
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return
      yaw -= (event.clientX - lastX) * 0.005
      pitch -= (event.clientY - lastY) * 0.004
      lastX = event.clientX
      lastY = event.clientY
      clampLook()
    }
    const onPointerUp = () => {
      dragging = false
      mount.classList.remove('dragging')
    }
    mount.addEventListener('pointerdown', onPointerDown)
    mount.addEventListener('pointermove', onPointerMove)
    mount.addEventListener('pointerup', onPointerUp)
    mount.addEventListener('pointercancel', onPointerUp)

    const resize = () => {
      const width = mount.clientWidth
      const height = mount.clientHeight
      if (width < 2 || height < 2) return
      camera.aspect = width / height
      const horizontal = (78 * Math.PI) / 180
      const verticalFromWidth = (2 * Math.atan(Math.tan(horizontal / 2) / camera.aspect) * 180) / Math.PI
      camera.fov = Math.max(50, verticalFromWidth)
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    }
    resize()
    placeCamera()

    let frameId = 0
    const loop = () => {
      frameId = requestAnimationFrame(loop)
      placeCamera()
      renderer.render(scene, camera)
    }
    loop()

    const observer = new ResizeObserver(resize)
    observer.observe(mount)

    return () => {
      cancelAnimationFrame(frameId)
      observer.disconnect()
      mount.removeEventListener('pointerdown', onPointerDown)
      mount.removeEventListener('pointermove', onPointerMove)
      mount.removeEventListener('pointerup', onPointerUp)
      mount.removeEventListener('pointercancel', onPointerUp)
      video.removeEventListener('loadedmetadata', fit)
      texture.dispose()
      const geometries = new Set<THREE.BufferGeometry>()
      const materials = new Set<THREE.Material>()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          geometries.add(object.geometry)
          const material = object.material
          if (Array.isArray(material)) material.forEach((item) => materials.add(item))
          else materials.add(material)
        }
      })
      geometries.forEach((item) => item.dispose())
      materials.forEach((item) => item.dispose())
      renderer.dispose()
      mount.removeChild(renderer.domElement)
      video.pause()
      video.removeAttribute('src')
      video.load()
      if (videoRef.current === video) videoRef.current = null
      video.remove()
    }
  }, [hall.id, trailer.src])

  function toggleSound() {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setMuted(video.muted)
    if (!video.muted) void video.play()
  }

  const label = `View from ${seat.row}${seat.number}`

  return (
    <div className="stage" ref={mountRef}>
      {failed ? (
        <p className="stage-fallback">This browser could not draw the 3D view.</p>
      ) : (
        <>
          <span className="stage-chip">
            <i /> {label}
          </span>
          <button
            type="button"
            className={muted ? 'sound-btn' : 'sound-btn on'}
            onClick={toggleSound}
            aria-pressed={!muted}
          >
            {muted ? <VolumeOff size={16} /> : <Volume size={16} />}
            {muted ? 'Sound off' : 'Sound on'}
          </button>
          <span className="stage-hint">
            <Move size={14} /> {trailer.title} · drag to look around
          </span>
        </>
      )}
    </div>
  )
}

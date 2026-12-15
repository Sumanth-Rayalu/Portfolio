import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { projects } from '../config/portfolio'
import { projectMedia } from '../config/project-media'

type SceneProps = {
  progress: RefObject<number>
  selected: number | null
  active: boolean
  onForeground: (index: number) => void
  onOpen: (index: number) => void
}
const fract = (x: number) => x - Math.floor(x)
const noise = (i: number) => fract(Math.sin(i * 127.1) * 43758.5453)

function previews() {
  return projects.map((project, index) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 576
    const ctx = canvas.getContext('2d')!
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    const paint = (image?: HTMLImageElement) => {
      ctx.clearRect(0, 0, 1024, 576)
      ctx.beginPath()
      ctx.roundRect(4, 4, 1016, 568, 32)
      ctx.save()
      ctx.clip()
      if (image) {
        ctx.globalAlpha = 0.82
        ctx.drawImage(image, 0, 0, 1024, 576)
        ctx.globalAlpha = 1
        ctx.fillStyle = '#08080942'
        ctx.fillRect(0, 0, 1024, 576)
      }
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '58px monospace'
      ctx.shadowColor = '#080809'
      ctx.shadowBlur = 18
      ctx.fillStyle = '#f3f0f3'
      ctx.fillText(project.name.toUpperCase(), 512, 288, 900)
      ctx.restore()
      texture.needsUpdate = true
    }
    paint()
    const media = projectMedia[index]
    if (media) {
      const image = new Image()
      image.onload = () => paint(image)
      image.src = media.src
    }
    return texture
  })
}

function Exhibition({ progress, selected, onOpen, onForeground }: SceneProps) {
  const { viewport, gl } = useThree()
  const panels = useRef<(T.Group | null)[]>([])
  const spine = useRef<T.Group>(null)
  const sculpture = useRef<T.Group>(null)
  const atmosphere = useRef<T.ShaderMaterial>(null)
  const foreground = useRef(-1)
  const hovered = useRef<number | null>(null)
  const motion = useRef({
    time: 0,
    orbit: 0,
    focus: 0,
    project: 0,
    velocity: 0,
    travel: 0,
  })
  const textures = useMemo(() => previews(), [])
  const glass = useMemo(() => {
    const outline = new T.Shape()
    const edge = 0.49,
      corner = 0.045
    outline.moveTo(-edge + corner, -edge)
    outline.lineTo(edge - corner, -edge)
    outline.quadraticCurveTo(edge, -edge, edge, -edge + corner)
    outline.lineTo(edge, edge - corner)
    outline.quadraticCurveTo(edge, edge, edge - corner, edge)
    outline.lineTo(-edge + corner, edge)
    outline.quadraticCurveTo(-edge, edge, -edge, edge - corner)
    outline.lineTo(-edge, -edge + corner)
    outline.quadraticCurveTo(-edge, -edge, -edge + corner, -edge)
    return new T.ExtrudeGeometry(outline, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.016,
      bevelSegments: 4,
      curveSegments: 16,
    }).translate(0, 0, -0.065)
  }, [])
  const studio = useMemo(() => {
    const generator = new T.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const target = generator.fromScene(room, 0.15)
    room.dispose()
    generator.dispose()
    return target
  }, [gl])
  useEffect(
    () => () => {
      glass.dispose()
      studio.dispose()
    },
    [glass, studio],
  )
  const tileWidth = Math.min(viewport.width * 0.65, 5.8)
  // Calibrated against the projected corners at the halfway point of each turn.
  const tileHeight = tileWidth * 0.75 * 0.5625
  const pitch = tileHeight * 1.2
  const halfTravel = (projects.length - 1) * pitch * 0.5
  const crystalCount = Math.max(
    63,
    Math.ceil(((halfTravel + 6) * 2) / (0.217 * 1.6)) | 1,
  )
  const stone = useMemo(() => {
    const geometry = new T.IcosahedronGeometry(1, 1)
    const vertices = geometry.attributes.position
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        y = vertices.getY(i),
        z = vertices.getZ(i)
      const f = 1 + 0.27 * Math.sin(14 * x + 11 * y + 9 * z)
      vertices.setXYZ(i, x * f, y * f, z * f)
    }
    geometry.computeVertexNormals()
    return geometry
  }, [])
  const particles = useMemo(() => {
    const geometry = new T.BufferGeometry(),
      positions = [],
      colors = []
    const count = innerWidth < 680 ? 4800 : 12450
    for (let i = 0; i < count; i++) {
      const y = noise(i + 0.9) * 13 - 6.5,
        a = y * 1.65 + noise(i + 0.2) * 5
      const r = (0.48 + noise(i + 0.3) ** 2 * 2.8) * 1.4
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r)
      const color = new T.Color(
        i % 7 === 0 ? '#e8e8ec' : i % 3 === 0 ? '#ff0045' : '#810d2a',
      )
      colors.push(color.r, color.g, color.b)
    }
    geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute(positions, 3),
    )
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    return geometry
  }, [])
  useEffect(
    () => () => {
      textures.forEach((t) => t.dispose())
      stone.dispose()
      particles.dispose()
    },
    [textures, stone, particles],
  )
  const particleUniforms = useMemo(
    () => ({
      elapsed: { value: 0 },
      travel: { value: 0 },
      velocity: { value: 0 },
      pixelRatio: { value: 1 },
    }),
    [],
  )
  useFrame(({ camera, pointer, gl }, delta) => {
    const dt = Math.min(delta, 0.05)
    const state = motion.current
    state.time += dt
    const previous = state.orbit
    state.orbit = T.MathUtils.damp(previous, progress.current, 5, dt)
    const speed = T.MathUtils.clamp(
      (state.orbit - previous) / Math.max(dt, 0.001),
      -9,
      9,
    )
    state.velocity = T.MathUtils.damp(state.velocity, speed, 5, dt)
    state.travel += state.velocity * dt
    const step = (Math.PI * 2) / projects.length
    const rotation = -state.orbit * step
    const rise = state.orbit * pitch + 0.25
    const index = Math.round(state.orbit)
    if (index !== foreground.current) {
      foreground.current = index
      onForeground(index)
    }
    if (spine.current) {
      spine.current.rotation.y = rotation
      spine.current.position.y = rise
    }
    if (atmosphere.current) {
      particleUniforms.elapsed.value = state.time
      particleUniforms.travel.value = state.travel
      particleUniforms.velocity.value = state.velocity
      particleUniforms.pixelRatio.value = gl.getPixelRatio()
    }
    if (selected !== null) state.project = selected
    state.focus = T.MathUtils.damp(
      state.focus,
      selected === null ? 0 : 1,
      5,
      dt,
    )
    const f = state.focus
    camera.position.x = T.MathUtils.damp(
      camera.position.x,
      pointer.x * 0.37 * (1 - f),
      4,
      dt,
    )
    camera.position.y = T.MathUtils.damp(
      camera.position.y,
      pointer.y * 0.22 * (1 - f),
      4,
      dt,
    )
    camera.lookAt(0, 0, 0)
    if (sculpture.current) {
      const detailScale = 1 - f * 0.87
      sculpture.current.scale.set(
        1.25 * detailScale,
        1.6 * detailScale,
        1.25 * detailScale,
      )
    }
    panels.current.forEach((panel, i) => {
      if (!panel) return
      const localAngle = i * step
      const angle = localAngle + rotation
      const front = (Math.cos(angle) + 1) / 2
      const radius = Math.min(viewport.width * 0.48, 4.8)
      const chosen = i === state.project
      const focus = chosen ? f : 0
      panel.position.set(
        T.MathUtils.lerp(
          Math.sin(localAngle) * radius * (1 + (chosen ? 0 : f)),
          -Math.sin(rotation) * 4.8,
          focus,
        ),
        T.MathUtils.lerp(-i * pitch, -rise, focus),
        T.MathUtils.lerp(
          Math.cos(localAngle) * radius,
          Math.cos(rotation) * 4.8,
          focus,
        ),
      )
      panel.rotation.set(
        0.06 * Math.sin(angle) * (1 - focus),
        T.MathUtils.lerp(localAngle, -rotation, focus),
        -0.07 * Math.sin(angle) * (1 - focus),
      )
      const size =
        tileWidth * (0.69 + 0.31 * front) * T.MathUtils.lerp(0.75, 1.18, focus)
      panel.scale.set(size, size * 0.5625, 1)
      const artwork = panel.children[1] as T.Mesh<
        T.PlaneGeometry,
        T.MeshBasicMaterial
      >
      const body = panel.children[0] as T.Mesh<
        T.ExtrudeGeometry,
        T.MeshPhysicalMaterial
      >
      const visibility = chosen ? 1 : 1 - f
      const material = artwork.material
      body.material.opacity = visibility * (0.64 + 0.32 * front)
      material.opacity =
        (0.29 + front * 0.68 + (hovered.current === i ? 0.06 : 0)) * visibility
      panel.visible = material.opacity > 0.03
    })
  })
  return (
    <>
      <ambientLight intensity={0.9} />
      <pointLight position={[-4, 3, 5]} color="#f7e8ff" intensity={145} />
      <pointLight position={[3, -1, 2]} color="#ff0045" intensity={75} />
      <pointLight position={[0, 3, -4]} color="#a7afca" intensity={120} />
      <group ref={spine} position-z={-1.6}>
        <group ref={sculpture} position-y={-halfTravel}>
          {Array.from({ length: crystalCount }, (_, index) => {
            const i = index - (crystalCount - 63) / 2
            const y = (i - 31) * 0.217,
              a = i * 0.57
            return (
              <mesh
                key={i}
                geometry={stone}
                position={[Math.sin(a) * 0.53, y, Math.cos(a) * 0.51]}
                rotation={[i * 0.42, a, i * 0.32]}
                scale={[
                  0.38 + noise(i) * 0.48,
                  0.24 + noise(i + 0.7) * 0.28,
                  0.32 + noise(i + 0.6) * 0.42,
                ]}
              >
                <meshPhysicalMaterial
                  color={i % 5 === 0 ? '#74515d' : '#33333c'}
                  metalness={0.55}
                  roughness={0.19}
                  clearcoat={1}
                  flatShading
                />
              </mesh>
            )
          })}
        </group>
        {textures.map((texture, index) => (
          <group
            key={projects[index].name}
            ref={(el) => {
              panels.current[index] = el
            }}
            onPointerOver={(event) => {
              event.stopPropagation()
              hovered.current = index
            }}
            onPointerOut={() => {
              hovered.current = null
            }}
            onClick={(event) => {
              event.stopPropagation()
              if (event.delta < 7 && selected === null) onOpen(index)
            }}
          >
            <mesh geometry={glass}>
              <meshPhysicalMaterial
                color="#312532"
                metalness={0}
                roughness={0.15}
                ior={1.49}
                transmission={0.82}
                thickness={0.1}
                attenuationColor="#674552"
                attenuationDistance={0.24}
                clearcoat={1}
                clearcoatRoughness={0.23}
                specularIntensity={0.42}
                envMap={studio.texture}
                envMapIntensity={0.52}
                transparent
              />
            </mesh>
            <mesh position-z={0.012}>
              <planeGeometry />
              <meshBasicMaterial
                map={texture}
                transparent
                alphaTest={0.025}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}
      </group>
      <points geometry={particles} frustumCulled={false}>
        <shaderMaterial
          ref={atmosphere}
          uniforms={particleUniforms}
          vertexColors
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
          vertexShader={`
            uniform float elapsed,travel,velocity,pixelRatio;
            varying vec3 tint;
            varying float stretch, fade, direction;
            void main(){
              vec3 p = position;
              float seed = fract(sin(dot(p,vec3(14.1,43.7,28.4)))*4366.7);
              float radius = length(p.xz);
              float angle = (elapsed*.10 + travel*(.38+seed*.42))*mix(1.12,.56,smoothstep(.4,4.5,radius));
              p.xz = mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
              p.y = mod(p.y+6.5+travel*(.35+seed*.4),13.)-6.5 + .12*sin(elapsed+seed*20.);
              if(seed>.89){
                p.z = mod(p.z+5.+travel*(1.6+seed),17.)-5.;
                p.x *= 1.6;
              }
              vec4 view = modelViewMatrix * vec4(p,1.);
              gl_Position = projectionMatrix * view;
              stretch = 1.+min(abs(velocity)*.22,1.8);
              direction = sign(velocity);
              fade = smoothstep(.6,3.5,-view.z)*smoothstep(0.,.8,6.5-abs(p.y))*(.35+.55*seed);
              tint = color;
              gl_PointSize = clamp((8.+17.*seed)*pixelRatio/max(1.,-view.z),1.,8.)*stretch;
            }
          `}
          fragmentShader={`
            varying vec3 tint;
            varying float stretch, fade, direction;
            void main(){
              vec2 p = gl_PointCoord - .5;
              p.x = (p.x + p.y * direction * .24) * stretch;
              float alpha = 1.-smoothstep(.10,.49,length(p));
              gl_FragColor = vec4(tint,alpha*fade);
              #include <colorspace_fragment>
            }
          `}
        />
      </points>
    </>
  )
}
export default function CreationsScene(props: SceneProps) {
  return (
    <Canvas
      onCreated={({ gl }) => { gl.transmissionResolutionScale = .6 }}
      dpr={[0.75, 1.4]}
      camera={{ position: [0, 0, 11], fov: 43 }}
      frameloop={props.active ? 'always' : 'never'}
    >
      <Exhibition {...props} />
    </Canvas>
  )
}

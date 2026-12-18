import { useTheme } from '../theme'
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { arsenalDomains as domains } from '../config/arsenal-domains'
import { arsenalGlassConfig as c } from '../config/arsenal-glass'

/** A dark studio with broad luminous strip boxes, sampled for reflection and transmission. */
function studio(lightTheme: boolean) {
  const w = 512,
    h = 256,
    data = new Float32Array(w * h * 4)
  const sky = new T.Color('#38BDF8')
  const boxes = [
    [0.18, 0.52, 0.12, 0.22, 12, 1.5, 3.5],
    [0.62, 0.4, 0.2, 0.055, 16, 10, 11],
    [0.86, 0.64, 0.1, 0.18, 12, 0.1, 2.5],
    [0.4, 0.18, 0.3, 0.05, 13, 9, 10],
  ].map(([cx, cy, width, height, red, green, blue]) => {
    if (!lightTheme) return [cx, cy, width, height, red, green, blue]
    // Keep the neutral light and the original HDR peak of each strip.
    const white = Math.min(red, green, blue)
    const chroma = Math.max(red, green, blue) - white
    return [cx, cy, width, height,
      white + chroma * sky.r / sky.b,
      white + chroma * sky.g / sky.b,
      white + chroma]
  })
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      data[i] = lightTheme ? .003 : .055
      data[i + 1] = lightTheme ? .022 : .003
      data[i + 2] = lightTheme ? .055 : .012
      data[i + 3] = 1
      for (const [cx, cy, wx, wy, r, g, b] of boxes) {
        const distance = Math.max(
          Math.abs(((x / w + c.lightAngle / 360 + 1) % 1) - cx) / wx,
          Math.abs(y / h - cy) / wy,
        )
        const light = 1 - T.MathUtils.smoothstep(distance, 0.92, 1.04)
        data[i] += r * light
        data[i + 1] += g * light
        data[i + 2] += b * light
      }
    }
  const texture = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  return texture
}

function engraving(symbol: string, light: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.font = '46px Georgia'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = light ? '#10203a' : '#ece9f0'
  ctx.fillText(symbol, 128, 64)
  return new T.CanvasTexture(canvas)
}

type Props = {
  active: boolean
  selected: number | null
  onSelect: (index: number) => void
  onHover: (index: number | null) => void
}
function Stream({ selected, onSelect, onHover }: Props) {
  const { light } = useTheme()
  const { viewport } = useThree()
  const groups = useRef<(T.Group | null)[]>([])
  const clock = useRef(0),
    hover = useRef<number | null>(null)
  const geometry = useMemo(() => {
    const h = c.thickness / 2,
      b = c.bevel * 0.24
    const profile = [new T.Vector2(0, -h)]
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 20
      profile.push(
        new T.Vector2(1 - b + b * Math.cos(a), -h + b + b * Math.sin(a)),
      )
    }
    for (let i = 0; i <= 10; i++) {
      const a = (i * Math.PI) / 20
      profile.push(
        new T.Vector2(1 - b + b * Math.cos(a), h - b + b * Math.sin(a)),
      )
    }
    profile.push(new T.Vector2(0, h))
    return new T.LatheGeometry(profile, Math.round(160 * c.quality)).rotateX(
      Math.PI / 2,
    )
  }, [])
  const environment = useMemo(() => studio(light), [light])
  const maps = useMemo(() => domains.map((d) => engraving(d.symbol, light)), [light])
  const material = useMemo(() => {
    const glass = new T.MeshPhysicalMaterial({
      color: light ? '#87CEEB' : '#E00A4F',
      metalness: 0,
      roughness: c.frost * 0.12,
      opacity: 1,
      transmission: 0.94,
      ior: c.ior,
      dispersion: c.dispersion,
      thickness: c.thickness * 3,
      attenuationColor: new T.Color(light ? '#0EA5E9' : '#CC3352'),
      attenuationDistance: 0.24 / c.density,
      clearcoat: 1,
      clearcoatRoughness: 0.025,
      envMapIntensity: c.glow * c.intensity,
    })
    // Internal reflection at the polished rim samples the same studio as the outer surface.
    glass.onBeforeCompile = (shader) => {
      // Match the original shader's light levels while changing its palette.
      const tint = (hex: string, peak: number) => {
        const color = new T.Color(hex)
        return color.multiplyScalar(peak / Math.max(color.r, color.g, color.b))
      }
      shader.uniforms.coinDepth = { value: light ? tint('#0EA5E9', .12) : new T.Color(.12, .0004, .012) }
      shader.uniforms.coinReflection = { value: light ? tint('#38BDF8', .16) : new T.Color(.16, .003, .018) }
      shader.uniforms.coinEdge = { value: light ? tint('#BAE6FD', .65) : new T.Color(.65, .012, .075) }
      shader.uniforms.studioMap = { value: environment }
      shader.vertexShader =
        'varying vec3 coinLocal;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ncoinLocal = position;',
        )
      shader.fragmentShader =
        'varying vec3 coinLocal; uniform sampler2D studioMap; uniform vec3 coinDepth; uniform vec3 coinReflection; uniform vec3 coinEdge;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          float radial = length(coinLocal.xy);
          float rim = smoothstep(.70,.995,radial);
          vec3 innerNormal = normalize(normal + vec3(coinLocal.xy * (.14 + rim * .9),0.));
          vec3 ray = refract(-normalize(vViewPosition),innerNormal,1./1.51);
          vec2 uv = equirectUv(transformDirectionByInverseViewMatrix(ray,viewMatrix));
          vec3 strips = texture2D(studioMap,uv).rgb;
          float band = smoothstep(.50,.56,abs(fract(radial*2.5 + ray.x*.65)-.5)*1.6);
          vec3 internal = coinDepth * (.5 + ray.x*.45) + ${light ? 'strips.b * coinReflection' : 'strips * vec3(.16,.003,.018)'};
          outgoingLight = outgoingLight * mix(.032,.98,rim) + internal * mix(.26,1.,rim) + rim * band * coinEdge;
          #include <opaque_fragment>
        `,
        )
    }
    glass.customProgramCacheKey = () => light ? 'aether-coin' : 'obsidian-coin'
    return glass
  }, [environment, light])
  useEffect(() => {
    return () => {
      environment.dispose()
      material.dispose()
    }
  }, [environment, material])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => maps.forEach(map => map.dispose()), [maps])
  const halo = useMemo(
    () =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: light ? T.NormalBlending : T.AdditiveBlending,
        side: T.DoubleSide,
        uniforms: {
          tint: { value: new T.Color(light ? '#38BDF8' : '#FF3868') },
          strength: { value: c.glow },
        },
        vertexShader: `varying vec2 point;
      void main(){point=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 point; uniform vec3 tint; uniform float strength;
      void main(){float radius=length(point);float edge=max(0.,radius-1.);
      float light=smoothstep(.99,1.025,radius)*exp(-12.*edge)*(1.-smoothstep(1.25,1.4,radius));
      gl_FragColor=vec4(tint,.28*strength*light);}`,
      }),
    [light],
  )
  useEffect(() => () => halo.dispose(), [halo])
  const haloMesh = useRef<T.Mesh<T.PlaneGeometry, T.ShaderMaterial>>(null)
  const velocity = useRef(1)
  const slowSeconds = useRef(0)
  useFrame(({ pointer, viewport: current, setDpr }, delta) => {
    slowSeconds.current =
      delta > 0.03 && delta < 0.25
        ? slowSeconds.current + delta
        : Math.max(0, slowSeconds.current - delta)
    if (slowSeconds.current > 1.5 && current.dpr > 0.8) {
      setDpr(Math.max(0.8, current.dpr * 0.85))
      slowSeconds.current = 0
    }
    if (haloMesh.current)
      haloMesh.current.material.uniforms.strength.value =
        c.glow * (1 + 0.035 * c.pulse * Math.sin(clock.current * 1.7))
    const dt = Math.min(delta, 0.05),
      blend = 1 - Math.exp(-dt * 7)
    velocity.current = T.MathUtils.damp(
      velocity.current,
      selected === null ? 1 : 0,
      5,
      dt,
    )
    if (!c.paused) clock.current += dt * velocity.current
    groups.current.forEach((g, i) => {
      if (!g) return
      const t = clock.current,
        p = (i / c.count + t * c.speed * 0.0156) % 1
      const chosen = i === selected,
        w = viewport.width,
        h = viewport.height
      const r = Math.min(w * 0.135, h * c.size * 0.52)
      const x = ((p - 0.5) * c.spacing * 1.3 + c.centerX) * w
      const y =
        (0.39 - 0.62 * p - c.ripple * Math.sin(p * Math.PI)) * h +
        Math.sin(p * 5 * c.drift + i * 0.13) * h * 0.045 * c.sway
      const z = c.depth * Math.sin(p * 9 + i)
      // Wrap out of frame. Interpolate selection separately so the stream never crosses the screen backwards.
      const focus = T.MathUtils.lerp(
        g.userData.focus ?? 0,
        chosen ? 1 : 0,
        blend,
      )
      g.userData.focus = focus
      const hoverLift = T.MathUtils.lerp(
        g.userData.hoverLift ?? 0,
        hover.current === i ? 1 : 0,
        blend,
      )
      g.userData.hoverLift = hoverLift
      g.position.set(
        T.MathUtils.lerp(x + pointer.x * 0.07 * c.parallax, -w * 0.18, focus),
        T.MathUtils.lerp(
          y + h * c.centerY + pointer.y * 0.06 * c.parallax,
          0,
          focus,
        ),
        z * (1 - focus) + focus,
      )
      g.rotation.set(
        (T.MathUtils.degToRad(c.pitch + c.tilt) +
          0.2 +
          (Math.sin(t * 0.5 * c.flick + i) * c.rock * Math.PI) / 180) *
          (1 - focus),
        (((Math.sin(i * 1.76 + p * 5 + t * 0.18) * c.turn * 2.2 + c.yaw) *
          Math.PI) /
          180) *
          (1 - focus),
        (T.MathUtils.degToRad(c.angle) +
          Math.sin(p * 6 + i) * c.twist +
          t * c.spin) *
          (1 - focus),
      )
      // Local flip angles overlay the procedural stream orientation.
      const flip = g.userData.flip as
        | { x: number; y: number; vx: number; vy: number; last: number }
        | undefined
      if (flip) {
        const step = Math.min(dt, 0.035)
        flip.x += flip.vx * step
        flip.y += flip.vy * step
        flip.vx *= Math.exp(-3.6 * step)
        flip.vy *= Math.exp(-3.6 * step)
        const turn = Math.PI * 2
        if (Math.abs(flip.vx) < 1)
          flip.x = T.MathUtils.damp(
            flip.x,
            Math.round(flip.x / turn) * turn,
            4,
            step,
          )
        if (Math.abs(flip.vy) < 1)
          flip.y = T.MathUtils.damp(
            flip.y,
            Math.round(flip.y / turn) * turn,
            4,
            step,
          )
        g.rotateY(flip.y * (1 - focus))
        g.rotateX(flip.x * (1 - focus))
      }
      g.userData.recede = T.MathUtils.lerp(
        g.userData.recede ?? 0,
        selected !== null && !chosen ? 1 : 0,
        blend,
      )
      g.scale.setScalar(
        r *
          (1 + focus * 0.35 + hoverLift * 0.05) *
          (1 - g.userData.recede * 0.12),
      )
    })
  })
  return (
    <>
      <primitive object={environment} attach="environment" />
      {domains.map((d, i) => (
        <group
          key={d.id}
          ref={(el) => {
            groups.current[i] = el
          }}
          onPointerOver={(e) => {
            if (!c.interactive) return
            e.stopPropagation()
            hover.current = i
            onHover(i)
          }}
          onPointerMove={(event) => {
            if (
              !c.interactive ||
              selected !== null ||
              event.nativeEvent.pointerType !== 'mouse'
            )
              return
            event.stopPropagation()
            const group = groups.current[i]
            if (!group) return
            const { movementX, movementY, timeStamp } = event.nativeEvent
            const flip = (group.userData.flip ??= {
              x: 0,
              y: 0,
              vx: 0,
              vy: 0,
              last: 0,
            })
            const elapsed = T.MathUtils.clamp(
              (timeStamp - flip.last) / 1000,
              0.008,
              0.04,
            )
            flip.last = timeStamp
            flip.vy = T.MathUtils.clamp(
              flip.vy + (movementX * 0.0019) / elapsed,
              -38,
              38,
            )
            flip.vx = T.MathUtils.clamp(
              flip.vx + (movementY * 0.0019) / elapsed,
              -38,
              38,
            )
          }}
          onPointerOut={() => {
            hover.current = null
            onHover(null)
          }}
          onClick={(e) => {
            if (e.delta < 6) {
              e.stopPropagation()
              onSelect(i)
            }
          }}
        >
          <mesh geometry={geometry} material={material} />
          <mesh
            ref={i === 0 ? haloMesh : undefined}
            material={halo}
            raycast={() => {}}
          >
            <planeGeometry args={[2.8, 2.8]} />
          </mesh>
          {[1, -1].map((side) => (
            <mesh
              key={side}
              position-z={side * (c.thickness / 2 + 0.004)}
              rotation-y={side < 0 ? Math.PI : 0}
            >
              <planeGeometry args={[1.3, 0.65]} />
              <meshBasicMaterial
                map={maps[i]}
                transparent
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      ))}
    </>
  )
}
export default function GlassStream(props: Props) {
  return (
    <Canvas
      onCreated={({ gl }) => {
        gl.transmissionResolutionScale = 0.5
      }}
      frameloop={props.active ? 'always' : 'never'}
      dpr={[0.8, 1.35]}
      camera={{ position: [0, 0, 8], fov: 40 }}
      fallback={null}
    >
      <Stream {...props} />
    </Canvas>
  )
}

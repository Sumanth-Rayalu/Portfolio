import { useTheme } from '../theme'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'

export const particleNoise = (i: number) => {
  const value = Math.sin(i * 127.1) * 43758.5453
  return value - Math.floor(value)
}
const noise = particleNoise

export function ParticleField({
  motion,
}: {
  motion?: RefObject<{ travel: number; velocity: number }>
}) {
  const theme = useTheme()
  const shared = !motion
  const particles = useMemo(() => {
    const geometry = new T.BufferGeometry(),
      positions = [],
      colors = [], lightColors = []
    const count = shared
      ? innerWidth < 680
        ? 1800
        : 4600
      : innerWidth < 680
        ? 3200
        : 8300
    for (let i = 0; i < count; i++) {
      const y = noise(i + 0.9) * 13 - 6.5,
        a = y * 1.65 + noise(i + 0.2) * 5
      const r = (0.48 + noise(i + 0.3) ** 2 * 2.8) * 1.4
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r)
      const color = new T.Color(
        i % 7 === 0 ? '#e8e8ec' : i % 3 === 0 ? '#ff0045' : '#810d2a',
      )
      colors.push(color.r, color.g, color.b)
      const light = new T.Color(i % 7 === 0 ? '#8aa9cf' : i % 3 === 0 ? '#008cff' : '#1e3a8a')
      lightColors.push(light.r, light.g, light.b)
    }
    geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute(positions, 3),
    )
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.setAttribute('lightColor', new T.Float32BufferAttribute(lightColors, 3))
    return geometry
  }, [shared])
  const particleUniforms = useMemo(
    () => ({
      lightTheme: { value: 0 },
      elapsed: { value: 0 },
      ambient: { value: shared ? 1 : 0 },
      travel: { value: 0 },
      velocity: { value: 0 },
      pixelRatio: { value: 1 },
    }),
    [shared],
  )

  const material = useRef<T.ShaderMaterial>(null)
  const scroll = useRef({ last: null as number | null, travel: 0, velocity: 0 })
  useEffect(() => () => particles.dispose(), [particles])
  useFrame(({ gl }, delta) => {
    const dt = Math.min(delta, 0.05)
    const state = scroll.current
    if (shared) {
      const y = window.scrollY
      const speed = T.MathUtils.clamp(
        (y - (state.last ?? y)) / Math.max(dt, 0.001) / 1800,
        -1.3,
        1.3,
      )
      state.last = y
      state.velocity = T.MathUtils.damp(state.velocity, speed, 4, dt)
      state.travel += state.velocity * dt
    }
    const flow = motion?.current ?? state
    const uniforms = material.current?.uniforms
    if (!uniforms) return
    uniforms.lightTheme.value = Number(theme.light)
    uniforms.elapsed.value += dt
    uniforms.travel.value = flow.travel
    uniforms.velocity.value = flow.velocity
    uniforms.pixelRatio.value = gl.getPixelRatio()
  })
  return (
    <points geometry={particles} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        uniforms={particleUniforms}
        vertexColors
        transparent
        depthWrite={false}
        blending={theme.light ? T.NormalBlending : T.AdditiveBlending}
        vertexShader={`
            attribute vec3 lightColor;
            uniform float lightTheme;
            uniform float elapsed,travel,velocity,pixelRatio,ambient;
            varying vec3 tint;
            varying float stretch, fade, direction;
            void main(){
              vec3 p = position;
              p.x *= mix(1., 2.25, ambient);
              p.y += ambient * .65 * sin(position.x * 1.3);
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
              fade *= mix(1., .90, ambient);
              tint = mix(color, lightColor, lightTheme);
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
  )
}

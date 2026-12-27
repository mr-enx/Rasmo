import React from 'react'
import { useEditor } from 'tldraw'

function modulate(value, [minIn, maxIn], [minOut, maxOut], clamp = false) {
  const d = maxIn - minIn
  if (d === 0) return minOut
  const result = minOut + ((value - minIn) / d) * (maxOut - minOut)
  if (clamp) {
    if (minOut < maxOut) return Math.max(minOut, Math.min(maxOut, result))
    return Math.max(maxOut, Math.min(minOut, result))
  }
  return result
}

export const CustomGrid = ({ x, y, z, size }) => {
  const editor = useEditor()
  const { gridSteps } = editor.options
  const id = React.useId ? React.useId() : 'grid-' + Math.random().toString(36).slice(2)

  return (
    <svg className="tl-grid" version="1.1" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        {gridSteps.map(({ min, mid, step }, i) => {
          const s = step * size * z
          const xo = 0.5 + x * z
          const yo = 0.5 + y * z
          const gxo = xo > 0 ? xo % s : s + (xo % s)
          const gyo = yo > 0 ? yo % s : s + (yo % s)
          const opacity = z < mid ? modulate(z, [min, mid], [0, 1]) : 1

          return (
            <pattern
              key={i}
              id={`${id}_${step}`.replace(/:/g, '-')}
              width={s}
              height={s}
              patternUnits="userSpaceOnUse"
            >
              <circle className="tl-grid-dot" cx={gxo} cy={gyo} r={1} opacity={opacity} />
            </pattern>
          )
        })}
      </defs>
      {gridSteps.map(({ step }, i) => (
        <rect key={i} width="100%" height="100%" fill={`url(#${id}_${step}`.replace(/:/g, '-') + ')'} />
      ))}
      <circle
         cx={x * z}
         cy={y * z}
         r={2}
         className="tl-grid-dot"
         opacity={1}
         style={{ pointerEvents: 'none' }}
      />
    </svg>
  )
}

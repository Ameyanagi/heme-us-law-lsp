// Project a biconcave surface onto the page. Only draw the mesh facing the
// reader. It stays sharp at any zoom without a canvas or a client-side renderer.
export function cell() {
  const { sin, cos, PI } = Math
  const tilt = 0.93
  function project(t, angle) {
    const r = sin(t)
    const c = cos(t)
    const height = 0.11 + r ** 2 - 0.56 * r ** 4
    const z = c * height
    const dz = -r * height + c * c * (2 * r - 2.24 * r ** 3)
    const x = r * cos(angle)
    const y = r * sin(angle) * cos(tilt) - z * sin(tilt)
    const visible = c * cos(tilt) - dz * sin(tilt) * sin(angle) > 0
    return { point: `${(x * 177).toFixed(1)} ${(y * 177).toFixed(1)}`, visible }
  }
  function curve(samples, sample) {
    let drawing = false
    let path = ""
    for (let i = 0; i <= samples; i++) {
      const { point, visible } = sample(i / samples)
      if (visible) path += (drawing ? "L" : "M") + point
      drawing = visible
    }
    return path
  }
  let mesh = ""
  for (let i = 0; i < 64; i++) {
    mesh += curve(54, u => project(u * PI * 0.81, i * PI / 32))
  }
  for (let i = 1; i <= 37; i++) {
    mesh += curve(120, u => project(i * PI / 48, u * 2 * PI))
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 510 350" fill="none">
    <defs>
      <linearGradient id="ink" x1="0" y1=".7" x2=".94" y2=".18">
        <stop stop-color="#d3113c"/><stop offset=".5" stop-color="#ff3e58"/><stop offset="1" stop-color="#d51338"/>
      </linearGradient>
    </defs>
    <g transform="translate(255 175) rotate(-22)">
      <g stroke="#eb304b" opacity=".52" stroke-width=".85">
        <ellipse rx="219" ry="143" stroke-dasharray="2.5 5"/>
        <path d="M-248 0h50m396 0h50M0-169v32M0 137v32"/>
        <circle cx="-219" r="3" fill="#ed2445"/><circle cx="219" r="3" fill="#ed2445"/>
      </g>
      <path d="${mesh}" stroke="url(#ink)" stroke-width="1.13" stroke-linejoin="round" stroke-linecap="round"/>
    </g>
  </svg>`
}

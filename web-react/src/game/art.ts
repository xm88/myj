/** 登录与角色创建用到的徽章图标。完整素材表留给后续地图迁移。 */

const artVersion = '?v=q2'

const files = {
  sword: `/art/fi-icon-sword.jpg${artVersion}`,
  great: `/art/fi-icon-great.jpg${artVersion}`,
  staff: `/art/fi-icon-staff.jpg${artVersion}`,
  bow: `/art/fi-icon-bow.jpg${artVersion}`,
} as const

function keyMagenta(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return canvas
  context.drawImage(img, 0, 0)
  const frame = context.getImageData(0, 0, canvas.width, canvas.height)
  const px = frame.data
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] ?? 0
    const g = px[i + 1] ?? 0
    const b = px[i + 2] ?? 0
    if (g < 90 && r > 140 && b > 70 && r > g + 70 && b > g + 40 && b > r * 0.4) {
      const strength = Math.min(r, b) - g
      px[i + 3] = strength > 80 ? 0 : Math.round(255 * (1 - strength / 80))
    }
  }
  context.putImageData(frame, 0, 0)
  return canvas
}

const iconUrlCache = new Map<string, string>()

export function medalUrl(src: string): Promise<string> {
  const cached = iconUrlCache.get(src)
  if (cached) return Promise.resolve(cached)
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const url = keyMagenta(img).toDataURL('image/png')
      iconUrlCache.set(src, url)
      resolve(url)
    }
    img.onerror = () => resolve(src)
    img.src = src
  })
}

export const weaponIcon: Record<string, string> = {
  sword_shield: files.sword,
  greatsword: files.great,
  staff: files.staff,
  bow: files.bow,
}

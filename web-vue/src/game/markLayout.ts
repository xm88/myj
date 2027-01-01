/** 动作标记在场景里的位置。只做算术，不读 DOM，方便单测和批量排。 */

export type MarkPlacement = 'above' | 'below' | 'side'

export interface MarkLayoutInput {
  sceneW: number
  sceneH: number
  actorX: number
  actorY: number
  nameplateTop: number
  nameplateBottom: number
  figureBottom: number
  slotCount: number
  scenePad?: number
  markW?: number
  markH?: number
  gap?: number
  nameGap?: number
  maxCols?: number
  maxRows?: number
}

export interface MarkLayout {
  visible: boolean
  placement: MarkPlacement
  left: number
  top: number
  width: number
  height: number
  cols: number
  rows: number
  shiftX: number
}

export const MARK_NAME_GAP = 8
export const MARK_MAX_COLS = 4
export const MARK_MAX_ROWS = 2
export const MARK_CELL_W = 26
export const MARK_CELL_H = 20
export const MARK_GAP = 4
export const MARK_SCENE_PAD = 4

export const FIGURE_H = 80
export const FIGURE_W = 62
export const MOUNT_EXTRA_H = 26
export const NAMEPLATE_H = 24
export const TITLE_H = 16

export function estimateActorBox(input: {
  actorX: number
  actorY: number
  mounted?: boolean
  titled?: boolean
}) {
  const figureH = FIGURE_H + (input.mounted ? MOUNT_EXTRA_H : 0)
  const nameH = NAMEPLATE_H + (input.titled ? TITLE_H : 0)
  const figureBottom = input.actorY
  const nameplateBottom = figureBottom - figureH
  const nameplateTop = nameplateBottom - nameH
  return {
    figureBottom,
    nameplateBottom,
    nameplateTop,
    figureW: FIGURE_W,
  }
}

export function actorFullyOffscreen(actorX: number, actorY: number, sceneW: number, sceneH: number, figureW = FIGURE_W, figureH = FIGURE_H) {
  const left = actorX - figureW / 2
  const right = actorX + figureW / 2
  const top = actorY - figureH
  const bottom = actorY
  return right < 0 || left > sceneW || bottom < 0 || top > sceneH
}

function clamp(value: number, min: number, max: number) {
  if (max < min) return min
  return Math.min(max, Math.max(min, value))
}

function gridSize(slotCount: number, sceneW: number, pad: number, markW: number, markH: number, gap: number, maxCols: number, maxRows: number) {
  const slots = Math.max(0, Math.min(slotCount, maxCols * maxRows))
  if (!slots) return { cols: 0, rows: 0, width: 0, height: 0 }
  const avail = Math.max(markW, sceneW - pad * 2)
  const fitCols = Math.max(1, Math.floor((avail + gap) / (markW + gap)))
  const cols = Math.max(1, Math.min(maxCols, fitCols, slots))
  const rows = Math.min(maxRows, Math.ceil(slots / cols))
  return {
    cols,
    rows,
    width: cols * markW + (cols - 1) * gap,
    height: rows * markH + (rows - 1) * gap,
  }
}

function fitsVertically(top: number, height: number, sceneH: number, pad: number) {
  return top >= pad && top + height <= sceneH - pad
}

/** 按场景高宽和角色投影位置排标记。人完全离开视野时不把标记吸到边上。 */
export function layoutActionMarks(input: MarkLayoutInput): MarkLayout {
  const pad = input.scenePad ?? MARK_SCENE_PAD
  const markW = input.markW ?? MARK_CELL_W
  const markH = input.markH ?? MARK_CELL_H
  const gap = input.gap ?? MARK_GAP
  const nameGap = input.nameGap ?? MARK_NAME_GAP
  const maxCols = input.maxCols ?? MARK_MAX_COLS
  const maxRows = input.maxRows ?? MARK_MAX_ROWS
  const hidden: MarkLayout = {
    visible: false,
    placement: 'above',
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    cols: 0,
    rows: 0,
    shiftX: 0,
  }
  if (input.slotCount <= 0) return hidden
  if (actorFullyOffscreen(input.actorX, input.actorY, input.sceneW, input.sceneH)) return hidden

  const grid = gridSize(input.slotCount, input.sceneW, pad, markW, markH, gap, maxCols, maxRows)
  const centerLeft = input.actorX - grid.width / 2
  const aboveTop = input.nameplateTop - nameGap - grid.height
  const belowTop = input.figureBottom + nameGap
  const sideTop = clamp(input.nameplateTop, pad, input.sceneH - pad - grid.height)
  const sideRight = input.actorX + FIGURE_W / 2 + nameGap
  const sideLeft = input.actorX - FIGURE_W / 2 - nameGap - grid.width

  let placement: MarkPlacement = 'above'
  let left = centerLeft
  let top = aboveTop

  if (!fitsVertically(aboveTop, grid.height, input.sceneH, pad)) {
    if (fitsVertically(belowTop, grid.height, input.sceneH, pad)) {
      placement = 'below'
      top = belowTop
    } else {
      placement = 'side'
      top = sideTop
      const rightFits = sideRight + grid.width <= input.sceneW - pad
      left = rightFits ? sideRight : sideLeft
    }
  }

  const clampedLeft = clamp(left, pad, input.sceneW - pad - grid.width)
  const shiftX = clampedLeft - centerLeft
  return {
    visible: true,
    placement,
    left: clampedLeft,
    top: clamp(top, pad, Math.max(pad, input.sceneH - pad - grid.height)),
    width: grid.width,
    height: grid.height,
    cols: grid.cols,
    rows: grid.rows,
    shiftX: placement === 'side' ? clampedLeft - input.actorX : shiftX,
  }
}

/** 茶席、表情仍贴名牌。标记在上方时把它们再抬高，避免叠在一起。 */
export function markStackLift(layout: MarkLayout, nameGap = MARK_NAME_GAP) {
  if (!layout.visible || layout.placement !== 'above') return 0
  return layout.height + nameGap
}

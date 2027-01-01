<script setup lang="ts">
/** 随人物移动的动作标记。只负责折行、溢出汇总和落点，不接收点击。 */
import { computed } from 'vue'
import type { ActionMark } from '../game/actionMarks'
import type { MarkLayout } from '../game/markLayout'

const props = defineProps<{
  marks: ActionMark[]
  extra?: number
  layout: MarkLayout
  actorKey?: string
}>()

const extra = computed(() => Number(props.extra) || 0)
const style = computed(() => {
  const layout = props.layout
  return {
    left: `${layout.left}px`,
    top: `${layout.top}px`,
    width: `${layout.width}px`,
    gridTemplateColumns: `repeat(${Math.max(1, layout.cols)}, minmax(0, 1fr))`,
  }
})
</script>

<template>
  <span
    v-if="layout.visible && (marks.length || extra)"
    class="action-marks"
    :class="'is-' + layout.placement"
    :style="style"
    data-action-marks
    :data-actor="actorKey || 'self'"
    :data-placement="layout.placement"
    :data-extra="extra || undefined"
    aria-hidden="true"
  >
    <span
      v-for="mark in marks"
      :key="mark.id"
      class="emote-bubble"
      :data-mark-id="mark.id"
    >{{ mark.text }}</span>
    <span v-if="extra" class="emote-bubble action-more" data-mark-id="+n">+{{ extra }}</span>
  </span>
</template>

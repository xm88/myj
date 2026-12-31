<script setup lang="ts">
/** 平面角色：同一套参数画在地图、对话和战斗里。 */

import { computed } from 'vue'
import { rankLabel, shadeColor, type Face, type Look } from '../game/look'

const props = withDefaults(defineProps<{
  look: Look
  facing?: Face
  step?: boolean
  pip?: boolean
}>(), {
  facing: 'down',
  step: false,
  pip: false,
})

const shade = computed(() => shadeColor(props.look.coat, -42))
const back = computed(() => props.facing === 'up')
const side = computed(() => props.facing === 'left' || props.facing === 'right')
const eyes = computed(() => props.facing !== 'up' && props.look.hat !== 'helm')
const cut = computed(() => props.look.cut || 'robe')
/** 左右走时身体收窄，武器留在外侧，侧身才看得清。 */
const pose = computed(() => (side.value && props.look.body === 'human' ? 'translate(34 0) scale(0.9 1) translate(-30 0)' : undefined))
const bulk = computed(() => {
  if (props.look.bulk === 'wide') return 'translate(32 0) scale(1.16 1) translate(-32 0)'
  if (props.look.bulk === 'slim') return 'translate(32 0) scale(0.86 1) translate(-32 0)'
  return undefined
})
const pipText = computed(() => (props.pip ? rankLabel(props.look.rank) : ''))
const ink = '#2a1810'
</script>

<template>
  <span
    class="actor"
    :class="[{ step, idle: !step, ['rank-' + look.rank]: look.rank !== 'normal', ['face-' + facing]: true, side, back }]"
    :data-body="look.body"
    :data-hat="look.hat"
    :data-tool="look.tool"
    :data-cut="cut"
    :data-prop="look.prop"
    :data-face="facing"
    aria-hidden="true"
  >
    <span class="flip" :class="{ left: facing === 'left' }">
      <svg class="fig" viewBox="0 0 64 80">
        <ellipse cx="32" cy="75" rx="16" ry="3.6" fill="#1c140c" opacity="0.4" />
        <ellipse v-if="look.rank === 'elite'" cx="32" cy="73" rx="18" ry="5.2" fill="rgba(231,180,35,0.28)" stroke="#e7b423" stroke-width="3.4" />
        <ellipse v-if="look.rank === 'boss'" cx="32" cy="73" rx="20" ry="5.6" fill="rgba(141,46,36,0.35)" stroke="#e7c56a" stroke-width="3.6" />
        <ellipse v-if="look.rank === 'world'" cx="32" cy="73" rx="20" ry="5.4" fill="rgba(126,176,212,0.28)" stroke="#7eb0d4" stroke-width="3.4" />
        <polygon v-if="look.rank === 'boss'" points="32,0 40,11 32,8 24,11" fill="#e7c56a" />

        <g v-if="look.body === 'human'">
          <g :transform="pose">
          <path v-if="look.cape" d="M17 42 Q8 58 15 72 H49 Q56 58 47 42 Z" :fill="back ? look.coat : shade" :stroke="ink" stroke-width="1.2" />
          <g :transform="bulk">
            <g class="legs">
              <rect class="leg-a" :x="side ? 27 : 23.5" y="61" width="5.2" :height="cut === 'long' ? 7 : 9" rx="2" :fill="shade" :stroke="ink" stroke-width="0.6" />
              <rect class="leg-b" :x="side ? 33.5 : 35.2" y="61" width="5.2" :height="cut === 'long' ? 7 : 9" rx="2" :fill="shade" :stroke="ink" stroke-width="0.6" />
              <ellipse class="leg-a" :cx="side ? 29.6 : 26.2" cy="71.2" rx="5.4" ry="2.5" fill="#3a2418" :stroke="ink" stroke-width="0.8" />
              <ellipse class="leg-b" :cx="side ? 36.2 : 37.8" cy="71.2" rx="5.4" ry="2.5" fill="#3a2418" :stroke="ink" stroke-width="0.8" />
            </g>
            <g class="torso">
              <path v-if="cut === 'long'" d="M20 41 Q15 48 16 70 Q24 76 32 76 Q40 76 48 70 Q49 48 44 41 Q36 48 32 48 Q28 48 20 41 Z" :fill="look.coat" :stroke="ink" stroke-width="1.3" />
              <path v-else-if="cut === 'coat'" d="M20 41 Q16 48 17 68 Q24 73 32 73 Q40 73 47 68 Q48 48 44 41 Q36 47 32 47 Q28 47 20 41 Z" :fill="look.coat" :stroke="ink" stroke-width="1.3" />
              <path v-else-if="cut === 'tunic'" d="M22 42 Q18 47 20 60 Q25 66 32 66 Q39 66 44 60 Q46 47 42 42 Q36 47 32 47 Q28 47 22 42 Z" :fill="look.coat" :stroke="ink" stroke-width="1.3" />
              <path v-else d="M21 41 Q16 46 18 62 Q24 69 32 69 Q40 69 46 62 Q48 46 43 41 Q36 48 32 48 Q28 48 21 41 Z" :fill="look.coat" :stroke="ink" stroke-width="1.3" />
              <path v-if="cut === 'coat' && !back" d="M26 42 L32 52 L38 42" fill="none" :stroke="look.trim" stroke-width="1.6" />
              <path v-if="cut === 'long' && !back" d="M27 44 H37 L35 54 H29 Z" :fill="look.trim" />
              <path v-else-if="!back && cut !== 'armor'" d="M26 45 H38 L36 51 H28 Z" :fill="look.trim" />
              <path v-if="cut === 'apron'" d="M24 48 H40 L42 66 H22 Z" :fill="look.trim" :stroke="ink" stroke-width="0.8" />
              <path v-if="cut === 'apron'" d="M26 48 V66 M38 48 V66" :stroke="shade" stroke-width="0.7" />
              <g v-if="cut === 'vest'">
                <path d="M22 43 L26 66 H22 L20 46 Z" :fill="shade" :stroke="ink" stroke-width="0.7" />
                <path d="M42 43 L38 66 H42 L44 46 Z" :fill="shade" :stroke="ink" stroke-width="0.7" />
                <path v-if="!back" d="M28 44 H36 V64 H28 Z" :fill="look.trim" />
              </g>
              <g v-if="cut === 'armor'">
                <path d="M20 44 H44 L42 58 H22 Z" :fill="shade" :stroke="ink" stroke-width="0.9" />
                <rect x="27" y="46" width="10" height="8" rx="1" :fill="look.trim" :stroke="ink" stroke-width="0.6" />
                <ellipse cx="18" cy="46" rx="5" ry="3.4" :fill="shade" :stroke="ink" stroke-width="0.8" />
                <ellipse cx="46" cy="46" rx="5" ry="3.4" :fill="shade" :stroke="ink" stroke-width="0.8" />
              </g>
              <rect v-if="look.sash" x="22" y="51.5" width="20" height="3.4" rx="1.2" :fill="look.sash" :stroke="ink" stroke-width="0.7" />
              <circle v-if="look.prop === 'badge' && !back" cx="32" cy="50" r="2.4" :fill="look.trim" :stroke="ink" stroke-width="0.6" />
              <rect v-if="!side" class="arm-a" x="13" y="45" width="8.2" height="12" rx="3.2" :fill="look.coat" :stroke="ink" stroke-width="1" />
              <rect class="arm-b" :x="side ? 40 : 42.8" y="45" width="8.2" height="12" rx="3.2" :fill="look.coat" :stroke="ink" stroke-width="1" />
              <circle v-if="!side" cx="17" cy="57.4" r="2.3" :fill="look.skin" :stroke="ink" stroke-width="0.6" />
              <circle :cx="side ? 44.2 : 47" cy="57.4" r="2.3" :fill="look.skin" :stroke="ink" stroke-width="0.6" />
            </g>
          </g>
          <rect x="29" y="38" width="6" height="5" rx="1.4" :fill="look.skin" />
          <ellipse v-if="look.ears === 'fin'" cx="18" cy="28" rx="3.2" ry="6" :fill="look.trim" :stroke="ink" stroke-width="0.8" />
          <ellipse v-if="look.ears === 'fin'" cx="46" cy="28" rx="3.2" ry="6" :fill="look.trim" :stroke="ink" stroke-width="0.8" />
          <ellipse v-if="!side && look.hat !== 'hood' && look.hat !== 'helm'" cx="18.4" cy="27" rx="2.2" ry="3.1" :fill="look.skin" :stroke="ink" stroke-width="0.7" />
          <ellipse v-if="look.hat !== 'hood' && look.hat !== 'helm'" :cx="side ? 44.8 : 45.6" cy="27" rx="2.2" ry="3.1" :fill="look.skin" :stroke="ink" stroke-width="0.7" />
          <ellipse :cx="side ? 34 : 32" cy="26" :rx="side ? 12.2 : 14" ry="14" :fill="back ? look.hair : look.skin" :stroke="ink" stroke-width="1.4" />
          <path v-if="side && !back" d="M44 25 Q49 27 44 30" :fill="look.skin" :stroke="ink" stroke-width="0.8" />
          <path v-if="!back && look.hairdo !== 'bald' && look.hat !== 'hood'" d="M19 24 Q22 11 32 11 Q43 11 45 24 Q38 17 32 18 Q26 17 19 24" :fill="look.hair" />
          <path v-if="back && look.hairdo !== 'bald'" d="M19 22 Q20 12 32 11 Q44 12 45 22 Q45 34 32 36 Q19 34 19 22" :fill="look.hair" />
          <path v-if="look.hairdo === 'grey' && !back" d="M20 22 Q18 30 21 34" :stroke="look.hair" stroke-width="2.2" fill="none" />
          <path v-if="look.hairdo === 'grey' && !back && !side" d="M44 22 Q46 30 43 34" :stroke="look.hair" stroke-width="2.2" fill="none" />
          <circle v-if="look.hairdo === 'bun'" :cx="side ? 28 : 32" cy="10.5" r="4.4" :fill="look.hair" :stroke="ink" stroke-width="1" />
          <ellipse v-if="look.hairdo === 'pony'" :cx="side ? 24 : 47" cy="31" rx="4.2" ry="8" :fill="look.hair" :stroke="ink" stroke-width="1" />
          <ellipse v-if="look.hairdo === 'bald' && !back" cx="32" cy="18" rx="6" ry="2.2" fill="#fff8ea" opacity="0.28" />
          <ellipse v-if="look.beard === 'chin' && !back" :cx="side ? 38 : 32" cy="36.4" rx="6" ry="3.2" :fill="look.hair" />
          <path v-if="look.beard === 'full' && !back" d="M21 30 Q19 43 32 47 Q45 43 43 30 Q36 37 32 37 Q28 37 21 30" :fill="look.hair" :stroke="ink" stroke-width="0.8" />
          <g v-if="look.hat === 'cap'">
            <ellipse :cx="side ? 34 : 32" cy="16" rx="12.4" ry="3.1" :fill="shade" />
            <path d="M21 16 Q32 3 43 16 Z" :fill="look.coat" :stroke="ink" stroke-width="1" />
            <path v-if="side" d="M40 16 H50" :stroke="ink" stroke-width="1.4" />
          </g>
          <g v-else-if="look.hat === 'wide'">
            <ellipse :cx="side ? 34 : 32" cy="16.2" rx="19" ry="3.5" :fill="look.coat" :stroke="ink" stroke-width="1" />
            <path d="M23 16 Q32 1 41 16 Z" :fill="shade" :stroke="ink" stroke-width="1" />
          </g>
          <g v-else-if="look.hat === 'hood'">
            <path d="M15 33 Q13 7 32 5 Q51 7 49 33 Q32 21 15 33" :fill="look.coat" :stroke="ink" stroke-width="1.2" />
            <ellipse v-if="!back" :cx="side ? 35 : 32" cy="28" rx="8.2" ry="7.2" :fill="look.skin" />
          </g>
          <g v-else-if="look.hat === 'helm'">
            <path d="M19 29 Q19 9 32 7 Q45 9 45 29 Z" :fill="shade" :stroke="ink" stroke-width="1.2" />
            <rect x="21" y="23.5" width="22" height="4.2" rx="1" :fill="look.trim" />
            <rect v-if="look.prop === 'lamp'" x="29" y="8" width="6" height="5" rx="1" fill="#f6e2a8" :stroke="ink" stroke-width="0.6" />
          </g>
          <g v-else-if="look.hat === 'straw'">
            <ellipse :cx="side ? 34 : 32" cy="18" rx="18.5" ry="3.3" fill="#f3d78a" :stroke="ink" stroke-width="1" />
            <path d="M25 18 Q32 5 39 18 Z" fill="#e6c56a" :stroke="ink" stroke-width="1" />
            <rect x="29" y="12" width="6" height="3" :fill="look.trim" />
          </g>
          <g v-else-if="look.hat === 'band'">
            <rect x="19.5" y="19.5" width="25" height="4.2" rx="1.2" :fill="look.trim" :stroke="ink" stroke-width="0.8" />
          </g>
          <g v-else-if="look.hat === 'officer'">
            <rect x="21.5" y="5.5" width="21" height="9.2" rx="1" :fill="look.coat" :stroke="ink" stroke-width="1" />
            <ellipse :cx="side ? 34 : 32" cy="16" rx="14.4" ry="3.3" :fill="shade" :stroke="ink" stroke-width="1" />
            <rect x="21.5" y="12" width="21" height="2.5" :fill="look.trim" />
          </g>
          <g v-else-if="look.hat === 'tall'">
            <rect x="24.5" y="1.5" width="15" height="14.5" rx="1" :fill="look.coat" :stroke="ink" stroke-width="1" />
            <ellipse :cx="side ? 34 : 32" cy="16" rx="10.4" ry="2.9" :fill="shade" :stroke="ink" stroke-width="1" />
            <rect x="24.5" y="12" width="15" height="2.5" :fill="look.trim" />
          </g>
          <g v-if="eyes">
            <path v-if="!side" d="M23.4 23.2 Q26.5 21.6 29.4 23.2" fill="none" :stroke="ink" stroke-width="1" stroke-linecap="round" />
            <path :d="side ? 'M37.2 23.2 Q40.2 21.6 43 23.4' : 'M34.6 23.2 Q37.5 21.6 40.6 23.2'" fill="none" :stroke="ink" stroke-width="1" stroke-linecap="round" />
            <ellipse v-if="!side" cx="26.5" cy="27.2" rx="2.6" ry="3.1" fill="#24180f" />
            <ellipse :cx="side ? 40.2 : 37.5" cy="27.2" rx="2.6" ry="3.1" fill="#24180f" />
            <circle v-if="!side" cx="27.3" cy="26.1" r="0.85" fill="#fff8ea" />
            <circle :cx="side ? 41 : 38.3" cy="26.1" r="0.85" fill="#fff8ea" />
            <path v-if="!side" d="M31.2 29.4 L32 31.2 L32.8 29.4" fill="none" :stroke="shadeColor(look.skin, -36)" stroke-width="0.9" />
            <path :d="side ? 'M36.4 33.2 Q39.4 35.2 42.2 33.2' : 'M29 33.2 Q32 35.4 35 33.2'" fill="none" stroke="#c46a62" stroke-width="1.05" stroke-linecap="round" />
            <ellipse v-if="look.blush && !side" cx="22" cy="31.2" rx="2.3" ry="1.35" fill="#e7a0a0" opacity="0.9" />
            <ellipse v-if="look.blush" :cx="side ? 43.4 : 42" cy="31.2" rx="2.3" ry="1.35" fill="#e7a0a0" opacity="0.9" />
          </g>
          </g>
          <g v-if="look.tool === 'sword'">
            <path d="M7 35 L16 33 L18.4 50 L12 57 L5.4 48 Z" :fill="look.trim" :stroke="shade" stroke-width="1" />
            <rect x="50" y="28" width="3.2" height="22" rx="0.6" fill="#d5dbe3" :stroke="ink" stroke-width="0.6" />
            <rect x="46.6" y="48" width="10" height="2.4" :fill="look.trim" :stroke="ink" stroke-width="0.5" />
            <rect x="50.6" y="50.2" width="2" height="6.4" :fill="look.hair" />
          </g>
          <g v-else-if="look.tool === 'great'">
            <rect x="48.6" y="14" width="4.8" height="42" rx="0.8" fill="#d5dbe3" :stroke="ink" stroke-width="0.6" />
            <rect x="45.6" y="50" width="10.6" height="2.8" :fill="look.trim" />
            <rect x="50" y="52.4" width="2.5" height="7.2" :fill="look.hair" />
          </g>
          <g v-else-if="look.tool === 'hammer'">
            <rect x="51" y="30" width="2.6" height="30" :fill="look.hair" :stroke="ink" stroke-width="0.5" />
            <rect x="42.5" y="21" width="17" height="11" rx="1.2" fill="#8d949c" :stroke="ink" stroke-width="0.8" />
          </g>
          <g v-else-if="look.tool === 'staff'">
            <rect x="50" y="8" width="2.6" height="58" :fill="look.hair" :stroke="ink" stroke-width="0.5" />
            <circle cx="51.3" cy="9" r="4.4" :fill="look.trim" :stroke="ink" stroke-width="0.7" />
            <path d="M51.3 13.2 L49 20 L53.6 20 Z" :fill="look.trim" />
          </g>
          <g v-else-if="look.tool === 'bow'">
            <path d="M48 22 Q63 44 48 66" fill="none" :stroke="look.coat" stroke-width="2.6" />
            <path d="M48 22 L48 66" stroke="#f3e2b8" stroke-width="1.1" />
          </g>
          <g v-else-if="look.tool === 'book'">
            <rect x="45.5" y="39" width="13" height="15" rx="1" :fill="look.trim" :stroke="ink" stroke-width="0.7" />
            <path d="M52 39 V54" :stroke="shade" stroke-width="1" />
          </g>
          <g v-else-if="look.tool === 'pack'">
            <rect x="45.5" y="39" width="13" height="15" rx="2" :fill="shade" :stroke="ink" stroke-width="0.8" />
            <rect x="45.5" y="39" width="13" height="4.2" :fill="look.trim" />
          </g>
          <g v-else-if="look.tool === 'rod'">
            <path d="M46 47 L61 16" :stroke="look.hair" stroke-width="2.2" fill="none" stroke-linecap="round" />
            <path d="M61 16 Q65.4 16 63 23" fill="none" stroke="#d5dbe3" stroke-width="1.5" />
          </g>
          <g v-else-if="look.tool === 'pick'">
            <path d="M48 55 L59 29" :stroke="look.hair" stroke-width="2.3" fill="none" />
            <path d="M52 33 L63 25 L58.4 38 Z" fill="#8d949c" :stroke="ink" stroke-width="0.6" />
          </g>
          <g v-else-if="look.tool === 'lantern'">
            <rect x="50" y="28" width="2.3" height="37" :fill="look.hair" />
            <rect x="45.6" y="13" width="11" height="13" rx="1.2" fill="#f6e2a8" :stroke="ink" stroke-width="0.7" />
            <path d="M47.6 13 H54.6 L51.1 7 Z" :fill="shade" />
          </g>
          <g v-if="look.prop === 'quiver'">
            <rect x="8" y="34" width="6" height="16" rx="1.4" :fill="shade" :stroke="ink" stroke-width="0.7" />
            <path d="M9.4 34 L11 26 M12.2 34 L14 27" stroke="#f3e2b8" stroke-width="1" />
          </g>
          <g v-else-if="look.prop === 'gavel'">
            <rect x="6.4" y="40" width="2.2" height="16" :fill="look.hair" />
            <rect x="3.2" y="36" width="8.6" height="5" rx="0.8" :fill="look.trim" :stroke="ink" stroke-width="0.6" />
          </g>
          <g v-else-if="look.prop === 'basket'">
            <path d="M6 50 Q11 44 16 50 L15 60 H7 Z" :fill="look.trim" :stroke="ink" stroke-width="0.7" />
            <path d="M8 50 Q11 46 14 50" fill="none" :stroke="ink" stroke-width="0.8" />
          </g>
          <g v-else-if="look.prop === 'net'">
            <path d="M6 42 Q12 38 16 46 Q12 56 6 52 Z" fill="none" :stroke="look.trim" stroke-width="1.2" />
            <path d="M8 44 L14 50 M14 44 L8 50" :stroke="look.trim" stroke-width="0.7" />
          </g>
        </g>

        <g v-else-if="look.body === 'blob'" class="blob">
          <ellipse cx="32" cy="56" rx="18" ry="14" :fill="look.coat" :stroke="ink" stroke-width="1.3" />
          <ellipse cx="32" cy="60" rx="10" ry="6" :fill="look.trim" opacity="0.72" />
          <ellipse cx="24" cy="50" rx="4" ry="2.6" fill="#fff8ea" opacity="0.55" />
          <g v-if="eyes">
            <circle cx="26" cy="56" r="1.7" fill="#24180f" />
            <circle cx="37" cy="56" r="1.7" fill="#24180f" />
            <path d="M28 61 Q32 64 36 61" fill="none" stroke="#24180f" stroke-width="1.1" />
          </g>
        </g>

        <g v-else-if="look.body === 'quad'" :transform="bulk">
          <ellipse v-if="look.bulk === 'wide' && look.ears === 'point'" cx="40" cy="46" rx="9" ry="7" :fill="shade" :stroke="ink" stroke-width="0.8" />
          <path v-if="look.tail" d="M16 52 Q4 46 10 36" :stroke="look.coat" :stroke-width="look.fluff ? 4 : 3" fill="none" stroke-linecap="round" />
          <ellipse v-if="look.fluff" cx="8" cy="34" rx="5" ry="4" :fill="look.trim" :stroke="ink" stroke-width="0.6" />
          <ellipse cx="30" cy="52" rx="16" ry="11" :fill="look.coat" :stroke="ink" stroke-width="1.2" />
          <ellipse cx="32" cy="56" rx="9" ry="5.5" :fill="look.trim" opacity="0.85" />
          <rect class="leg-a" x="18" y="58" width="4.2" height="12" rx="1.4" :fill="shade" />
          <rect class="leg-b" x="26" y="58" width="4.2" height="12" rx="1.4" :fill="shade" />
          <rect class="leg-b" x="36" y="58" width="4.2" height="12" rx="1.4" :fill="shade" />
          <rect class="leg-a" x="44" y="58" width="4.2" height="12" rx="1.4" :fill="shade" />
          <ellipse v-if="look.ears === 'long'" cx="44" cy="30" rx="2.3" ry="9" :fill="look.coat" :stroke="ink" stroke-width="0.7" />
          <ellipse v-if="look.ears === 'long'" cx="51" cy="30" rx="2.3" ry="9" :fill="look.coat" :stroke="ink" stroke-width="0.7" />
          <circle cx="48" cy="44" r="9" :fill="look.coat" :stroke="ink" stroke-width="1.1" />
          <polygon v-if="look.ears === 'point'" points="42,38 47,24 52,38" :fill="look.coat" :stroke="ink" stroke-width="0.7" />
          <circle v-if="look.ears === 'round'" cx="44" cy="36" r="3.5" :fill="look.coat" :stroke="ink" stroke-width="0.7" />
          <circle v-if="look.ears === 'round'" cx="44" cy="36" r="1.6" :fill="look.skin" />
          <ellipse :cx="look.snout === 'long' ? 57 : 55" cy="48" :rx="look.snout === 'long' ? 7 : 4.4" ry="3.3" :fill="look.trim" :stroke="ink" stroke-width="0.6" />
          <polygon v-if="look.ears === 'horn'" points="52,50 55,60 58,50" fill="#f4ead2" />
          <polygon v-if="look.ears === 'horn'" points="58,49 62,58 64,48" fill="#f4ead2" />
          <circle v-if="eyes" cx="50" cy="42" r="1.35" fill="#24180f" />
          <path v-if="look.hat === 'helm'" d="M40 44 Q40 32 48 31 Q56 32 56 44 Z" :fill="shade" :stroke="ink" stroke-width="0.8" />
        </g>

        <g v-else-if="look.body === 'shroom'" :transform="bulk">
          <rect x="27" y="50" width="10" height="20" rx="4" :fill="look.trim" :stroke="ink" stroke-width="0.8" />
          <ellipse cx="32" cy="44" rx="20" ry="13" :fill="look.coat" :stroke="ink" stroke-width="1.2" />
          <ellipse cx="22" cy="42" rx="3.2" ry="2.2" fill="#fff8ea" opacity="0.8" />
          <ellipse cx="36" cy="36" rx="2.8" ry="2" fill="#fff8ea" opacity="0.75" />
          <ellipse cx="42" cy="46" rx="2.2" ry="1.6" fill="#fff8ea" opacity="0.6" />
          <g v-if="eyes">
            <circle cx="28" cy="50" r="1.35" fill="#24180f" />
            <circle cx="36" cy="50" r="1.35" fill="#24180f" />
          </g>
        </g>

        <g v-else-if="look.body === 'bloom'">
          <rect x="30" y="52" width="4" height="18" rx="2" :fill="look.trim" :stroke="ink" stroke-width="0.6" />
          <ellipse cx="16" cy="48" rx="10" ry="5.5" :fill="look.coat" :stroke="ink" stroke-width="0.8" />
          <ellipse cx="48" cy="48" rx="10" ry="5.5" :fill="look.coat" :stroke="ink" stroke-width="0.8" />
          <ellipse cx="32" cy="36" rx="7" ry="10" :fill="look.coat" :stroke="ink" stroke-width="0.8" />
          <circle cx="32" cy="46" r="4" :fill="look.trim" />
        </g>

        <g v-else-if="look.body === 'bird'" :transform="bulk">
          <polygon points="14,46 4,40 6,52" :fill="look.coat" :stroke="ink" stroke-width="0.7" />
          <ellipse cx="32" cy="50" rx="14" ry="9" :fill="look.coat" :stroke="ink" stroke-width="1.1" />
          <ellipse class="wing" cx="30" cy="50" rx="11" ry="5" :fill="shade" />
          <circle cx="44" cy="44" r="7" :fill="look.coat" :stroke="ink" stroke-width="1" />
          <polygon v-if="look.ears === 'point'" points="40,40 44,30 48,40" :fill="look.coat" />
          <polygon :points="look.snout === 'long' ? '48,44 62,47 48,51' : '48,45 58,47 48,50'" fill="#e7b15a" :stroke="ink" stroke-width="0.5" />
          <circle v-if="eyes" cx="46" cy="43" r="1.2" fill="#24180f" />
          <rect class="leg-a" x="28" y="58" width="2" height="12" :fill="shade" />
          <rect class="leg-b" x="36" y="58" width="2" height="12" :fill="shade" />
        </g>

        <g v-else-if="look.body === 'crab'" :transform="bulk">
          <ellipse cx="32" cy="54" rx="14" ry="9" :fill="look.coat" :stroke="ink" stroke-width="1.1" />
          <circle cx="12" cy="48" r="6.2" :fill="shade" :stroke="ink" stroke-width="0.8" />
          <circle cx="52" cy="48" r="6.2" :fill="shade" :stroke="ink" stroke-width="0.8" />
          <circle cx="8" cy="44" r="3" :fill="look.coat" />
          <circle cx="56" cy="44" r="3" :fill="look.coat" />
          <rect class="leg-a" x="20" y="60" width="3" height="9" :fill="shade" />
          <rect class="leg-b" x="28" y="62" width="3" height="8" :fill="shade" />
          <rect class="leg-a" x="34" y="62" width="3" height="8" :fill="shade" />
          <rect class="leg-b" x="41" y="60" width="3" height="9" :fill="shade" />
          <circle cx="26" cy="40" r="1.5" fill="#24180f" />
          <circle cx="38" cy="40" r="1.5" fill="#24180f" />
        </g>

        <g v-else-if="look.body === 'coil'">
          <path d="M14 64 C30 64 28 50 18 46 C8 40 22 30 36 34 C52 38 46 54 36 56 C30 57 50 66 58 52" :stroke="look.coat" stroke-width="7" fill="none" stroke-linecap="round" />
          <circle cx="56" cy="46" r="6" :fill="look.coat" :stroke="ink" stroke-width="0.8" />
          <circle v-if="eyes" cx="58" cy="45" r="1.3" fill="#24180f" />
          <polygon points="62,47 68,45 62,52" fill="#e07a6a" />
        </g>

        <g v-else-if="look.body === 'block'" :transform="bulk">
          <rect x="16" y="56" width="32" height="14" rx="2" :fill="look.coat" :stroke="ink" stroke-width="1" />
          <rect x="20" y="42" width="24" height="16" rx="2" :fill="shade" :stroke="ink" stroke-width="1" />
          <rect x="24" y="26" width="16" height="18" rx="2" :fill="look.coat" :stroke="ink" stroke-width="1" />
          <rect x="27" y="34" width="10" height="3.2" rx="1" :fill="look.trim" />
          <rect class="leg-b" x="8" y="46" width="12" height="8" rx="1" :fill="shade" :stroke="ink" stroke-width="0.7" />
          <rect class="leg-a" x="44" y="46" width="12" height="8" rx="1" :fill="shade" :stroke="ink" stroke-width="0.7" />
        </g>

        <g v-else-if="look.body === 'fish'">
          <polygon points="14,50 2,40 2,60" :fill="look.coat" :stroke="ink" stroke-width="0.7" />
          <ellipse cx="34" cy="50" rx="16" ry="9" :fill="look.coat" :stroke="ink" stroke-width="1.1" />
          <ellipse cx="36" cy="54" rx="8" ry="4" :fill="look.trim" opacity="0.75" />
          <polygon points="28,42 20,34 34,44" :fill="shade" />
          <circle v-if="eyes" cx="44" cy="48" r="1.45" fill="#24180f" />
        </g>

        <g v-else-if="look.body === 'wisp'">
          <circle class="wisp" cx="32" cy="42" r="16" :fill="look.coat" opacity="0.32" />
          <circle cx="32" cy="46" r="8" :fill="look.coat" :stroke="ink" stroke-width="0.8" />
          <circle cx="32" cy="46" r="3.2" :fill="look.trim" />
          <circle class="wisp" cx="16" cy="36" r="2.1" :fill="look.trim" />
          <circle class="wisp" cx="48" cy="32" r="1.6" :fill="look.trim" />
        </g>

        <g v-else-if="look.body === 'whale'">
          <polygon points="10,48 0,38 2,54" :fill="look.coat" :stroke="ink" stroke-width="0.7" />
          <ellipse cx="34" cy="50" rx="22" ry="12" :fill="look.coat" :stroke="ink" stroke-width="1.2" />
          <ellipse cx="36" cy="55" rx="12" ry="5" :fill="look.trim" opacity="0.8" />
          <polygon points="24,42 16,30 30,40" :fill="shade" />
          <circle v-if="eyes" cx="48" cy="46" r="1.5" fill="#24180f" />
        </g>
      </svg>
    </span>
    <em v-if="pipText" class="rank-pip" :class="look.rank">{{ pipText }}</em>
  </span>
</template>

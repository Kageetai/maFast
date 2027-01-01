<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  durationText,
  formatStart,
  formatSuggestion,
  formatTarget,
  measureFast,
  startInputValue,
  timerText,
} from '../fasting'
import type { Fast, Settings } from '../fasting'

const props = defineProps<{
  now: number
  timeZone: string
  active: Fast | null
  settings: Settings
  completed: string
  startError: string
}>()

const emit = defineEmits<{
  start: []
  end: []
  correctStart: [value: string, timeZone: string]
  clearStartError: []
}>()

const stats = computed(() => props.active && measureFast(props.active, props.now))
const startedAt = computed(() => props.active?.startedAt)
const targetAt = computed(() => stats.value?.targetAt)
const startLabel = computed(() =>
  startedAt.value === undefined ? '' : formatStart(startedAt.value, props.timeZone),
)
const targetLabel = computed(() =>
  startedAt.value === undefined || targetAt.value === undefined
    ? ''
    : formatTarget(startedAt.value, targetAt.value, props.timeZone),
)
const hours = computed(() => props.active?.fastingHours ?? props.settings.fastingHours)
const editing = ref(false)
const draft = ref('')
const editTimeZone = ref('')
const field = ref<HTMLInputElement>()
const editButton = ref<HTMLButtonElement>()

async function editStart() {
  if (!props.active) return
  emit('clearStartError')
  editTimeZone.value = Temporal.Now.timeZoneId()
  draft.value = startInputValue(props.active.startedAt, editTimeZone.value)
  editing.value = true
  await nextTick()
  field.value?.focus()
}

async function closeEditor() {
  editing.value = false
  await nextTick()
  editButton.value?.focus()
}

function saveStart() {
  const active = props.active
  emit('correctStart', draft.value, editTimeZone.value)
  void nextTick(() => {
    if (props.active !== active && !props.startError) void closeEditor()
  })
}

watch(
  () => props.active,
  (active) => {
    if (!active) editing.value = false
  },
)
</script>

<template>
  <section aria-labelledby="timer-title">
    <h1 id="timer-title" tabindex="-1">Fasting timer</h1>
    <div class="timer-card" :class="{ 'goal-reached': stats?.goalReached }">
      <div class="timer-status" role="status">
        <span aria-hidden="true"></span>
        {{ stats?.goalReached ? 'Goal reached' : active ? 'Fasting' : 'Ready to fast' }}
      </div>

      <div class="dial" :style="{ '--progress': (stats?.progress ?? 0) * 100 + '%' }">
        <div class="dial-inner">
          <span class="dial-label">{{ active ? 'Elapsed time' : 'Fasting goal' }}</span>
          <div v-if="stats" class="dial-value" data-testid="elapsed" role="timer">
            {{ timerText(stats.elapsed) }}
          </div>
          <div v-else class="dial-value">{{ hours }}<span class="dial-unit"> h</span></div>
          <span v-if="stats" class="dial-detail">
            {{
              stats.goalReached ? '+' + durationText(stats.extra) + ' extra' : hours + ' hour goal'
            }}
          </span>
          <span v-else class="dial-detail">{{ 24 - hours }} hour eating window</span>
        </div>
      </div>

      <dl v-if="active && stats" class="timer-details">
        <div>
          <dt>Started</dt>
          <dd>{{ startLabel }}</dd>
        </div>
        <div>
          <dt>Goal time</dt>
          <dd data-testid="target">{{ targetLabel }}</dd>
        </div>
      </dl>
      <dl v-else class="timer-details suggestion">
        <div>
          <dt>Suggested start</dt>
          <dd>{{ formatSuggestion(now, timeZone, settings.startTimes) }}</dd>
        </div>
      </dl>

      <p v-if="completed && !active" class="completed" role="status">
        Fast ended · {{ completed }} total
      </p>

      <template v-if="active">
        <form v-if="editing" class="start-editor" @submit.prevent="saveStart">
          <label for="actual-start">Start date and time</label>
          <small id="start-time-zone" class="dial-detail">{{ editTimeZone }}</small>
          <input
            id="actual-start"
            ref="field"
            v-model="draft"
            type="datetime-local"
            required
            :aria-invalid="!!startError"
            :aria-describedby="startError ? 'start-time-zone start-error' : 'start-time-zone'"
            @input="emit('clearStartError')"
          />
          <p v-if="startError" id="start-error" class="error" role="alert">{{ startError }}</p>
          <div class="form-actions">
            <button type="button" class="secondary-button" @click="closeEditor">Cancel</button>
            <button type="submit" class="primary-button">Save start time</button>
          </div>
        </form>
        <template v-else>
          <button type="button" class="primary-button wide" @click="emit('end')">End fast</button>
          <button ref="editButton" type="button" class="edit-button" @click="editStart">
            Edit start time
          </button>
        </template>
      </template>
      <button v-else type="button" class="primary-button wide" @click="emit('start')">
        Start fast
      </button>
    </div>
  </section>
</template>

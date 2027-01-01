<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import FastingTimer from './components/FastingTimer.vue'
import WeeklySchedule from './components/WeeklySchedule.vue'
import {
  defaultSettings,
  durationText,
  measureFast,
  parseStart,
  readState,
  startInputValue,
  storageKey,
} from './fasting'
import type { FastingState, Settings } from './fasting'

const state = ref<FastingState>({ settings: defaultSettings(), active: null })
const now = ref(Date.now())
const timeZone = ref(Temporal.Now.timeZoneId())
const screen = ref<'timer' | 'schedule'>('timer')
const content = ref<HTMLElement>()
const completed = ref('')
const startError = ref('')
const storageError = ref('')
let clock: number

function refreshClock() {
  now.value = Date.now()
  timeZone.value = Temporal.Now.timeZoneId()
}

function restore() {
  refreshClock()
  try {
    state.value = readState(localStorage.getItem(storageKey))
    storageError.value = ''
  } catch {
    storageError.value = 'Saved data could not be loaded.'
  }
}

function syncStorage(event: StorageEvent) {
  if (event.key === storageKey || event.key === null) {
    completed.value = ''
    restore()
  }
}

function save(nextState: FastingState): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(nextState))
    state.value = nextState
    storageError.value = ''
    return true
  } catch {
    storageError.value = 'Changes could not be saved on this device.'
    return false
  }
}

async function show(nextScreen: typeof screen.value) {
  refreshClock()
  startError.value = ''
  screen.value = nextScreen
  await nextTick()
  content.value?.querySelector('h1')?.focus()
}

function startFast() {
  if (state.value.active) return
  refreshClock()
  if (
    save({
      ...state.value,
      active: { startedAt: now.value, fastingHours: state.value.settings.fastingHours },
    })
  ) {
    completed.value = ''
  }
}

function correctStart(value: string, editTimeZone: string) {
  const active = state.value.active
  if (!active) return
  refreshClock()
  // Keep the original instant when saving the unchanged minute, including a repeated local hour.
  const startedAt =
    value === startInputValue(active.startedAt, editTimeZone)
      ? active.startedAt
      : parseStart(value, editTimeZone)
  if (startedAt === null || startedAt > now.value) {
    startError.value =
      startedAt === null
        ? 'Enter a valid local time. The clocks can skip or repeat some times.'
        : 'Start time cannot be in the future.'
    return
  }
  if (save({ ...state.value, active: { ...active, startedAt } })) startError.value = ''
}

function endFast() {
  const active = state.value.active
  if (!active) return
  refreshClock()
  const total = durationText(measureFast(active, now.value).elapsed)
  if (save({ ...state.value, active: null })) {
    completed.value = total
    startError.value = ''
  }
}

function saveSchedule(settings: Settings) {
  if (save({ ...state.value, settings })) void show('timer')
}

onMounted(() => {
  restore()
  clock = window.setInterval(refreshClock, 1000)
  window.addEventListener('focus', refreshClock)
  window.addEventListener('pageshow', refreshClock)
  window.addEventListener('storage', syncStorage)
  document.addEventListener('visibilitychange', refreshClock)
})

onUnmounted(() => {
  window.clearInterval(clock)
  window.removeEventListener('focus', refreshClock)
  window.removeEventListener('pageshow', refreshClock)
  window.removeEventListener('storage', syncStorage)
  document.removeEventListener('visibilitychange', refreshClock)
})
</script>

<template>
  <div class="shell">
    <header class="app-header">
      <span class="wordmark"><span class="app-mark" aria-hidden="true"></span>maFast</span>
      <button
        v-if="screen === 'timer'"
        class="header-button"
        type="button"
        @click="show('schedule')"
      >
        <span class="calendar-mark" aria-hidden="true"></span>
        Schedule
      </button>
      <button v-else class="header-button" type="button" @click="show('timer')">
        Back to timer
      </button>
    </header>

    <main ref="content">
      <p v-if="storageError" class="error surface-error" role="alert">{{ storageError }}</p>
      <FastingTimer
        v-if="screen === 'timer'"
        :now="now"
        :time-zone="timeZone"
        :active="state.active"
        :settings="state.settings"
        :completed="completed"
        :start-error="startError"
        @start="startFast"
        @end="endFast"
        @correct-start="correctStart"
        @clear-start-error="startError = ''"
      />
      <WeeklySchedule v-else :settings="state.settings" @save="saveSchedule" />
    </main>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import { weekdays } from '../fasting'
import type { Settings } from '../fasting'

const props = defineProps<{ settings: Settings }>()
const emit = defineEmits<{ save: [settings: Settings] }>()

const draft = reactive<Settings>({
  fastingHours: props.settings.fastingHours,
  startTimes: { ...props.settings.startTimes },
})
</script>

<template>
  <section aria-labelledby="schedule-title">
    <h1 id="schedule-title" tabindex="-1">Weekly schedule</h1>
    <form
      class="schedule-card"
      @submit.prevent="
        emit('save', { fastingHours: draft.fastingHours, startTimes: { ...draft.startTimes } })
      "
    >
      <div class="duration-row">
        <div>
          <label for="fasting-hours">Fasting duration</label>
          <p>{{ 24 - draft.fastingHours }} hour eating window</p>
        </div>
        <select id="fasting-hours" v-model.number="draft.fastingHours">
          <option v-for="hour in 23" :key="hour" :value="hour">
            {{ hour }} {{ hour === 1 ? 'hour' : 'hours' }}
          </option>
        </select>
      </div>
      <fieldset>
        <legend>Suggested start times</legend>
        <div v-for="day in weekdays" :key="day" class="schedule-row">
          <label :for="'start-' + day">{{ day }}</label>
          <input :id="'start-' + day" v-model="draft.startTimes[day]" type="time" required />
        </div>
      </fieldset>
      <button type="submit" class="primary-button wide">Save schedule</button>
    </form>
  </section>
</template>

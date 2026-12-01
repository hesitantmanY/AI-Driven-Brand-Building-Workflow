<script setup>
import { useRoute, useRouter } from 'vue-router'

const props = defineProps({
  work: { type: Number, required: true },
  step: { type: String, required: true },
  label: { type: String, required: true },
})

const router = useRouter()
const route = useRoute()

function jump() {
  const navigation = router?.push?.({
    query: { ...route.query, w: String(props.work), s: props.step },
  })
  if (navigation?.catch) navigation.catch(() => {})
}
</script>

<template>
  <button
    type="button"
    class="ghost small provenance-go w5-btn"
    :data-jump-work="work"
    :aria-label="label"
    :title="label"
    @click="jump"
  >{{ label }}</button>
</template>

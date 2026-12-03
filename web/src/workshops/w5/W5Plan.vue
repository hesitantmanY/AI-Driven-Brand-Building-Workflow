<script setup>
import { computed } from 'vue'
import { useWork5Store } from '../../stores/work5'
import W5ChapterFive from './W5ChapterFive.vue'
import W5ChapterFour from './W5ChapterFour.vue'
import W5ChapterOne from './W5ChapterOne.vue'
import W5ChapterThree from './W5ChapterThree.vue'
import W5ChapterTwo from './W5ChapterTwo.vue'
import W5MvoHost from './W5MvoHost.vue'
import W5Readiness from './W5Readiness.vue'
import W5Toolbar from './W5Toolbar.vue'

const store = useWork5Store()

const syncFailure = computed(() => {
  if (store.revision < 0) return null
  return window.Work5?._syncFailure || null
})

async function retrySync() {
  const failure = syncFailure.value
  if (failure?.applied && window.Interaction?.retrySave) {
    return window.Interaction.retrySave('w5-sync', () => {
      window.Work5._syncFailure = null
      window.Work5?.rerender?.('plan')
    })
  }
  return window.Work5?.autoSync?.()
}
</script>

<template>
  <div class="w5-plan">
    <div v-if="syncFailure" id="w5SyncStatus" class="warning warning--error w5-sync-warning" role="status">
      <strong>{{ syncFailure.applied ? '内容已更新但未保存' : '未同步最新上游成果' }}</strong>
      <span>{{ syncFailure.message }}</span>
      <button type="button" class="ghost small w5-btn" @click="retrySync">
        {{ syncFailure.applied ? '重试保存' : '重试同步' }}
      </button>
    </div>

    <W5Toolbar />
    <W5Readiness />
    <W5MvoHost />

    <W5ChapterOne />
    <W5ChapterTwo />
    <W5ChapterThree />
    <W5ChapterFour />
    <W5ChapterFive />
  </div>
</template>

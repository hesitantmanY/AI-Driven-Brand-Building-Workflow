<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import shellHtml from '../shell/shell-markup.html?raw'
import { startShell } from '../services/shell-bootstrap'

const vueRouter = useRouter()

onMounted(() => startShell(vueRouter))
</script>

<template>
  <div class="vue-shell" v-html="shellHtml"></div>
</template>

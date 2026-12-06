<script setup>
function reload() {
  window.location.reload()
}
</script>

<template>
  <div class="blocker-card">
    <h2>本地服务未启动.</h2>
    <p class="muted">此工具的数据保存与 AI 功能依赖本地 Python 服务。请先在项目目录运行：</p>
    <div class="blocker-commands">cd server<br>pip install -r ../requirements.txt<br>python app.py</div>
    <button class="primary" @click="reload">已启动，重新连接</button>
  </div>
</template>

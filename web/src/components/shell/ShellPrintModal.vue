<script setup>
function closePrint() {
  if (typeof window.ExportMenu?.closePrint === 'function') window.ExportMenu.closePrint()
}

function doPrint() {
  if (typeof window.ExportMenu?.doPrint === 'function') window.ExportMenu.doPrint()
}
</script>

<template>
  <div class="modal">
    <button class="modal-close" aria-label="关闭导出 PDF 面板" title="关闭导出 PDF 面板" @click="closePrint">×</button>
    <h2>导出 PDF</h2>
    <p class="muted">选择要纳入PDF 的工作坊（可多选；Work5 策划书成稿会放在最后，前序工作坊只提炼关键结论）。</p>
    <div class="print-pick-list" id="printPickList"></div>
    <div class="print-pick-foot">
      <button type="button" class="print-cancel" @click="closePrint">取消</button>
      <button type="button" class="primary" id="printGoBtn" disabled @click="doPrint">导出 PDF</button>
    </div>
  </div>
</template>

/* controls/index.js — 控件统一出口（2026-12-02）
   组件文件名用类别名（select/toggle/bin/rail），导出名保留既有标识符，
   调用方只改 import 路径、不动模板标签。 */
export { default as SelectMenu } from './select.vue'
export { default as ToggleSwitch } from './toggle.vue'
export { default as DeleteBinButton } from './bin.vue'
export { default as StepperRail } from './rail.vue'
export { default as ModalShell } from './modal.vue'
export { default as AlertIcon } from './alert-icon.vue'
export { default as MacWindow } from './window.vue'
export { default as ChoiceGrid } from './choice-grid.vue'
export { default as Disclosure } from './disclosure.vue'
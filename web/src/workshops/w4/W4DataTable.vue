<script setup>
import DeleteBinButton from '../../components/DeleteBinButton.vue'

const props = defineProps({
  rows: { type: Array, required: true },
  columns: { type: Array, required: true },
  noun: { type: String, default: '一行' },
  addLabel: { type: String, default: '+ 添加一行' },
  tableClass: { type: String, default: '' },
  revision: { type: Number, default: 0 },
})
const emit = defineEmits(['add', 'set', 'change'])

function valueOf(row, column) {
  return row?.[column.key] ?? ''
}

function onInput(index, column, event) {
  const value = column.type === 'check' ? event.target.checked : event.target.value
  emit('set', index, column.key, value)
}

function labelFor(row, index) {
  const firstText = props.columns.find(column => column.type !== 'number' && column.type !== 'check')
  const name = firstText ? String(row?.[firstText.key] || '').trim() : ''
  const Interaction = window.Interaction
  if (Interaction?.deleteLabel) return Interaction.deleteLabel(props.noun, name, index, props.rows, item => item?.[firstText?.key])
  return `删除${props.noun}：${name || `第 ${index + 1} 项`}`
}

function remove(index, event) {
  const Interaction = window.Interaction
  if (Interaction?.removeItem) {
    return Interaction.removeItem({
      list: () => props.rows,
      index,
      type: props.noun,
      name: () => props.rows[index]?.[props.columns[0]?.key] || '',
      trigger: event?.currentTarget,
      onChange: () => emit('change'),
    })
  }
  props.rows.splice(index, 1)
  emit('change')
}
</script>

<template>
  <div class="w4-table-wrap" :class="tableClass" :data-revision="revision">
    <div class="table-wrap">
      <table class="data w4-table">
        <thead>
          <tr>
            <th v-for="column in columns" :key="column.key" :style="column.width ? { width: column.width } : undefined">
              {{ column.label }}
            </th>
            <th class="w4-table-delete-col"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, index) in rows" :key="row.id || index">
            <td v-for="column in columns" :key="column.key">
              <label v-if="column.type === 'check'" class="w4-check">
                <input
                  type="checkbox"
                  :checked="!!row[column.key]"
                  @change="onInput(index, column, $event)"
                />
                <span aria-hidden="true"></span>
              </label>
              <input
                v-else
                class="w4-cell-input"
                :type="column.type === 'number' ? 'number' : 'text'"
                :value="valueOf(row, column)"
                :placeholder="column.placeholder || ''"
                :min="column.type === 'number' ? 0 : undefined"
                @input="onInput(index, column, $event)"
              />
            </td>
            <td class="w4-table-delete">
              <DeleteBinButton small :label="labelFor(row, index)" @trigger="remove(index, $event)" />
            </td>
          </tr>
          <tr v-if="!rows.length" class="w4-table-empty">
            <td :colspan="columns.length + 1">暂无条目，可手动添加，或使用上方 AI 起草整组填入。</td>
          </tr>
        </tbody>
      </table>
    </div>
    <button type="button" class="w4-btn w4-btn--small w4-table-add" @click="emit('add')">
      {{ addLabel }}
    </button>
  </div>
</template>

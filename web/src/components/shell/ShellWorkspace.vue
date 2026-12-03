<template>
  <!-- Interaction notices teleport into this slot so they stay above the workshop
       sections (Teleport appends to its target; the runtime path prepends into main). -->
  <div id="workspaceNoticesSlot"></div>
  <section class="workshop active" data-workshop="1" id="work1">
    <div id="steps1"></div>
  </section>
  <section class="workshop" data-workshop="2" id="work2">
    <div id="steps2"></div>
  </section>
  <section class="workshop" data-workshop="3" id="work3">
    <div id="steps3"></div>
  </section>
  <section class="workshop" data-workshop="4" id="work4">
    <div id="steps4"></div>
  </section>
  <section class="workshop" data-workshop="5" id="work5">
    <div id="steps5"></div>
  </section>
</template>

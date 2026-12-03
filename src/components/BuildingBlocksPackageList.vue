<script setup>
import {computed} from "vue";
import {getLabel as getItemClassLabel} from "@/models/itemClass";
import StatusChip from "@/components/StatusChip.vue";

// Small-screen alternative to the building blocks tree: instead of nesting (whose
// indentation eats most of a phone's width), bblocks are grouped into flat sections,
// one per package (the itemIdentifier minus its last segment) that directly contains
// bblocks, ordered so that a package comes right before its subpackages.
const props = defineProps({
  bblocks: {
    type: Array,
    required: true,
  },
  // Open/closed state keyed by package name -- see createOpenState() in BuildingBlocksTree.vue
  store: {
    type: Object,
    required: true,
  },
  showRegisterDot: {
    type: Boolean,
    default: true,
  },
});

// Segment by segment, so that e.g. "a.b" and its subpackage "a.b.c" stay together
// instead of "a.b-c" sorting in between ('-' < '.').
function compareSegments(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const c = a[i].toLowerCase().localeCompare(b[i].toLowerCase());
    if (c !== 0) {
      return c;
    }
  }
  return a.length - b.length;
}

const sections = computed(() => {
  const byPackage = new Map();
  for (const bblock of props.bblocks) {
    const segments = bblock.itemIdentifier.split('.');
    const name = segments.slice(0, -1).join('.');
    if (!byPackage.has(name)) {
      byPackage.set(name, {name, segments: segments.slice(0, -1), items: []});
    }
    byPackage.get(name).items.push({bblock, segment: segments[segments.length - 1]});
  }
  const result = [...byPackage.values()];
  result.sort((a, b) => compareSegments(a.segments, b.segments));
  for (const section of result) {
    section.items.sort((a, b) => a.segment.toLowerCase().localeCompare(b.segment.toLowerCase()));
  }
  return result;
});

function isOpen(name) {
  const override = props.store.overrides[name];
  return override === undefined ? props.store.defaultOpen : override;
}

function toggle(name) {
  props.store.setOpen(name, !isOpen(name));
}
</script>
<template>
  <div class="building-blocks-package-list">
    <section v-for="section of sections" :key="section.name" class="package-section">
      <div
        class="package-header d-flex align-center"
        :title="section.name"
        @click="toggle(section.name)"
      >
        <v-icon
          class="chevron"
          :class="{ 'chevron-open': isOpen(section.name) }"
          size="18"
        >mdi-chevron-right</v-icon>
        <v-icon class="mx-1" size="18" color="grey-darken-1">
          {{ isOpen(section.name) ? 'mdi-folder-open' : 'mdi-folder' }}
        </v-icon>
        <!-- Overflowing names are ellipsed on the left ("…package.end"), since the
             end of a package name is the most specific part: the container is
             right-to-left so the ellipsis goes at its start, while the <bdi> keeps
             the name itself laid out left-to-right. -->
        <code class="package-name"><bdi dir="ltr">{{ section.name || '(top level)' }}</bdi></code>
        <v-chip size="x-small" variant="text" class="count-chip">{{ section.items.length }}</v-chip>
      </div>
      <div v-if="isOpen(section.name)">
        <router-link
          v-for="{ bblock, segment } of section.items"
          :key="bblock.itemIdentifier"
          class="package-item"
          :class="{ 'package-item-highlighted': bblock.highlighted }"
          :to="{ name: 'BuildingBlock', params: { id: bblock.itemIdentifier } }"
        >
          <div class="item-line d-flex align-center">
            <v-icon class="mr-2" size="18" color="primary">mdi-puzzle</v-icon>
            <code class="segment">{{ segment }}</code>
            <v-icon
              v-if="bblock.highlighted"
              class="ml-2" size="16" color="amber-darken-2" title="Highlighted building block"
            >mdi-star</v-icon>
          </div>
          <div class="bblock-name">{{ bblock.name }}</div>
          <div v-if="bblock.abstract" class="item-abstract text-medium-emphasis text-truncate">
            {{ bblock.abstract }}
          </div>
          <div class="item-line item-meta d-flex align-center">
            <span
              v-if="showRegisterDot"
              class="register-dot mr-2"
              :style="{ backgroundColor: bblock.register.color }"
              :title="bblock.register.name"
            ></span>
            <status-chip :status="bblock.status" size="x-small" class="mr-1"></status-chip>
            <v-chip size="x-small" variant="flat" color="default" class="mr-2">
              {{ getItemClassLabel(bblock.itemClass) }}
            </v-chip>
            <span class="version text-medium-emphasis">v{{ bblock.version }}</span>
          </div>
        </router-link>
      </div>
    </section>
  </div>
</template>
<style scoped>
.package-section + .package-section {
  margin-top: 0.5rem;
}

.package-header {
  min-height: 34px;
  padding: 0 0.25rem;
  border-bottom: 1px solid rgba(0, 0, 0, 0.12);
  cursor: pointer;
}

.chevron {
  flex: 0 0 auto;
  transition: transform 0.15s ease;
}

.chevron-open {
  transform: rotate(90deg);
}

.package-name {
  flex: 1 1 auto;
  min-width: 0;
  background: none;
  padding: 0;
  color: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  direction: rtl;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.count-chip {
  flex: 0 0 auto;
  opacity: 0.7;
}

.package-item {
  display: block;
  padding: 6px 8px 6px 28px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  color: inherit;
  text-decoration: none;
}

/* Same yellow as the highlighted cards in the list view */
.package-item-highlighted {
  background-color: #ffffdd;
}

.package-item:hover {
  background-color: rgba(24, 103, 192, 0.08);
}

.item-line {
  min-width: 0;
}

.segment {
  flex: 0 1 auto;
  min-width: 0;
  background: none;
  padding: 0;
  color: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bblock-name {
  margin-left: 26px;
  font-size: 0.85rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-abstract {
  font-size: 0.75rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin: 0 0 4px 26px;
}

.item-meta {
  margin-left: 26px;
}

.version {
  font-size: 0.8em;
  white-space: nowrap;
}

.register-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: 0 0 auto;
}
</style>

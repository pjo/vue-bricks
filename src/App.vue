<template>
  <SpeedInsights />
  <Analytics />
  <v-app>
    <v-main style="overflow: hidden;">
      <div class="stage">
        <div ref="containerRef" class="resizable-container" :class="{ 'is-mobile': isMobile }">

          <!-- Grid layout -->
          <template v-if="!isMobile">
            <div
              class="bricks-grid"
              :style="{
                gridTemplateColumns: `repeat(${columns}, ${brickSize}px)`,
                gridAutoRows: `${brickSize}px`,
                gap: gap + 'px',
                '--brick-font-size': fontSize + 'px'
              }"
            >
              <Brick v-for="(word, i) in words" :key="i" :label="word" />
            </div>
          </template>

          <!-- Mobile: vertical scrollable list -->
          <div v-else class="mobile-list">
            <Brick v-for="(word, i) in words" :key="i" :label="word" :square="false" />
          </div>

        </div>

        <div class="controls">
          <div class="list-toggle">
            <button
              v-for="(val, key) in lists"
              :key="key"
              :class="{ active: activeList === key }"
              @click="activeList = key"
            >{{ val.label }}</button>
          </div>
          <input type="range" min="1" :max="shuffledList.length" v-model.number="count" />
          <span>{{ count }}</span>
        </div>
      </div>
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue";
import Brick from "./components/Brick.vue";
import { starWarsWords, alphabet, dinosaurs, shortWords, shortWords2to3 } from "./data/words";
import { useGrid } from "./composables/useGrid";
import { SpeedInsights } from "@vercel/speed-insights/vue";
import { Analytics } from '@vercel/analytics/vue';

type ListKey = "starwars" | "alphabet" | "dinosaurs" | "short" | "short2to3";

const lists: Record<ListKey, { label: string; items: string[] }> = {
  starwars: { label: "Star Wars", items: starWarsWords },
  alphabet: { label: "Alphabet", items: alphabet },
  dinosaurs: { label: "Dinosaurs", items: dinosaurs },
  short: { label: "Short", items: shortWords },
  short2to3: { label: "Short 2-3", items: shortWords2to3 },
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const activeList = ref<ListKey>("starwars");
const shuffledList = ref<string[]>(shuffle(lists["starwars"].items));

watch(activeList, (key) => {
  shuffledList.value = shuffle(lists[key].items);
  count.value = Math.min(count.value, lists[key].items.length);
});

const count = ref(9);
const words = computed(() => shuffledList.value.slice(0, count.value));
const containerRef = ref<HTMLElement | null>(null);
const { columns, brickSize, fontSize, gap } = useGrid(words, containerRef);

const boxWidth = ref(Infinity);
const isMobile = computed(() => boxWidth.value < 480);

let boxObserver: ResizeObserver | undefined;

onMounted(() => {
  boxObserver = new ResizeObserver((entries) => {
    boxWidth.value = entries[0].contentRect.width;
  });
  if (containerRef.value) boxObserver.observe(containerRef.value);
});

onBeforeUnmount(() => {
  boxObserver?.disconnect();
});
</script>

<style scoped>
.controls {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  color: #555;
  font-size: 0.9rem;
}

.list-toggle {
  display: flex;
  gap: 4px;
}

.list-toggle button {
  padding: 3px 10px;
  border: 1px solid #999;
  border-radius: 6px;
  background: white;
  cursor: pointer;
  font-size: 0.85rem;
  color: #555;
}

.list-toggle button.active {
  background: #555;
  color: white;
  border-color: #555;
}

.stage {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background: #e0e0e0;
  overflow: hidden;
}

.resizable-container {
  position: relative;
  width: 80vw;
  height: 80vh;
  max-width: 100%;
  max-height: 100%;
  resize: both;
  overflow: auto;
  border: 2px dashed #999;
  border-radius: 12px;
  background: white;
  display: flex;
}

.resizable-container.is-mobile {
  overflow-y: auto;
  overflow-x: hidden;
  display: block;
}

.bricks-grid {
  display: grid;
  margin: auto;
  flex-shrink: 0;
}

.mobile-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  box-sizing: border-box;
}
</style>

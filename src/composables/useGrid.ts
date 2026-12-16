import { ref, watch, onBeforeUnmount } from "vue";
import type { ComputedRef, Ref } from "vue";

const GAP = 16; // px

export function useGrid(
  words: ComputedRef<string[]>,
  containerRef: Ref<HTMLElement | null>
) {
  const columns = ref(1);
  const brickSize = ref(100);
  const fontSize = ref(14);

  // Captured once on load — assumed to be the "100% zoom" baseline for this screen.
  const baseDpr = window.devicePixelRatio;

  function getZoom(): number {
    return Math.max(1, window.devicePixelRatio / baseDpr);
  }

  function calculateGrid(vw?: number, vh?: number) {
    const el = containerRef.value;
    if (!el) return;
    const remPx = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const zoom = getZoom() * (remPx / 16);
    const effectiveVw = (vw ?? el.clientWidth) * zoom;
    const effectiveVh = (vh ?? el.clientHeight) * zoom;
    vw = effectiveVw;
    vh = effectiveVh;
    const N = words.value.length;

    let bestScore = 0;
    let bestSize = 0;
    let bestCols = 1;

    for (let rows = 1; rows <= N; rows++) {
      const cols = Math.ceil(N / rows);
      const maxWidth = (vw - (cols - 1) * GAP) / cols;
      const maxHeight = (vh - (rows - 1) * GAP) / rows;
      const size = Math.floor(Math.min(maxWidth, maxHeight));

      const lastRowFill = N % cols === 0 ? 1 : (N % cols) / cols;
      const score = size * lastRowFill;

      if (score > bestScore) {
        bestScore = score;
        bestSize = size;
        bestCols = cols;
      }
    }

    columns.value = bestCols;
    brickSize.value = bestSize;
    const maxTokenLength = Math.max(
      1,
      ...words.value.flatMap(w => w.split(" ").map(t => t.length))
    );
    const fontScale = Math.min(0.45, 1.3 / maxTokenLength);
    fontSize.value = Math.max(10, Math.floor(bestSize * fontScale));
  }

  let observer: ResizeObserver | undefined;
  let cleanupZoomWatch: (() => void) | undefined;

  function watchZoom() {
    cleanupZoomWatch?.();
    const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    const handler = () => {
      calculateGrid();
      watchZoom(); // re-register for the next zoom change
    };
    mq.addEventListener('change', handler);
    cleanupZoomWatch = () => mq.removeEventListener('change', handler);
  }

  watch(() => words.value, () => calculateGrid(), { deep: false });

  watch(containerRef, (el) => {
    observer?.disconnect();
    cleanupZoomWatch?.();
    if (!el) return;
    calculateGrid();
    watchZoom();
    observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      calculateGrid(width, height);
    });
    observer.observe(el);
  }, { flush: "post" });

  onBeforeUnmount(() => {
    observer?.disconnect();
    cleanupZoomWatch?.();
  });

  return { columns, brickSize, fontSize, gap: GAP };
}

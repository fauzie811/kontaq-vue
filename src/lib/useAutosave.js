import { onBeforeUnmount, ref } from 'vue';
import { useEventListener } from '@vueuse/core';

const DELAY = 800;
const RETRY_DELAY = 5000;

/**
 * Saves the answers of a running attempt shortly after each change, one request at a time,
 * always sending the latest ones and retrying for as long as saving fails.
 *
 * @param {(message: string) => void} onEnded Called when the backend says the attempt is over.
 */
export function useAutosave(onEnded) {
  /** 'idle' | 'saving' | 'saved' | 'error' */
  const status = ref('idle');

  let pending = null;
  let isSending = false;
  let timer = null;
  // Changes whenever we stop caring about requests already on their way.
  let session = 0;

  function queue(save) {
    pending = save;
    // While saving fails, keep warning until a save gets through.
    if (status.value !== 'error') status.value = 'saving';
    schedule(DELAY);
  }

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(flush, delay);
  }

  async function flush() {
    clearTimeout(timer);
    if (!pending || isSending) return;

    const save = pending;
    const startedIn = session;
    pending = null;
    isSending = true;

    let result = null;
    try {
      result = await save();
    } catch {
      // Offline, a server error or too many requests: retried below.
    }
    isSending = false;

    if (startedIn !== session) {
      if (pending) schedule(0);
      return;
    }

    if (!result) {
      pending ??= save;
      status.value = 'error';
      schedule(RETRY_DELAY);
    } else if (!result.success) {
      stop();
      onEnded(result.message);
    } else {
      status.value = pending ? 'saving' : 'saved';
      if (pending) schedule(0);
    }
  }

  /** Forget unsaved answers, because a submission is about to carry them. */
  function stop() {
    session++;
    clearTimeout(timer);
    pending = null;
    status.value = 'idle';
  }

  /** Leave this attempt, sending unsaved answers without waiting for the outcome. */
  function leave() {
    pending?.().catch(() => {});
    stop();
  }

  // Phones may discard a hidden tab without further notice.
  useEventListener(document, 'visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  onBeforeUnmount(leave);

  return { status, queue, stop, leave };
}

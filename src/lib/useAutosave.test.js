import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { useAutosave } from '@/lib/useAutosave';

describe('useAutosave', () => {
  let autosave;
  let wrapper;
  const onEnded = vi.fn();
  const ok = () => vi.fn().mockResolvedValue({ success: true });

  beforeEach(() => {
    vi.useFakeTimers();
    onEnded.mockClear();
    wrapper = mount({ setup: () => ((autosave = useAutosave(onEnded)), () => null) });
  });

  afterEach(() => {
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('sends only the latest of several quick changes', async () => {
    const [first, second] = [ok(), ok()];
    autosave.queue(first);
    autosave.queue(second);
    await vi.advanceTimersByTimeAsync(1000);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
    expect(autosave.status.value).toBe('saved');
  });

  it('never has two saves on their way, so an older one cannot land last', async () => {
    let finishFirst;
    const second = ok();
    autosave.queue(() => new Promise((resolve) => (finishFirst = resolve)));
    await vi.advanceTimersByTimeAsync(1000);
    autosave.queue(second);
    await vi.advanceTimersByTimeAsync(3000);
    expect(second).not.toHaveBeenCalled();

    finishFirst({ success: true });
    await vi.advanceTimersByTimeAsync(10);
    expect(second).toHaveBeenCalledOnce();
  });

  it('retries a failed save until it gets through', async () => {
    const save = vi.fn().mockRejectedValueOnce('x').mockRejectedValueOnce('x').mockResolvedValue({ success: true });
    autosave.queue(save);
    await vi.advanceTimersByTimeAsync(1000);
    expect(autosave.status.value).toBe('error');

    await vi.advanceTimersByTimeAsync(10000);
    expect(save).toHaveBeenCalledTimes(3);
    expect(autosave.status.value).toBe('saved');
  });

  it('reports that the attempt ended, and stops', async () => {
    const save = vi.fn().mockResolvedValue({ success: false, message: 'Berakhir.' });
    autosave.queue(save);
    await vi.advanceTimersByTimeAsync(20000);

    expect(onEnded).toHaveBeenCalledExactlyOnceWith('Berakhir.');
    expect(save).toHaveBeenCalledOnce();
  });

  it('ignores a save still on its way once stopped', async () => {
    let finish;
    autosave.queue(() => new Promise((resolve) => (finish = resolve)));
    await vi.advanceTimersByTimeAsync(1000);
    autosave.stop();
    finish({ success: false, message: 'Berakhir.' });
    await vi.advanceTimersByTimeAsync(10);

    expect(onEnded).not.toHaveBeenCalled();
  });

  it('sends unsaved answers when the page is left', () => {
    const save = ok();
    autosave.queue(save);
    wrapper.unmount();

    expect(save).toHaveBeenCalledOnce();
  });
});

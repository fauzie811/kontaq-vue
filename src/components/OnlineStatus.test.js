import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import OnlineStatus from '@/components/OnlineStatus.vue';
import { getOnlineStatus } from '@/api';

vi.mock('@/api', () => ({ getOnlineStatus: vi.fn() }));

describe('OnlineStatus.vue', () => {
  let wrapper;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    getOnlineStatus.mockResolvedValue({ success: true, data: 3 });
    wrapper = mount(OnlineStatus);
  });

  afterEach(() => {
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('loads the count immediately and then every 60 seconds', async () => {
    await flushPromises();
    expect(wrapper.text()).toContain('3 user online');

    getOnlineStatus.mockResolvedValue({ success: true, data: 5 });
    await vi.advanceTimersByTimeAsync(59_999);
    expect(getOnlineStatus).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(getOnlineStatus).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('5 user online');
  });

  it('stops refreshing once unmounted', async () => {
    wrapper.unmount();
    await vi.advanceTimersByTimeAsync(180_000);

    expect(getOnlineStatus).toHaveBeenCalledTimes(1);
  });

  it('keeps the last count when a refresh fails', async () => {
    await flushPromises();
    getOnlineStatus.mockRejectedValue(new Error('Network error'));
    await vi.advanceTimersByTimeAsync(60_000);

    expect(getOnlineStatus).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('3 user online');
  });
});

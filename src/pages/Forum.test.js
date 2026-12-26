import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import Forum from '@/pages/Forum.vue';
import { getOnlineStatus } from '@/api';

vi.mock('@/api', () => ({
  getOnlineStatus: vi.fn().mockResolvedValue({ success: true, data: 3 }),
  listForumPosts: vi.fn().mockResolvedValue({ success: true, data: { data: [], total: 0 } }),
  storeForumPost: vi.fn(),
}));

vi.mock('vue-sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock('@/store/auth', () => ({ default: { user: { id: 1, name: 'Aisyah' } } }));

async function mountAt(width) {
  window.happyDOM.setViewport({ width });
  const wrapper = mount(Forum, { global: { stubs: { routerLink: true } } });
  await flushPromises();
  return wrapper;
}

describe('Forum.vue online badge', () => {
  let wrapper;
  const originalWidth = window.innerWidth;

  beforeEach(() => vi.clearAllMocks());

  afterEach(() => {
    wrapper.unmount();
    window.happyDOM.setViewport({ width: originalWidth });
  });

  it('shows the online count from the sm breakpoint up', async () => {
    wrapper = await mountAt(640);

    expect(wrapper.text()).toContain('3 user online');
  });

  it('never requests the count on a phone, where the badge is hidden', async () => {
    wrapper = await mountAt(390);

    expect(wrapper.text()).not.toContain('user online');
    expect(getOnlineStatus).not.toHaveBeenCalled();
  });
});

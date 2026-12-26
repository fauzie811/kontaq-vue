import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import DOMPurify from 'dompurify';
import Forum from '@/pages/Forum.vue';
import { getOnlineStatus, listForumPosts } from '@/api';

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

describe('Forum.vue post rendering', () => {
  let wrapper;

  afterEach(() => {
    wrapper.unmount();
    vi.restoreAllMocks();
  });

  // The backend stores posts HTML-escaped, so that is how they arrive here.
  const escapeHtml = (text) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  async function renderPost(message) {
    listForumPosts.mockResolvedValueOnce({
      success: true,
      data: {
        data: [{ id: 1, message: escapeHtml(message), created_at: '2026-12-26T10:00:00Z', user: { id: 2, name: 'Budi' } }],
        total: 1,
      },
    });
    wrapper = mount(Forum, { global: { stubs: { routerLink: true } } });
    await flushPromises();
    return wrapper.find('.forum-content');
  }

  // DOMPurify does not support happy-dom, so attack posts cannot be judged here. These pin down
  // what is ours to get wrong: sanitizing last, and what a post is allowed to contain.
  it('renders exactly what the sanitizer returns', async () => {
    const sanitize = vi.spyOn(DOMPurify, 'sanitize').mockReturnValue('<p>bersih</p>');

    const post = await renderPost('<img src="x" onerror="alert(1)"> Halo @Budi apa kabar');

    expect(sanitize.mock.calls[0][0]).toContain('onerror');
    expect(sanitize.mock.calls[0][0]).toContain('data-mention');
    expect(post.element.innerHTML).toBe('<p>bersih</p>');
  });

  it('does not allow markup that could run code or imitate or cover the app', async () => {
    const sanitize = vi.spyOn(DOMPurify, 'sanitize');

    await renderPost('Halo');

    const { ALLOWED_TAGS, ALLOWED_ATTR } = sanitize.mock.calls[0][1];
    for (const tag of ['script', 'style', 'iframe', 'svg', 'math', 'form', 'input', 'button']) {
      expect(ALLOWED_TAGS).not.toContain(tag);
    }
    for (const attribute of ['class', 'style', 'id', 'srcdoc']) {
      expect(ALLOWED_ATTR).not.toContain(attribute);
    }
    expect(ALLOWED_ATTR.filter((name) => name.startsWith('on'))).toEqual([]);
  });

  it('keeps Markdown formatting, links and mentions', async () => {
    const post = await renderPost('**tebal** *miring* [tautan](https://kontaq.org)\n\n> kutipan\n\n- satu\n\nHalo @Budi apa kabar');

    expect(post.find('strong').text()).toBe('tebal');
    expect(post.find('em').text()).toBe('miring');
    expect(post.find('a').attributes('href')).toBe('https://kontaq.org');
    expect(post.find('blockquote').text()).toBe('kutipan');
    expect(post.find('li').text()).toBe('satu');
    expect(post.find('[data-mention]').text()).toBe('@Budi');
  });
});

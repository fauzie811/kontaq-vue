import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import Show from '@/pages/Quizzes/Show.vue';
import * as api from '@/api';

const { route, replace } = vi.hoisted(() => ({ route: { params: { id: '1' } }, replace: vi.fn() }));
vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
    replace,
  }),
}));

vi.mock('@/api', () => ({
  getMyQuiz: vi.fn(),
  updateMyQuiz: vi.fn(),
  saveMyQuizAnswers: vi.fn(),
  listAllMyQuizzes: vi.fn(),
}));

vi.mock('vue-sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe('Quizzes/Show.vue Review Mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listAllMyQuizzes.mockResolvedValue({ items: [] });
  });

  it('renders 4 options (a-d) when option_e is not present in completed quiz review', async () => {
    api.getMyQuiz.mockResolvedValue({
      success: true,
      data: {
        quiz: {
          id: 1,
          title: 'Quiz 1',
          questions: [
            {
              id: 101,
              type: 'multiple',
              content: '<p>Question 1?</p>',
              answer: 'a',
              details: {
                option_a: 'First Option',
                option_b: 'Second Option',
                option_c: 'Third Option',
                option_d: 'Fourth Option',
              },
            },
          ],
        },
        user_quiz: {
          id: 1,
          finished_at: '2026-08-17T10:00:00Z',
          score: 100,
          answers: {
            101: 'a',
          },
        },
      },
    });

    const wrapper = mount(Show, {
      global: {
        stubs: {
          routerLink: true,
          LatePermissionDialog: true,
          Countdown: true,
          QuestionCard: true,
        },
      },
    });

    await flushPromises();

    expect(wrapper.text()).toContain('First Option');
    expect(wrapper.text()).toContain('Fourth Option');
    expect(wrapper.text()).toContain('a.');
    expect(wrapper.text()).toContain('d.');
    expect(wrapper.text()).not.toContain('e.');
  });

  it('renders 5 options (a-e) when option_e is present in completed quiz review', async () => {
    api.getMyQuiz.mockResolvedValue({
      success: true,
      data: {
        quiz: {
          id: 1,
          title: 'Quiz 1',
          questions: [
            {
              id: 102,
              type: 'multiple',
              content: '<p>Question with 5 options?</p>',
              answer: 'e',
              details: {
                option_a: 'First Option',
                option_b: 'Second Option',
                option_c: 'Third Option',
                option_d: 'Fourth Option',
                option_e: 'Fifth Option E',
              },
            },
          ],
        },
        user_quiz: {
          id: 1,
          finished_at: '2026-08-17T10:00:00Z',
          score: 100,
          answers: {
            102: 'e',
          },
        },
      },
    });

    const wrapper = mount(Show, {
      global: {
        stubs: {
          routerLink: true,
          LatePermissionDialog: true,
          Countdown: true,
          QuestionCard: true,
        },
      },
    });

    await flushPromises();

    expect(wrapper.text()).toContain('Fifth Option E');
    expect(wrapper.text()).toContain('e.');
  });
});

describe('Quizzes/Show.vue Active Mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listAllMyQuizzes.mockResolvedValue({ items: [] });
  });

  it('renders active quiz mode with timer, stepper and submit button', async () => {
    api.listAllMyQuizzes.mockResolvedValue({
      items: [
        { id: 1, title: 'Quiz Active', is_open: true },
        { id: 2, title: 'Quiz Next', is_open: true },
      ],
    });
    api.getMyQuiz.mockResolvedValue({
      success: true,
      data: {
        quiz: {
          id: 1,
          title: 'Quiz Active',
          duration: 15,
          questions: [
            { id: 101, type: 'multiple', content: 'Soal 1', details: {} },
            { id: 102, type: 'multiple', content: 'Soal 2', details: {} },
          ],
        },
        user_quiz: {
          id: 1,
          created_at: '2026-08-22T10:00:00Z',
          finished_at: null,
          answers: {},
        },
      },
    });

    const wrapper = mount(Show, {
      global: {
        stubs: {
          routerLink: true,
          LatePermissionDialog: true,
          Countdown: true,
          QuestionCard: true,
        },
      },
    });

    await flushPromises();

    expect(wrapper.text()).toContain('Quiz Active');
    expect(wrapper.text()).toContain('Sisa Waktu');
    expect(wrapper.text()).toContain('Selesai');
    expect(wrapper.findAll('option').map((o) => o.text())).toEqual(['Quiz Active', 'Quiz Next']);
    expect(wrapper.find('select').element.value).toBe('1');
  });
});

describe('Quizzes/Show.vue Locked Quiz', () => {
  const NOW = new Date('2026-11-03T09:00:00+07:00');

  const item = (overrides = {}) => ({
    id: 1,
    title: 'Kuis Pekan 1 Hari 1',
    material_id: null,
    material_read: true,
    finished_at: null,
    opens_at: '2026-11-01T16:00:00+07:00',
    closes_at: '2026-11-02T15:59:59+07:00',
    is_open: false,
    can_request_late_permission: true,
    late_permission_status: null,
    late_permission_review_note: null,
    ...overrides,
  });

  async function mountLocked(row) {
    api.listAllMyQuizzes.mockResolvedValue({ items: [row] });
    const wrapper = mount(Show, {
      global: {
        stubs: {
          routerLink: { template: '<a><slot /></a>' },
          Countdown: true,
          QuestionCard: true,
          LatePermissionDialog: true,
        },
      },
    });
    await flushPromises();
    return wrapper;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('offers a late request once the window has closed, without starting the quiz', async () => {
    const wrapper = await mountLocked(item());

    expect(api.getMyQuiz).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('Waktu Habis');
    expect(wrapper.text()).toContain('1 Nov 2026');
    expect(wrapper.text()).toContain('Ajukan Izin Telat');
  });

  it('locks a quiz that has not opened yet without offering a request', async () => {
    const wrapper = await mountLocked(
      item({
        opens_at: '2026-11-08T16:00:00+07:00',
        closes_at: '2026-11-09T15:59:59+07:00',
        can_request_late_permission: false,
      }),
    );

    expect(wrapper.text()).toContain('Belum Dibuka');
    expect(wrapper.text()).not.toContain('Ajukan Izin Telat');
  });

  it('tells a student without a group to contact the admin instead of claiming time ran out', async () => {
    const wrapper = await mountLocked(
      item({ opens_at: null, closes_at: null, can_request_late_permission: false }),
    );

    expect(api.getMyQuiz).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('Belum Punya Kelompok');
    expect(wrapper.text()).toContain('Hubungi admin');
    expect(wrapper.text()).not.toContain('Waktu Habis');
    expect(wrapper.text()).not.toContain('Ajukan Izin Telat');
  });

  it('reports a request that is still being reviewed', async () => {
    const wrapper = await mountLocked(
      item({ can_request_late_permission: false, late_permission_status: 'pending' }),
    );

    expect(wrapper.text()).toContain('Menunggu Persetujuan');
    expect(wrapper.text()).toContain('sedang ditinjau admin');
    expect(wrapper.text()).not.toContain('Ajukan Izin Telat');
  });

  it("shows the admin's note and lets the student try again after a rejection", async () => {
    const wrapper = await mountLocked(
      item({ late_permission_status: 'rejected', late_permission_review_note: 'Alasan kurang jelas.' }),
    );

    expect(wrapper.text()).toContain('Pengajuan izin telat ditolak: Alasan kurang jelas.');
    expect(wrapper.text()).toContain('Ajukan Izin Telat');
  });

  it('demands the material be read before an open quiz can start', async () => {
    const wrapper = await mountLocked(
      item({ is_open: true, can_request_late_permission: false, material_id: 10, material_read: false }),
    );

    expect(api.getMyQuiz).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('Materi Belum Dibaca');
    expect(wrapper.text()).toContain('Baca Materi Terlebih Dahulu');
  });

  it('shows the backend refusal message instead of redirecting', async () => {
    api.getMyQuiz.mockResolvedValue({ success: false, message: 'Kuis ditutup.' });
    const wrapper = await mountLocked(item({ is_open: true, can_request_late_permission: false }));

    expect(wrapper.text()).toContain('Kuis ditutup.');
  });
});

describe('Quizzes/Show.vue on the bare /quizzes route', () => {
  const row = (id, overrides = {}) => ({ id, is_open: false, finished_at: null, ...overrides });

  async function mountWith(rows, currentId = null) {
    api.listAllMyQuizzes.mockResolvedValue({ items: rows, currentId });
    api.getMyQuiz.mockResolvedValue({ success: false, message: 'x' });
    const wrapper = mount(Show, {
      global: { stubs: { routerLink: true, LatePermissionDialog: true, Countdown: true, QuestionCard: true } },
    });
    await flushPromises();
    return wrapper;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    route.params = {};
  });

  afterEach(() => {
    route.params = { id: '1' };
  });

  it('opens the quiz the backend picks as current, with a single list fetch', async () => {
    await mountWith([row(3), row(2, { finished_at: '2026-11-01' }), row(1, { is_open: true })], 2);

    expect(replace).toHaveBeenCalledWith({ name: 'quizzes.show', params: { id: '2' } });
    expect(api.getMyQuiz).toHaveBeenCalledWith('2');
    expect(api.listAllMyQuizzes).toHaveBeenCalledTimes(1);
  });

  it('falls back to the newest (first-listed) quiz when the backend picks none', async () => {
    await mountWith([row(2), row(1, { is_open: true })]);

    expect(replace).toHaveBeenCalledWith({ name: 'quizzes.show', params: { id: '2' } });
  });

  it('shows an empty state when there are no quizzes', async () => {
    const wrapper = await mountWith([]);

    expect(replace).not.toHaveBeenCalled();
    expect(api.getMyQuiz).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('Belum Ada Kuis');
  });
});

describe('Quizzes/Show.vue attempt', () => {
  let wrapper;

  const attempt = (overrides = {}, extra = {}) => ({
    success: true,
    data: {
      quiz: {
        id: 1,
        title: 'Soal',
        duration: 60,
        questions: [
          { id: 101, type: 'multiple', content: 'Soal 1', details: { option_a: 'Satu', option_b: 'Dua' } },
          { id: 102, type: 'multiple', content: 'Soal 2', details: { option_a: 'Tiga', option_b: 'Empat' } },
        ],
      },
      user_quiz: { id: 1, created_at: '2026-11-01T10:00:00Z', finished_at: null, timed_out: false, score: 0, answers: [], ...overrides },
      ...extra,
    },
  });

  async function open(response, row = {}) {
    api.listAllMyQuizzes.mockResolvedValue({ items: [{ id: 1, title: 'Soal', is_open: true, ...row }] });
    api.getMyQuiz.mockResolvedValue(response);
    wrapper = mount(Show, {
      // Teleport: its target lives in the layout, and unmounting fails without it.
      global: { stubs: { routerLink: true, LatePermissionDialog: true, Countdown: true, QuestionCard: true, teleport: true } },
    });
    await flushPromises();
  }

  const card = (index) => wrapper.findAllComponents({ name: 'QuestionCard' })[index];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-01T10:05:00Z'));
    api.saveMyQuizAnswers.mockResolvedValue({ success: true });
  });

  afterEach(() => {
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('restores the saved answers', async () => {
    await open(attempt({ answers: { 101: 'b' } }));

    expect(card(0).props('modelValue')).toBe('b');
    expect(card(1).props('modelValue')).toBe('');
    expect(api.saveMyQuizAnswers).not.toHaveBeenCalled();
  });

  it('saves every answer so far after a change', async () => {
    await open(attempt({ answers: { 101: 'b' } }));

    await card(1).vm.$emit('update:modelValue', 'a');
    await vi.advanceTimersByTimeAsync(1000);

    expect(api.saveMyQuizAnswers).toHaveBeenCalledExactlyOnceWith('1', { 101: 'b', 102: 'a' });
    expect(wrapper.text()).toContain('Jawaban tersimpan');
  });

  it('warns while answers cannot be saved', async () => {
    await open(attempt());
    api.saveMyQuizAnswers.mockRejectedValueOnce('Koneksi gagal.');

    await card(0).vm.$emit('update:modelValue', 'a');
    await vi.advanceTimersByTimeAsync(1000);
    expect(wrapper.find('[role="alert"]').text()).toContain('belum tersimpan');

    await vi.advanceTimersByTimeAsync(5000);
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  it('counts down by the clock of the server, not of the device', async () => {
    await open(attempt({}, { server_time: '2026-11-01T10:15:00Z' }));

    // 15 minutes in by the server's clock, so 15 minutes ago by the device's.
    expect(wrapper.findComponent({ name: 'Countdown' }).props('startTime')).toEqual(new Date('2026-11-01T09:50:00Z'));
  });

  it('shows how the attempt ended when a submission comes too late', async () => {
    await open(attempt());
    api.updateMyQuiz.mockResolvedValue({ success: false, message: 'Sudah berakhir.' });
    api.getMyQuiz.mockResolvedValue(attempt({ finished_at: '2026-11-01T11:00:00Z', timed_out: true, score: 50, answers: { 101: 'a' } }));

    wrapper.findComponent({ name: 'Countdown' }).vm.$emit('finished');
    await flushPromises();

    expect(wrapper.text()).toContain('Waktu Habis');
    expect(wrapper.text()).toContain('kunci jawaban tidak ditampilkan');
    expect(wrapper.text()).toContain('50');
  });

  it('offers a late permission for a timed-out attempt, but not for a submitted one', async () => {
    const ended = { finished_at: '2026-11-01T11:00:00Z', answers: {} };
    await open(attempt({ ...ended, timed_out: true }), { finished_at: ended.finished_at, can_request_late_permission: true });
    expect(wrapper.text()).toContain('Ajukan Izin Telat');
    wrapper.unmount();

    await open(attempt(ended), { finished_at: ended.finished_at, can_request_late_permission: false });
    expect(wrapper.text()).not.toContain('Ajukan Izin Telat');
    expect(wrapper.text()).toContain('Pembahasan & Jawaban');
  });

  it('does not save again after submitting', async () => {
    await open(attempt());
    api.updateMyQuiz.mockResolvedValue(attempt({ finished_at: '2026-11-01T10:06:00Z', score: 100, answers: { 101: 'a' } }));

    await card(0).vm.$emit('update:modelValue', 'a');
    wrapper.findComponent({ name: 'Countdown' }).vm.$emit('finished');
    await vi.advanceTimersByTimeAsync(10000);

    expect(api.updateMyQuiz).toHaveBeenCalledExactlyOnceWith('1', { 101: 'a' });
    expect(api.saveMyQuizAnswers).not.toHaveBeenCalled();
  });
});

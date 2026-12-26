import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import Show from '@/pages/Evaluations/Show.vue';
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
  getMyEvaluation: vi.fn(),
  updateMyEvaluation: vi.fn(),
  saveMyEvaluationAnswers: vi.fn(),
  listAllMyEvaluations: vi.fn(),
}));

vi.mock('@/utils', async (importOriginal) => ({
  ...(await importOriginal()),
  swAlert: vi.fn(),
}));

vi.mock('vue-sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe('Evaluations/Show.vue Review Mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listAllMyEvaluations.mockResolvedValue({ items: [] });
  });

  it('renders 4 options (a-d) when option_e is not present in completed evaluation review', async () => {
    api.getMyEvaluation.mockResolvedValue({
      success: true,
      data: {
        evaluation: {
          id: 1,
          title: 'Evaluation 1',
          questions: [
            {
              id: 201,
              type: 'multiple',
              content: '<p>Evaluation question 1?</p>',
              answer: 'b',
              details: {
                option_a: 'First Option',
                option_b: 'Second Option',
                option_c: 'Third Option',
                option_d: 'Fourth Option',
              },
            },
          ],
        },
        user_evaluation: {
          id: 1,
          finished_at: '2026-08-17T10:00:00Z',
          score: 100,
          answers: {
            201: 'b',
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

  it('renders 5 options (a-e) when option_e is present in completed evaluation review', async () => {
    api.getMyEvaluation.mockResolvedValue({
      success: true,
      data: {
        evaluation: {
          id: 1,
          title: 'Evaluation 1',
          questions: [
            {
              id: 202,
              type: 'multiple',
              content: '<p>Evaluation question with 5 options?</p>',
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
        user_evaluation: {
          id: 1,
          finished_at: '2026-08-17T10:00:00Z',
          score: 100,
          answers: {
            202: 'e',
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

describe('Evaluations/Show.vue Active Mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listAllMyEvaluations.mockResolvedValue({ items: [] });
  });

  it('renders active evaluation mode with timer, stepper and submit button', async () => {
    api.listAllMyEvaluations.mockResolvedValue({
      items: [
        { id: 1, title: 'Evaluation Active', is_open: true },
        { id: 2, title: 'Evaluation Next', is_open: true },
      ],
    });
    api.getMyEvaluation.mockResolvedValue({
      success: true,
      data: {
        evaluation: {
          id: 1,
          title: 'Evaluation Active',
          duration: 30,
          questions: [
            { id: 201, type: 'multiple', content: 'Soal 1', details: {} },
            { id: 202, type: 'multiple', content: 'Soal 2', details: {} },
          ],
        },
        user_evaluation: {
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

    expect(wrapper.text()).toContain('Evaluation Active');
    expect(wrapper.text()).toContain('Sisa Waktu');
    expect(wrapper.text()).toContain('Selesai');
    expect(wrapper.findAll('option').map((o) => o.text())).toEqual(['Evaluation Active', 'Evaluation Next']);
  });
});

describe('Evaluations/Show.vue Locked Evaluation', () => {
  const NOW = new Date('2026-11-10T09:00:00+07:00');

  const item = (overrides = {}) => ({
    id: 1,
    title: 'Evaluasi Pekan 1',
    finished_at: null,
    opens_at: '2026-11-06T16:00:00+07:00',
    closes_at: '2026-11-08T14:00:00+07:00',
    is_open: false,
    can_request_late_permission: true,
    late_permission_status: null,
    late_permission_review_note: null,
    ...overrides,
  });

  async function mountLocked(row) {
    api.listAllMyEvaluations.mockResolvedValue({ items: [row] });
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

  it('offers a late request once the window has closed, without starting the evaluation', async () => {
    const wrapper = await mountLocked(item());

    expect(api.getMyEvaluation).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('Waktu Habis');
    expect(wrapper.text()).toContain('6 Nov 2026');
    expect(wrapper.text()).toContain('Ajukan Izin Telat');
  });

  it('locks an evaluation that has not opened yet without offering a request', async () => {
    const wrapper = await mountLocked(
      item({
        opens_at: '2026-11-13T16:00:00+07:00',
        closes_at: '2026-11-15T14:00:00+07:00',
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

    expect(api.getMyEvaluation).not.toHaveBeenCalled();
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
    expect(wrapper.text()).not.toContain('Ajukan Izin Telat');
  });

  it('shows the backend refusal message instead of redirecting', async () => {
    api.getMyEvaluation.mockResolvedValue({ success: false, message: 'Selesaikan semua kuis dulu.' });
    const wrapper = await mountLocked(item({ is_open: true, can_request_late_permission: false }));

    expect(wrapper.text()).toContain('Selesaikan semua kuis dulu.');
  });
});

describe('Evaluations/Show.vue on the bare /evaluations route', () => {
  const row = (id, overrides = {}) => ({ id, is_open: false, finished_at: null, ...overrides });

  async function mountWith(rows, currentId = null) {
    api.listAllMyEvaluations.mockResolvedValue({ items: rows, currentId });
    api.getMyEvaluation.mockResolvedValue({ success: false, message: 'x' });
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

  it('opens the evaluation the backend picks as current, with a single list fetch', async () => {
    await mountWith([row(3), row(2, { finished_at: '2026-11-01' }), row(1, { is_open: true })], 2);

    expect(replace).toHaveBeenCalledWith({ name: 'evaluations.show', params: { id: '2' } });
    expect(api.getMyEvaluation).toHaveBeenCalledWith('2');
    expect(api.listAllMyEvaluations).toHaveBeenCalledTimes(1);
  });

  it('falls back to the newest (first-listed) evaluation when the backend picks none', async () => {
    await mountWith([row(2), row(1, { is_open: true })]);

    expect(replace).toHaveBeenCalledWith({ name: 'evaluations.show', params: { id: '2' } });
  });

  it('shows an empty state when there are no evaluations', async () => {
    const wrapper = await mountWith([]);

    expect(replace).not.toHaveBeenCalled();
    expect(api.getMyEvaluation).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('Belum Ada Evaluasi');
  });
});

describe('Evaluations/Show.vue attempt', () => {
  let wrapper;

  const attempt = (overrides = {}, extra = {}) => ({
    success: true,
    data: {
      evaluation: {
        id: 1,
        title: 'Soal',
        duration: 60,
        questions: [
          { id: 101, type: 'multiple', content: 'Soal 1', details: { option_a: 'Satu', option_b: 'Dua' } },
          { id: 102, type: 'multiple', content: 'Soal 2', details: { option_a: 'Tiga', option_b: 'Empat' } },
        ],
      },
      user_evaluation: { id: 1, created_at: '2026-11-01T10:00:00Z', finished_at: null, timed_out: false, score: 0, answers: [], ...overrides },
      ...extra,
    },
  });

  async function open(response, row = {}) {
    api.listAllMyEvaluations.mockResolvedValue({ items: [{ id: 1, title: 'Soal', is_open: true, ...row }] });
    api.getMyEvaluation.mockResolvedValue(response);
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
    api.saveMyEvaluationAnswers.mockResolvedValue({ success: true });
  });

  afterEach(() => {
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('restores the saved answers', async () => {
    await open(attempt({ answers: { 101: 'b' } }));

    expect(card(0).props('modelValue')).toBe('b');
    expect(card(1).props('modelValue')).toBe('');
    expect(api.saveMyEvaluationAnswers).not.toHaveBeenCalled();
  });

  it('saves every answer so far after a change', async () => {
    await open(attempt({ answers: { 101: 'b' } }));

    await card(1).vm.$emit('update:modelValue', 'a');
    await vi.advanceTimersByTimeAsync(1000);

    expect(api.saveMyEvaluationAnswers).toHaveBeenCalledExactlyOnceWith('1', { 101: 'b', 102: 'a' });
    expect(wrapper.text()).toContain('Jawaban tersimpan');
  });

  it('warns while answers cannot be saved', async () => {
    await open(attempt());
    api.saveMyEvaluationAnswers.mockRejectedValueOnce('Koneksi gagal.');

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
    api.updateMyEvaluation.mockResolvedValue({ success: false, message: 'Sudah berakhir.' });
    api.getMyEvaluation.mockResolvedValue(attempt({ finished_at: '2026-11-01T11:00:00Z', timed_out: true, score: 50, answers: { 101: 'a' } }));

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
    api.updateMyEvaluation.mockResolvedValue(attempt({ finished_at: '2026-11-01T10:06:00Z', score: 100, answers: { 101: 'a' } }));

    await card(0).vm.$emit('update:modelValue', 'a');
    wrapper.findComponent({ name: 'Countdown' }).vm.$emit('finished');
    await vi.advanceTimersByTimeAsync(10000);

    expect(api.updateMyEvaluation).toHaveBeenCalledExactlyOnceWith('1', { 101: 'a' });
    expect(api.saveMyEvaluationAnswers).not.toHaveBeenCalled();
  });
});

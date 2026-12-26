import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import * as api from '@/api';
import LoginForm from '@/components/auth/LoginForm.vue';
import RegisterForm from '@/components/auth/RegisterForm.vue';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm.vue';
import ResetPasswordForm from '@/components/auth/ResetPasswordForm.vue';
import { ProfileForm } from '@/components/profile';

vi.mock('@/api', () => ({
  login: vi.fn(),
  register: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
  getUser: vi.fn(),
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
}));
vi.mock('vue-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { token: 'token' }, query: { email: 'aisyah@example.com' } }),
}));

/** Validation is debounced and asynchronous, so wait for it rather than for a fixed number of ticks. */
const settle = async () => {
  await flushPromises();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await flushPromises();
};

const open = async (form) => {
  const wrapper = mount(form, { global: { stubs: { RouterLink: true } } });
  await settle();
  return wrapper;
};

const fill = async (wrapper, values) => {
  for (const [name, value] of Object.entries(values)) {
    await wrapper.get(`[name="${name}"]`).setValue(value);
  }
};

const submit = async (wrapper) => {
  await wrapper.get('form').trigger('submit');
  await settle();
};

const errors = (wrapper) => wrapper.findAll('p[id$="-form-item-message"]').map((message) => message.text()).filter(Boolean);

const person = {
  name: 'Aisyah Rahma',
  nickname: 'Aisyah',
  age: 30,
  address: 'Bandung',
  occupation: 'Guru',
  phone: '081234567890',
  email: 'aisyah@example.com',
  motivation: 'Belajar',
};

beforeEach(() => vi.clearAllMocks());

describe('LoginForm.vue', () => {
  it('asks for both fields', async () => {
    const wrapper = await open(LoginForm);
    await submit(wrapper);

    expect(errors(wrapper)).toEqual(['ID KontaQ harus diisi', 'Password harus diisi']);
    expect(api.login).not.toHaveBeenCalled();
  });

  it('asks again for a field that was emptied', async () => {
    const wrapper = await open(LoginForm);
    await fill(wrapper, { username: 'a', password: 'secret' });
    await fill(wrapper, { username: '' });
    await submit(wrapper);

    expect(errors(wrapper)).toEqual(['ID KontaQ harus diisi']);
  });

  it('logs in', async () => {
    const wrapper = await open(LoginForm);
    await fill(wrapper, { username: 'aisyah', password: 'secret' });
    await submit(wrapper);

    expect(api.login).toHaveBeenCalledExactlyOnceWith({ login: 'aisyah', password: 'secret' });
  });
});

describe('ForgotPasswordForm.vue', () => {
  it('refuses a missing or invalid email', async () => {
    const wrapper = await open(ForgotPasswordForm);
    await submit(wrapper);
    expect(errors(wrapper)).toEqual(['Email tidak valid']);

    await fill(wrapper, { email: 'bukan-email' });
    await submit(wrapper);
    expect(errors(wrapper)).toEqual(['Email tidak valid']);
    expect(api.forgotPassword).not.toHaveBeenCalled();
  });

  it('requests a link', async () => {
    const wrapper = await open(ForgotPasswordForm);
    await fill(wrapper, { email: 'aisyah@example.com' });
    await submit(wrapper);

    expect(api.forgotPassword).toHaveBeenCalledExactlyOnceWith('aisyah@example.com');
  });
});

describe('ResetPasswordForm.vue', () => {
  it('asks for a password of at least 8 characters', async () => {
    const wrapper = await open(ResetPasswordForm);
    await submit(wrapper);
    expect(errors(wrapper)).toEqual(['Password minimal 8 karakter', 'Ulangi password']);

    await fill(wrapper, { password: 'pendek', password_confirmation: 'pendek' });
    await submit(wrapper);
    expect(errors(wrapper)).toEqual(['Password minimal 8 karakter']);
  });

  it('refuses passwords that differ', async () => {
    const wrapper = await open(ResetPasswordForm);
    await fill(wrapper, { password: 'rahasia123', password_confirmation: 'rahasia124' });
    await submit(wrapper);

    expect(errors(wrapper)).toEqual(['Password tidak sama']);
    expect(api.resetPassword).not.toHaveBeenCalled();
  });

  it('resets the password', async () => {
    const wrapper = await open(ResetPasswordForm);
    await fill(wrapper, { password: 'rahasia123', password_confirmation: 'rahasia123' });
    await submit(wrapper);

    expect(api.resetPassword).toHaveBeenCalledExactlyOnceWith({
      token: 'token',
      email: 'aisyah@example.com',
      password: 'rahasia123',
      password_confirmation: 'rahasia123',
    });
  });
});

describe('RegisterForm.vue', () => {
  const passwords = { password: 'rahasia', password_confirmation: 'rahasia' };

  it('says what is missing, in Indonesian', async () => {
    const wrapper = await open(RegisterForm);
    await submit(wrapper);

    expect(errors(wrapper)).toEqual([
      'Nama lengkap harus diisi',
      'Nama panggilan harus diisi',
      'Pilih jenis kelamin',
      'Usia harus angka',
      'Alamat harus diisi',
      'Pekerjaan harus diisi',
      'Nomor HP harus diisi',
      'Email tidak valid',
      'Motivasi harus diisi',
      'Password minimal 6 karakter',
      'Ulangi password',
    ]);
  });

  it('refuses an age that is too low or removed, and passwords that differ', async () => {
    const wrapper = await open(RegisterForm);
    await fill(wrapper, { ...person, ...passwords, age: 9 });
    await wrapper.get('#gender-f').trigger('click');
    await submit(wrapper);
    expect(errors(wrapper)).toEqual(['Usia minimal 10 tahun']);

    await fill(wrapper, { age: '' });
    await submit(wrapper);
    expect(errors(wrapper)).toEqual(['Usia harus angka']);

    await fill(wrapper, { age: 30, password_confirmation: 'berbeda' });
    await submit(wrapper);
    expect(errors(wrapper)).toEqual(['Password tidak cocok']);
    expect(api.register).not.toHaveBeenCalled();
  });

  it('registers', async () => {
    const wrapper = await open(RegisterForm);
    await fill(wrapper, { ...person, ...passwords });
    await wrapper.get('#gender-f').trigger('click');
    await submit(wrapper);

    expect(errors(wrapper)).toEqual([]);
    expect(api.register).toHaveBeenCalledExactlyOnceWith({ ...person, ...passwords, gender: 'f' });
  });
});

describe('ProfileForm.vue', () => {
  it('sends the profile without the fields the form does not show', async () => {
    api.getProfile.mockResolvedValue({ data: { id: 7, level: 'member', group_id: 1, gender: 'f', ...person } });
    const wrapper = await open(ProfileForm);
    await fill(wrapper, { nickname: 'Ais', gender: 'm' });
    await submit(wrapper);

    expect(api.updateProfile).toHaveBeenCalledExactlyOnceWith({ ...person, nickname: 'Ais', gender: 'm' });
  });

  it('asks for what an existing member never filled in', async () => {
    api.getProfile.mockResolvedValue({ data: { ...person, nickname: null, gender: null, age: null, phone: null } });
    const wrapper = await open(ProfileForm);
    await submit(wrapper);

    expect(errors(wrapper).sort()).toEqual(['Nama panggilan harus diisi', 'Nomor HP harus diisi', 'Pilih jenis kelamin', 'Usia harus angka']);
    expect(api.updateProfile).not.toHaveBeenCalled();
  });
});

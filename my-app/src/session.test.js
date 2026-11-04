import { beforeEach, describe, expect, it } from 'vitest';
import { clearSession, getStoredUser, getToken, patchStoredUser, saveSession } from './session';

const USER = { id: 1, email: 'admin@example.com', role: 'admin' };

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

describe('session: хранение сессии', () => {
  it('сохраняет и читает токен и пользователя', () => {
    saveSession({ token: 'jwt-token', user: USER });

    expect(getToken()).toBe('jwt-token');
    expect(getStoredUser()).toEqual(USER);
  });

  it('очищает сессию при выходе', () => {
    saveSession({ token: 'jwt-token', user: USER });

    clearSession();

    expect(getToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });

  it('обновляет сохранённого пользователя без смены токена', () => {
    saveSession({ token: 'jwt-token', user: USER });

    patchStoredUser({ ...USER, email: 'new@example.com' });

    expect(getToken()).toBe('jwt-token');
    expect(getStoredUser().email).toBe('new@example.com');
  });

  // Контракт проекта (README, RUNBOOK): сессия хранится в localStorage
  // под ключами token/user и переживает перезагрузку страницы.
  it('сессия сохраняется в localStorage и переживает перезагрузку', () => {
    saveSession({ token: 'jwt-token', user: USER });

    expect(localStorage.getItem('token')).toBe('jwt-token');
    expect(JSON.parse(localStorage.getItem('user'))).toEqual(USER);
  });

  it('повреждённый JSON пользователя не ломает чтение сессии', () => {
    localStorage.setItem('user', '{не json');

    expect(getStoredUser()).toBeNull();
  });
});

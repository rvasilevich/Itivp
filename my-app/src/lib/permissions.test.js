import { describe, expect, it } from 'vitest';
import { ADMIN_ONLY_PREFIXES, canAccess, homePathFor, isAdmin } from './permissions';

const ADMIN = { id: 1, email: 'admin@example.com', role: 'admin' };
const USER = { id: 2, email: 'user@example.com', role: 'user' };

describe('permissions: ролевая модель', () => {
  it('isAdmin определяет роль admin', () => {
    expect(isAdmin(ADMIN)).toBe(true);
    expect(isAdmin(USER)).toBe(false);
    expect(isAdmin(null)).toBe(false);
    expect(isAdmin({ role: 'superuser' })).toBe(false);
  });

  it('admin доступен ко всем маршрутам', () => {
    for (const prefix of ADMIN_ONLY_PREFIXES) {
      expect(canAccess(ADMIN, prefix)).toBe(true);
    }

    expect(canAccess(ADMIN, '/profile')).toBe(true);
    expect(canAccess(ADMIN, '/chat')).toBe(true);
  });

  it('user не попадает на маршруты администратора', () => {
    expect(canAccess(USER, '/')).toBe(false);
    expect(canAccess(USER, '/employees')).toBe(false);
    expect(canAccess(USER, '/departments')).toBe(false);
    expect(canAccess(USER, '/departments/IT')).toBe(false);
  });

  it('user доступен к профилю и чату', () => {
    expect(canAccess(USER, '/profile')).toBe(true);
    expect(canAccess(USER, '/chat')).toBe(true);
  });

  it('путь без ведущего слэша нормализуется', () => {
    expect(canAccess(USER, 'employees')).toBe(false);
    expect(canAccess(USER, 'profile')).toBe(true);
  });

  it('homePathFor: админ → дашборд, пользователь → профиль', () => {
    expect(homePathFor(ADMIN)).toBe('/');
    expect(homePathFor(USER)).toBe('/profile');
    expect(homePathFor(null)).toBe('/profile');
  });
});

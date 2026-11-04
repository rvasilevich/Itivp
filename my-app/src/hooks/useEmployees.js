import { useCallback, useEffect, useRef, useState } from 'react';
import { createEmployee, deleteEmployee, fetchEmployees, updateEmployee } from '../api';

// Пауза (мс) перед отправкой поискового запроса на сервер (debounce).
// Значение совпадает с README (ЛР №5): запрос уходит на сервер только после
// паузы в наборе текста, а не на каждый символ.
export const SEARCH_DEBOUNCE_MS = 500;

// useEmployees — общая логика работы со списком сотрудников:
// загрузка (GET), создание (POST), обновление (PUT), удаление (DELETE).
//
// Раньше эта логика жила внутри EmployeeList.jsx. После редизайна её
// используют три страницы (Дашборд, Отделы, Сотрудники), поэтому вынесена
// в отдельный хук — иначе пришлось бы дублировать код.
//
// search — серверный поиск (строка из поля ввода). Запрос с debounce
// отправляется на сервер, поэтому клиентская фильтрация не нужна.
export default function useEmployees({ search = '', debounceMs = SEARCH_DEBOUNCE_MS } = {}) {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [debouncedSearch, setDebouncedSearch] = useState(search.trim());

  const hasDataRef = useRef(false);

  // ---------- Debounce поиска ----------
  // Ввод в поле поиска обновляет search мгновенно (чтобы поле было
  // отзывчивым), а на сервер запрос уходит только после паузы в 500 мс.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), debounceMs);

    return () => clearTimeout(timer);
  }, [search, debounceMs]);

  // ---------- Загрузка списка ----------
  const load = useCallback(async (signal) => {
    const isInitial = !hasDataRef.current;

    if (isInitial) setIsLoading(true);
    else if (debouncedSearch) setIsSearching(true);

    setError(null);

    try {
      const { data } = await fetchEmployees({ search: debouncedSearch, signal });

      if (signal?.aborted) return;

      setEmployees(data);
      hasDataRef.current = true;
    } catch (err) {
      if (err?.isCanceled || signal?.aborted) return;

      setError(err.message || 'Не удалось загрузить данные с сервера');
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
        setIsSearching(false);
      }
    }
  }, [debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();

    // Запрос данных из внешней системы (REST API) — обновление состояний
    // загрузки внутри такого эффекта является стандартным паттерном.
    // oxlint-disable-next-line react/set-state-in-effect
    load(controller.signal);

    return () => controller.abort();
  }, [load, reloadToken]);

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  // Повторная загрузка после ошибки (кнопка «Повторить»)
  const retry = useCallback(() => {
    setError(null);
    setIsLoading(true);
    hasDataRef.current = false;
    setReloadToken((token) => token + 1);
  }, []);

  // ---------- Создание ----------
  const create = useCallback(async (payload) => {
    const { data } = await createEmployee(payload);

    setEmployees((prev) => [...prev, data]);

    return data;
  }, []);

  // ---------- Обновление ----------
  const update = useCallback(async (id, payload) => {
    const { data } = await updateEmployee(id, payload);

    setEmployees((prev) => prev.map((employee) => (employee.id === id ? data : employee)));

    return data;
  }, []);

  // ---------- Удаление ----------
  const remove = useCallback(async (id) => {
    await deleteEmployee(id);

    setEmployees((prev) => prev.filter((employee) => employee.id !== id));
  }, []);

  return { employees, isLoading, isSearching, error, reload, retry, create, update, remove };
}

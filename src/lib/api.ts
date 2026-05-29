const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${err}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

function qs(params: Record<string, string | undefined>): string {
  const q = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(v!)}`)
    .join('&');
  return q ? `?${q}` : '';
}

export const api = {
  countries: {
    list: () => apiFetch<any[]>('/countries'),
    create: (data: any) => apiFetch<any>('/countries', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => apiFetch<any>(`/countries/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => apiFetch<void>(`/countries/${id}`, { method: 'DELETE' }),
  },

  restaurants: {
    list: (params?: { countryId?: string }) =>
      apiFetch<any[]>(`/restaurants${qs({ countryId: params?.countryId })}`),
    get: (id: string) => apiFetch<any>(`/restaurants/${id}`),
    create: (data: any) => apiFetch<any>('/restaurants', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => apiFetch<any>(`/restaurants/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => apiFetch<void>(`/restaurants/${id}`, { method: 'DELETE' }),
  },

  users: {
    list: (params?: { role?: string; countryId?: string }) =>
      apiFetch<any[]>(`/users${qs({ role: params?.role, countryId: params?.countryId })}`),
    create: (data: any) => apiFetch<any>('/users', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => apiFetch<any>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => apiFetch<void>(`/users/${id}`, { method: 'DELETE' }),
  },

  menus: {
    getFull: (restaurantId: string) => apiFetch<any[]>(`/menus/full?restaurantId=${restaurantId}`),
  },

  menuCategories: {
    create: (data: any) => apiFetch<any>('/menu-categories', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => apiFetch<any>(`/menu-categories/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => apiFetch<void>(`/menu-categories/${id}`, { method: 'DELETE' }),
  },

  menuItems: {
    create: (data: any) => apiFetch<any>('/menu-items', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => apiFetch<any>(`/menu-items/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => apiFetch<void>(`/menu-items/${id}`, { method: 'DELETE' }),
  },

  orders: {
    list: (params: { restaurantId?: string; countryId?: string; tableId?: string; status?: string }) =>
      apiFetch<any[]>(`/orders${qs(params)}`),
    create: (data: any) => apiFetch<any>('/orders', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => apiFetch<any>(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  },

  transactions: {
    list: (params?: { restaurantId?: string; countryId?: string; startDate?: string; endDate?: string }) =>
      apiFetch<any[]>(`/transactions${qs(params ?? {})}`),
    create: (data: any) => apiFetch<any>('/transactions', { method: 'POST', body: JSON.stringify(data) }),
  },

  qrTables: {
    list: (restaurantId: string) => apiFetch<any[]>(`/qr-tables?restaurantId=${restaurantId}`),
    create: (data: any) => apiFetch<any>('/qr-tables', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => apiFetch<any>(`/qr-tables/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => apiFetch<void>(`/qr-tables/${id}`, { method: 'DELETE' }),
  },

  printers: {
    list: (restaurantId: string) => apiFetch<any[]>(`/printers?restaurantId=${restaurantId}`),
    create: (data: any) => apiFetch<any>('/printers', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => apiFetch<any>(`/printers/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => apiFetch<void>(`/printers/${id}`, { method: 'DELETE' }),
  },

  inventory: {
    list: (restaurantId: string) => apiFetch<any[]>(`/inventory?restaurantId=${restaurantId}`),
    create: (data: any) => apiFetch<any>('/inventory', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => apiFetch<any>(`/inventory/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => apiFetch<void>(`/inventory/${id}`, { method: 'DELETE' }),
  },
};

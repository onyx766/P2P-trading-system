import type {
  AdminOverview, AdminUserRow, Chain, Message, OrderConfig, OrderDetail, OrderRow, OrderStatus,
  PlatformSettings, Role, Session, TraderDesk, User,
} from './types'

/** An error the server answered with (status 4xx/5xx), or status 0 when it could not be reached. */
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch('/api' + path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }
  const data: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
      ? data.error
      : 'Something went wrong. Please try again.'
    throw new ApiError(res.status, message)
  }
  return data as T
}

const get = <T>(path: string) => request<T>('GET', path)
const post = <T>(path: string, body: unknown = {}) => request<T>('POST', path, body)
const put = <T>(path: string, body: unknown) => request<T>('PUT', path, body)

export interface NewOrder {
  fromChain: Chain
  toChain: Chain
  amount: number
  minReceive: number
  destAddress: string
  expiry: number
}

export interface ProfileUpdate {
  name: string
  ethAddress: string
  solAddress: string
  notify: boolean
  password?: string
}

/** Every call the app makes, in one place. */
export const api = {
  session: () => get<Session>('/session'),
  login: (body: { email: string; password: string; remember: boolean }) => post<Session>('/login', body),
  logout: () => post<{ ok: true }>('/logout'),
  register: (body: { name: string; email: string; password: string; role: Exclude<Role, 'admin'> }) =>
    post<Message & { role: Role; pending: boolean }>('/register', body),
  saveProfile: (body: ProfileUpdate) => put<Message & { user: User }>('/profile', body),

  myOrders: () => get<{ orders: OrderRow[] }>('/orders'),
  orderConfig: () => get<OrderConfig>('/orders/config'),
  createOrder: (body: NewOrder) => post<Message & { id: number }>('/orders', body),
  order: (id: number) => get<OrderDetail>(`/orders/${id}`),
  bid: (id: number, body: { receiveAmount: number; note: string }) => post<Message>(`/orders/${id}/bid`, body),
  acceptBid: (id: number, bidId: number) => post<Message>(`/orders/${id}/accept/${bidId}`),
  lock: (id: number, tx: string) => post<Message>(`/orders/${id}/lock`, { tx }),
  deliver: (id: number, tx: string) => post<Message>(`/orders/${id}/deliver`, { tx }),
  confirm: (id: number) => post<Message>(`/orders/${id}/confirm`),
  dispute: (id: number, reason: string) => post<Message>(`/orders/${id}/dispute`, { reason }),
  cancel: (id: number) => post<Message>(`/orders/${id}/cancel`),

  traderDesk: () => get<TraderDesk>('/trader/desk'),

  adminOverview: () => get<AdminOverview>('/admin/overview'),
  adminUsers: () => get<{ users: AdminUserRow[] }>('/admin/users'),
  adminUserAction: (id: number, action: 'approve' | 'ban' | 'unban') => post<Message>(`/admin/users/${id}/${action}`),
  adminOrders: (status: OrderStatus | '') => get<{ orders: OrderRow[] }>(`/admin/orders${status ? `?status=${status}` : ''}`),
  adminResolve: (id: number, body: { decision: 'complete' | 'refund' | 'payout'; tx?: string }) =>
    post<Message>(`/admin/orders/${id}/resolve`, body),
  adminSettings: () => get<{ values: PlatformSettings }>('/admin/settings'),
  saveAdminSettings: (values: PlatformSettings) => put<Message & { values: PlatformSettings }>('/admin/settings', values),
}

// The shapes the JSON API returns. They mirror src/serialize.js on the server.

export type Role = 'user' | 'trader' | 'admin'
export type AccountStatus = 'active' | 'pending' | 'banned'
export type Chain = 'ethereum' | 'solana'
export type OrderStatus =
  | 'OPEN' | 'ACCEPTED' | 'LOCKED' | 'DELIVERED' | 'COMPLETED'
  | 'DISPUTED' | 'REFUNDED' | 'CANCELLED' | 'EXPIRED'
export type BidStatus = 'ACTIVE' | 'ACCEPTED' | 'REJECTED'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  status: AccountStatus
  ethAddress: string
  solAddress: string
  notify: boolean
}

export interface Site {
  feePercent: number
  lockMinutes: number
  deliveryMinutes: number
  /** Smallest and largest order a user may post, in USDT. */
  minOrder: number
  maxOrder: number
  /** How long a new order stays open for bids by default, in minutes. */
  orderMinutes: number
  contactEmail: string
  social: { discord: string; twitter: string; github: string }
}

export interface Session {
  user: User | null
  site: Site
  demo: boolean
}

/** One line in an order list. Optional fields depend on which list it came from. */
export interface OrderRow {
  id: number
  amount: number
  token: string
  fromChain: Chain
  toChain: Chain
  minReceive: number
  status: OrderStatus
  expiresAt: string
  createdAt: string
  payoutTx: string | null
  bidCount?: number
  best?: number | null
  myBid?: number | null
  userEmail?: string
}

export interface Order {
  id: number
  amount: number
  token: string
  fromChain: Chain
  toChain: Chain
  destAddress: string
  minReceive: number
  status: OrderStatus
  expiresAt: string
  createdAt: string
  fee: number
  lockTx: string | null
  deliverTx: string | null
  payoutTx: string | null
  refundTx: string | null
  disputeReason: string | null
  userName?: string
}

export interface Bid {
  id: number
  traderName: string
  receiveAmount: number
  note: string
  status: BidStatus
  createdAt: string
}

export interface OrderEvent {
  id: number
  message: string
  createdAt: string
}

export interface NetworkInfo {
  ethChainId: number | null
  solCluster: 'mainnet-beta' | 'devnet' | 'testnet' | null
}

export interface OrderDetail {
  order: Order
  bids: Bid[]
  best: number | null
  myBid: Bid | null
  win: { id: number; traderName: string; receiveAmount: number } | null
  events: OrderEvent[]
  isOwner: boolean
  isWinner: boolean
  demo: boolean
  escrow: string | null
  walletPay: { chainId: number; token: string; to: string } | null
  network: NetworkInfo
  /** Only sent to admins: who to contact and where escrow money goes on the order's source chain. */
  adminInfo: { userEmail: string; refundAddress: string | null; traderEmail: string | null; payoutAddress: string | null } | null
  payout: number
  feePercent: number
  lockMinutes: number
  deliveryMinutes: number
}

export interface OrderConfig {
  min: number
  max: number
  expiry: number
  feePercent: number
  lockMinutes: number
  deliveryMinutes: number
}

export interface MyBidRow {
  id: number
  orderId: number
  receiveAmount: number
  status: BidStatus
  createdAt: string
  amount: number
  orderStatus: OrderStatus
  fromChain: Chain
  toChain: Chain
  orderExpiresAt: string
}

export interface TraderDesk {
  open: OrderRow[]
  mine: MyBidRow[]
  won: { count: number; volume: number }
  feePercent: number
}

export interface AdminOverview {
  stats: {
    users: number
    traders: number
    pending: number
    open: number
    disputes: number
    payouts: number
    volume: number
    fees: number
  }
  attention: OrderRow[]
}

export interface AdminUserRow {
  id: number
  name: string
  email: string
  role: Exclude<Role, 'admin'>
  status: AccountStatus
  createdAt: string
}

export interface PlatformSettings {
  fee_percent: number
  min_order: number
  max_order: number
  order_expiry_minutes: number
  lock_minutes: number
  delivery_minutes: number
}

export interface Message { message: string }

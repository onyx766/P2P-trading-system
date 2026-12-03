import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { io, type Socket } from 'socket.io-client'
import { toast } from 'sonner'
import { CHAINS } from './chains'
import { fmt } from './format'
import { keys, queryClient, refreshOrders } from './query'
import type { Chain, Role } from './types'

// One socket.io connection for the signed-in app. The server pushes three small events:
//   orders:changed  an order in one of your lists changed  -> refetch lists
//   order:update    the order you are looking at changed   -> refetch that order
//   order:new       (traders) a new order was published    -> toast + refetch the desk
// Events carry ids only; the data itself always comes from the API, which applies the access rules.

let socket: Socket | null = null
const getSocket = () => (socket ??= io({ autoConnect: false }))

const LiveContext = createContext(false)
/** True while the live connection is up. */
export const useLive = () => useContext(LiveContext)

export function LiveProvider({ role, children }: { role: Role; children: ReactNode }) {
  const [connected, setConnected] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const s = getSocket()
    const onConnect = () => {
      setConnected(true)
      refreshOrders() // catch up on anything missed while offline
    }
    const onDisconnect = () => setConnected(false)
    const onChanged = ({ id }: { id: number }) => refreshOrders(id)
    const onNew = (o: { id: number; amount: number; from_chain: Chain; to_chain: Chain }) => {
      void queryClient.invalidateQueries({ queryKey: keys.traderDesk })
      toast(`New order #${o.id}`, {
        description: `${fmt(o.amount)} USDT · ${CHAINS[o.from_chain].label} → ${CHAINS[o.to_chain].label}`,
        action: { label: 'Bid', onClick: () => navigate(`/orders/${o.id}`) },
      })
    }
    s.on('connect', onConnect)
    s.on('disconnect', onDisconnect)
    s.on('orders:changed', onChanged)
    if (role === 'trader') s.on('order:new', onNew)
    s.connect()
    return () => {
      s.off('connect', onConnect)
      s.off('disconnect', onDisconnect)
      s.off('orders:changed', onChanged)
      s.off('order:new', onNew)
      s.disconnect()
      setConnected(false)
    }
  }, [role, navigate])

  return <LiveContext value={connected}>{children}</LiveContext>
}

/** Keeps one order page fresh: joins the order's room and refetches when the server says it changed. */
export function useWatchOrder(id: number) {
  useEffect(() => {
    if (!Number.isInteger(id)) return
    const s = getSocket()
    const watch = () => s.emit('watch', id)
    const onUpdate = (e: { id: number }) => { if (e.id === id) void queryClient.invalidateQueries({ queryKey: keys.order(id) }) }
    if (s.connected) watch()
    s.on('connect', watch) // rooms are lost on reconnect, so join again
    s.on('order:update', onUpdate)
    return () => {
      s.off('connect', watch)
      s.off('order:update', onUpdate)
      if (s.connected) s.emit('unwatch', id)
    }
  }, [id])
}

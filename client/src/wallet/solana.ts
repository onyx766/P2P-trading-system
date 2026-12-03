import { getWallets, type Wallets } from '@wallet-standard/app'
import { useEffect, useState } from 'react'

// Solana wallets through the Wallet Standard: Phantom, Solflare, Backpack and others register themselves with the
// page, so no per-wallet adapter (and no Solana SDK) is needed just to read an address.

type StandardWallet = ReturnType<Wallets['get']>[number]
interface ConnectFeature {
  connect: (input?: { silent?: boolean }) => Promise<{ accounts: readonly { address: string; chains: readonly string[] }[] }>
}
/** The pre-standard provider Phantom still injects; used only if nothing registered the standard way. */
interface LegacyProvider { isPhantom?: boolean; connect: () => Promise<{ publicKey: { toString: () => string } }> }

export interface SolanaWallet {
  name: string
  icon: string | undefined
  /** Asks the wallet for access and returns the address of its first Solana account. */
  connect: () => Promise<string>
}

const isSolana = (chains: readonly string[]) => chains.some((c) => c.startsWith('solana:'))

function fromStandard(wallet: StandardWallet): SolanaWallet | null {
  const feature = wallet.features['standard:connect'] as ConnectFeature | undefined
  if (!feature || !isSolana(wallet.chains)) return null
  return {
    name: wallet.name,
    icon: wallet.icon,
    connect: async () => {
      const { accounts } = await feature.connect()
      const account = accounts.find((a) => isSolana(a.chains)) ?? wallet.accounts.find((a) => isSolana(a.chains))
      if (!account) throw new Error(`${wallet.name} did not share a Solana account.`)
      return account.address
    },
  }
}

function listWallets(): SolanaWallet[] {
  const standard = getWallets().get().map(fromStandard).filter((w) => w !== null)
  if (standard.length) return standard
  const w = window as unknown as { phantom?: { solana?: LegacyProvider }; solana?: LegacyProvider }
  const legacy = w.phantom?.solana ?? (w.solana?.isPhantom ? w.solana : undefined)
  return legacy ? [{ name: 'Phantom', icon: undefined, connect: async () => (await legacy.connect()).publicKey.toString() }] : []
}

/** The Solana wallets available in this browser, kept up to date as extensions register. */
export function useSolanaWallets() {
  const [wallets, setWallets] = useState(listWallets)
  useEffect(() => {
    const registry = getWallets()
    const refresh = () => setWallets(listWallets())
    const off = [registry.on('register', refresh), registry.on('unregister', refresh)]
    refresh()
    return () => off.forEach((stop) => stop())
  }, [])
  return wallets
}

import { createConfig, http, injected } from 'wagmi'
import { holesky, mainnet, sepolia } from 'wagmi/chains'

// Ethereum wallets through wagmi. Browser wallets announce themselves (EIP-6963), so MetaMask, Rabby, Coinbase
// Wallet and the rest all show up without a connector each. The app only ever asks a wallet for its address or
// for one USDT transfer, so the public RPC transports below are never used for anything that matters.
export const wagmiConfig = createConfig({
  chains: [mainnet, sepolia, holesky],
  connectors: [injected()],
  transports: { [mainnet.id]: http(), [sepolia.id]: http(), [holesky.id]: http() },
})

export type SupportedChainId = (typeof wagmiConfig)['chains'][number]['id']
export const isSupportedChain = (id: number): id is SupportedChainId => wagmiConfig.chains.some((c) => c.id === id)
export const chainName = (id: number) => wagmiConfig.chains.find((c) => c.id === id)?.name ?? `network ${id}`

declare module 'wagmi' {
  interface Register { config: typeof wagmiConfig }
}

/** Turns whatever a wallet threw into one plain sentence. */
export function walletError(error: unknown): string {
  const e = error as { code?: number; name?: string; shortMessage?: string; message?: string; cause?: { code?: number } } | null
  const text = e?.shortMessage || e?.message || ''
  if (e?.code === 4001 || e?.cause?.code === 4001 || e?.name === 'UserRejectedRequestError' || /user rejected|user denied|rejected the request|cancel/i.test(text)) {
    return 'You declined the request in your wallet.'
  }
  return text || 'The wallet did not respond. Please try again.'
}

/** Only inline images are shown as wallet icons; a remote URL would let an extension make the page call out. */
export const safeIcon = (icon: string | undefined) => (icon && icon.startsWith('data:image/') ? icon : undefined)

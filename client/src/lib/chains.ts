import type { Chain, NetworkInfo } from './types'

export const CHAINS: Record<Chain, { label: string; standard: string; placeholder: string; valid: (address: string) => boolean }> = {
  ethereum: {
    label: 'Ethereum',
    standard: 'ERC-20',
    placeholder: '0x…',
    valid: (a) => /^0x[a-fA-F0-9]{40}$/.test(a),
  },
  solana: {
    label: 'Solana',
    standard: 'SPL',
    placeholder: 'Base58 address',
    valid: (a) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a),
  },
}

export const otherChain = (chain: Chain): Chain => (chain === 'ethereum' ? 'solana' : 'ethereum')
/** "an Ethereum" / "a Solana", for sentences that name the chain. */
export const aChain = (chain: Chain) => `${chain === 'ethereum' ? 'an' : 'a'} ${CHAINS[chain].label}`

const ETH_EXPLORERS: Record<number, string> = {
  1: 'https://etherscan.io',
  11155111: 'https://sepolia.etherscan.io',
  17000: 'https://holesky.etherscan.io',
}

/** A block-explorer link for a transaction, or null when the network is unknown (always null in demo mode). */
export function txUrl(chain: Chain, tx: string, network: NetworkInfo): string | null {
  if (chain === 'ethereum') {
    const base = network.ethChainId ? ETH_EXPLORERS[network.ethChainId] : undefined
    return base && /^0x[a-fA-F0-9]{64}$/.test(tx) ? `${base}/tx/${tx}` : null
  }
  if (!network.solCluster) return null
  const cluster = network.solCluster === 'mainnet-beta' ? '' : `?cluster=${network.solCluster}`
  return `https://solscan.io/tx/${encodeURIComponent(tx)}${cluster}`
}

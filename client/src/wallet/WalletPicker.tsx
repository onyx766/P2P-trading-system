import { ExternalLink, LoaderCircle, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useConnect, useConnections, useConnectors, WagmiProvider } from 'wagmi'
import { Notice } from '@/components/feedback'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { aChain, CHAINS } from '@/lib/chains'
import type { Chain } from '@/lib/types'
import { safeIcon, wagmiConfig, walletError } from './evm'
import { useSolanaWallets } from './solana'

interface Option { key: string; name: string; icon: string | undefined; connect: () => Promise<string> }

const INSTALL: Record<Chain, { name: string; url: string }> = {
  ethereum: { name: 'MetaMask', url: 'https://metamask.io/download/' },
  solana: { name: 'Phantom', url: 'https://phantom.com/download' },
}

interface Props {
  chain: Chain
  onAddress: (address: string, walletName: string) => void
  onClose: () => void
}

/** A dialog listing this browser's wallets for one chain. Picking one connects it and returns its address.
    This file is loaded on demand (it pulls in the wallet libraries). */
export default function WalletPicker({ chain, onAddress, onClose }: Props) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Choose {aChain(chain)} wallet</DialogTitle>
          <DialogDescription>Your wallet will ask you to approve sharing its address. Nothing is signed or sent.</DialogDescription>
        </DialogHeader>
        {chain === 'ethereum'
          ? <WagmiProvider config={wagmiConfig}><EthereumOptions onAddress={onAddress} /></WagmiProvider>
          : <SolanaOptions onAddress={onAddress} />}
      </DialogContent>
    </Dialog>
  )
}

/** Ethereum wallets found in the browser, as pickable options. Shared with the "pay from wallet" flow. */
export function useEthereumOptions(): Option[] {
  const connectors = useConnectors()
  const connections = useConnections()
  const connect = useConnect()
  // Wallets that announce themselves are listed by name; the anonymous "injected" entry is only a fallback.
  const announced = connectors.filter((c) => c.type === 'injected' && c.id !== 'injected')
  const hasProvider = typeof window !== 'undefined' && 'ethereum' in window
  const list = announced.length ? announced : hasProvider ? connectors.filter((c) => c.id === 'injected') : []
  return list.map((connector) => ({
    key: connector.uid,
    name: connector.id === 'injected' ? 'Browser wallet' : connector.name,
    icon: safeIcon(connector.icon),
    connect: async () => {
      // A wallet that is already connected just hands back its current account.
      const existing = connections.find((c) => c.connector.uid === connector.uid)
      if (existing) return existing.accounts[0]
      return (await connect.mutateAsync({ connector })).accounts[0]
    },
  }))
}

function EthereumOptions({ onAddress }: Pick<Props, 'onAddress'>) {
  return <Options chain="ethereum" options={useEthereumOptions()} onAddress={onAddress} />
}

function SolanaOptions({ onAddress }: Pick<Props, 'onAddress'>) {
  const wallets = useSolanaWallets()
  return <Options chain="solana" options={wallets.map((w) => ({ key: w.name, name: w.name, icon: safeIcon(w.icon), connect: w.connect }))} onAddress={onAddress} />
}

export function Options({ chain, options, onAddress }: { chain: Chain; options: Option[]; onAddress: Props['onAddress'] }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (options.length === 0) {
    const install = INSTALL[chain]
    return (
      <div className="grid gap-4">
        <Notice tone="info" title={`No ${CHAINS[chain].label} wallet found in this browser`}>
          Install a wallet extension such as {install.name}, reload this page, and try again. You can also paste the address by hand.
        </Notice>
        <a
          href={install.url} target="_blank" rel="noreferrer noopener"
          className="inline-flex items-center gap-2 justify-self-start rounded-sm text-sm font-medium text-ink underline decoration-rule-strong underline-offset-4 transition-colors duration-[120ms] hover:text-ledger hover:decoration-ledger"
        >
          Get {install.name} <ExternalLink className="size-4" aria-hidden />
        </a>
      </div>
    )
  }

  const pick = async (option: Option) => {
    setBusy(option.key)
    setError(null)
    try {
      onAddress(await option.connect(), option.name)
    } catch (e) {
      setError(walletError(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="grid gap-3">
      {error && <Notice tone="danger" role="alert">{error}</Notice>}
      <ul className="grid gap-2">
        {options.map((option) => (
          <li key={option.key}>
            <button
              type="button" onClick={() => pick(option)} disabled={busy !== null}
              className="flex min-h-14 w-full items-center gap-3 rounded-md border border-rule-strong bg-background p-2.5 text-left transition-colors duration-[120ms] hover:bg-surface-3 disabled:opacity-60"
            >
              {/* The wallet's own logo, as the wallet supplies it. */}
              <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-sm">
                {option.icon ? <img src={option.icon} alt="" className="size-full object-cover" /> : <Wallet className="size-4 text-ink-3" aria-hidden />}
              </span>
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{option.name}</span>
              {busy === option.key
                ? <span className="flex items-center gap-2 text-xs text-ink-2"><LoaderCircle className="size-4 animate-spin" aria-hidden /> Check your wallet</span>
                : <span className="mono-caps text-ink-3">Connect</span>}
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-relaxed text-ink-3">To use a different account, switch to it inside your wallet first.</p>
    </div>
  )
}

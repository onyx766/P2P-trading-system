import { Wallet } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { erc20Abi, parseUnits } from 'viem'
import { useConnection, useSwitchChain, useWriteContract, WagmiProvider } from 'wagmi'
import { Notice } from '@/components/feedback'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { fmt, shorten } from '@/lib/format'
import { chainName, isSupportedChain, wagmiConfig, walletError, type SupportedChainId } from './evm'
import { Options, useEthereumOptions } from './WalletPicker'

interface Props {
  /** The escrow transfer the server expects: which network, which token contract, which escrow address. */
  pay: { chainId: number; token: string; to: string }
  /** USDT to send. */
  amount: number
  /** Called with the transaction hash once the wallet has broadcast it. */
  onHash: (hash: string) => void
}

/** "Pay from wallet": sends the order's USDT to escrow from a browser wallet and fills in the transaction hash.
    Only rendered for live Ethereum orders (never in demo mode). Loaded on demand. */
export default function PayWithWallet(props: Props) {
  if (!isSupportedChain(props.pay.chainId)) return null
  return <WagmiProvider config={wagmiConfig}><Pay {...props} chainId={props.pay.chainId} /></WagmiProvider>
}

function Pay({ pay, amount, onHash, chainId }: Props & { chainId: SupportedChainId }) {
  const connection = useConnection()
  const options = useEthereumOptions()
  const switchChain = useSwitchChain()
  const write = useWriteContract()
  const [choosing, setChoosing] = useState(false)
  const [step, setStep] = useState<null | 'network' | 'confirm'>(null)
  const [error, setError] = useState<string | null>(null)

  const send = async (currentChainId: number | undefined) => {
    setError(null)
    try {
      if (currentChainId !== chainId) {
        setStep('network')
        await switchChain.mutateAsync({ chainId })
      }
      setStep('confirm')
      const hash = await write.mutateAsync({
        chainId,
        address: pay.token as `0x${string}`,
        abi: erc20Abi,
        functionName: 'transfer',
        // Same rounding as the server's check: USDT has 6 decimals.
        args: [pay.to as `0x${string}`, parseUnits(amount.toFixed(6), 6)],
      })
      onHash(hash)
      toast.success('Transaction sent', { description: 'Give it a minute to confirm, then press "Verify and lock funds".' })
    } catch (e) {
      setError(walletError(e))
    } finally {
      setStep(null)
    }
  }

  return (
    <div className="mt-3 grid gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button variant="outline" size="sm" loading={step !== null} onClick={() => (connection.isConnected ? send(connection.chainId) : setChoosing(true))}>
          {step === null && <Wallet />}
          {step === 'network' ? `Switch to ${chainName(chainId)} in your wallet…` : step === 'confirm' ? 'Confirm in your wallet…' : 'Pay from wallet'}
        </Button>
        <span className="text-[13px] text-muted-foreground">
          {connection.address ? <>from <span className="font-mono text-foreground/90">{shorten(connection.address, 6, 4)}</span> on {chainName(chainId)}</> : `or send it yourself and paste the hash below`}
        </span>
      </div>
      {error && <Notice tone="danger" role="alert">{error}</Notice>}

      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pay from a wallet</DialogTitle>
            <DialogDescription>
              Connect the wallet that holds the USDT. You will then be asked to approve one transfer of {fmt(amount)} USDT to the escrow address on {chainName(chainId)}.
            </DialogDescription>
          </DialogHeader>
          <Options chain="ethereum" options={options} onAddress={() => { setChoosing(false); void send(undefined) }} />
        </DialogContent>
      </Dialog>
    </div>
  )
}

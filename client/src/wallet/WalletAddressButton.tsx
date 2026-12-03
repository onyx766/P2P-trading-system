import { Wallet } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { aChain } from '@/lib/chains'
import type { Chain } from '@/lib/types'

// The wallet libraries are only fetched when somebody actually opens the picker.
const WalletPicker = lazy(() => import('./WalletPicker'))

interface Props {
  /** Which chain's wallets to offer. */
  chain: Chain
  /** Called with the address of the wallet the visitor connected. */
  onAddress: (address: string) => void
  className?: string
}

/** "Use wallet" button: opens a picker of the browser's wallets for this chain and hands back the chosen address. */
export function WalletAddressButton({ chain, onAddress, className }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" className={className} onClick={() => setOpen(true)} aria-label={`Fill in from ${aChain(chain)} wallet`}>
        <Wallet /> Use wallet
      </Button>
      {open && (
        <Suspense fallback={null}>
          <WalletPicker
            chain={chain}
            onClose={() => setOpen(false)}
            onAddress={(address, wallet) => {
              onAddress(address)
              setOpen(false)
              toast.success(`Address filled in from ${wallet}`)
            }}
          />
        </Suspense>
      )}
    </>
  )
}

// The 3D model library: everything a scene needs, in one import. This module pulls in three.js, so it must only
// ever be loaded lazily (from inside stages.tsx), never from the page's entry bundle.

export { UsdtCoin, BtcCoin, BlankCoin, type Chain } from './coin/Coin'
export { COIN, type Detail } from './coin/geometry'
export { EscrowStand, FeeChip, Pedestal, stripColor } from './props/Props'
export { STAND, PEDESTAL, CHIP } from './props/geometry'
export { StudioRig, CANVAS_GL, EXPOSURE } from './rig/StudioRig'

// The desk kit: the building blocks of the landing page ("The Desk"). Section authors import from here and do
// not re-implement any of it. The design rules behind each piece are in the spec's 03-motifs.md.

// Page structure
export { Container, Section, SectionHeader, RailNote, RAIL_WIDTH } from './layout'
export type { ContainerProps, SectionProps, SectionHeaderProps, RailNoteProps } from './layout'

// Rules and reveals
export { Rule, Reveal, Wipe, useEnter } from './reveal'
export type { RuleProps, RevealProps, WipeProps, EnterOptions, EnterState } from './reveal'

// Labels, tags and the type scale
export { MonoLabel, Kicker, Tag, ExampleTag } from './labels'
export type { MonoLabelProps, KickerProps, TagProps, TagVariant } from './labels'
export { typo } from './typo'

// Ticket (product screens) and figure plates
export { Ticket, TicketPane, TicketRows, TicketRow, Perforation, TicketStub, RegistrationTicks, Plate } from './ticket'
export type { TicketProps, TicketPaneProps, TicketRowProps, PerforationProps, TicketStubProps, PlateProps } from './ticket'

// Paper (documents)
export { Paper, PaperRule, PaperRows, PaperRow, PaperFigures } from './paper'
export type { PaperProps, PaperRowsProps, PaperRowProps, PaperFiguresProps } from './paper'

// Tick ruler and bid ladder
export { TickRuler } from './tick-ruler'
export type { TickRulerProps } from './tick-ruler'
export { Ladder } from './ladder'
export type { LadderProps, LadderBid, LadderWords } from './ladder'

// Numbers
export { RollingNumber, usdt, pct, plain, clock } from './numbers'
export type { RollingNumberProps } from './numbers'

// Live terms and the example order
export { TermsStrip, useTerms, termCells } from './terms'
export type { TermsStripProps, TermCell, Terms } from './terms'
export { useExampleOrder, exampleOrder } from './example'
export type { ExampleOrder, ExampleBid } from './example'

// Marks
export { ChainMark, UsdtMark, Route } from './marks'
export type { ChainMarkProps, MarkProps, RouteProps } from './marks'

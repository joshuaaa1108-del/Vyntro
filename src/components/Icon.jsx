import {
  Archive,
  ArchiveRestore,
  ArrowLeftRight,
  ArrowUp,
  ChartColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  Delete,
  Download,
  House,
  List,
  Pencil,
  Plus,
  Send,
  Settings,
  Tag,
  Target,
  Wallet,
  X,
} from 'lucide-react'

// UI icons. Add one here to use it as <Icon name="..." />.
const ICONS = {
  home: House,
  list: List,
  plus: Plus,
  target: Target,
  chart: ChartColumn,
  wallet: Wallet,
  settings: Settings,
  back: ChevronLeft,
  forward: ChevronRight,
  close: X,
  check: Check,
  edit: Pencil,
  archive: Archive,
  restore: ArchiveRestore,
  tag: Tag,
  backspace: Delete,
  download: Download,
  swap: ArrowLeftRight,
  send: Send,
  up: ArrowUp,
}

export default function Icon({ name, size = 22, strokeWidth = 1.9, ...rest }) {
  const Glyph = ICONS[name]
  return <Glyph size={size} strokeWidth={strokeWidth} aria-hidden="true" {...rest} />
}

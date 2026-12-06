import {
  Apple,
  ArrowLeft,
  ArrowRight,
  Carrot,
  Check,
  Eye,
  EyeOff,
  Leaf,
  Lock,
  LockOpen,
  LogOut,
  Pencil,
  Plus,
  Search,
  SearchX,
  Circle,
  TriangleAlert,
  Sprout,
  Trash2,
  Wheat,
  X,
} from 'lucide-react'

// every icon the app uses (names from lucide.dev). To add one: import it above and add a line here.
const ICONS = {
  eye: Eye,
  'eye-off': EyeOff,
  logout: LogOut,
  search: Search,
  'search-x': SearchX,
  plus: Plus,
  check: Check,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  x: X,
  triangle: TriangleAlert,
  circle: Circle,
  edit: Pencil,
  delete: Trash2,
  leaf: Leaf,
  lock: Lock,
  unlock: LockOpen,
  sprout: Sprout,
  carrot: Carrot,
  apple: Apple,
  wheat: Wheat,
}

export type IconName = keyof typeof ICONS

type Props = {
  name: IconName
  size?: number // pixels
}

// one icon, same look everywhere. It takes the color of the text around it.
export default function Icon({ name, size = 20 }: Props) {
  const Lucide = ICONS[name]
  return <Lucide size={size} strokeWidth={2} aria-hidden="true" />
}

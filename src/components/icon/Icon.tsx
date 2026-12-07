import {
  AlertCircle,
  ArrowUp,
  MessageCircle,
  BarChart3,
  Bell,
  CloudRain,
  Sun,
  CloudSun,
  Cloud,
  CloudFog,
  CloudSnow,
  CloudLightning,
  PawPrint,
  Bookmark,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Footprints,
  GripVertical,
  Home,
  Camera,
  Link2,
  MapPin,
  Phone,
  Play,
  Plus,
  Route,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  User,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { IconName } from './icon-paths'

// 직접 그린 아이콘 대신 표준 세트(lucide)를 쓴다. 이름(IconName)은 그대로 유지해 호출부 수정이 없게.
const ICONS: Record<IconName, LucideIcon> = {
  home: Home,
  compass: Compass,
  bookmark: Bookmark,
  route: Route,
  user: User,
  link: Link2,
  search: Search,
  plus: Plus,
  check: Check,
  close: X,
  'chevron-right': ChevronRight,
  'chevron-left': ChevronLeft,
  pin: MapPin,
  clock: Clock,
  car: Car,
  walk: Footprints,
  star: Star,
  share: Share2,
  sparkle: Sparkles,
  alert: AlertCircle,
  play: Play,
  phone: Phone,
  instagram: Camera, // lucide에서 브랜드 아이콘이 빠져 카메라로 대체
  bell: Bell,
  trash: Trash2,
  grip: GripVertical,
  shield: ShieldCheck,
  paw: PawPrint,
  rain: CloudRain,
  sun: Sun,
  'cloud-sun': CloudSun,
  cloud: Cloud,
  fog: CloudFog,
  snow: CloudSnow,
  storm: CloudLightning,
  chart: BarChart3,
  chat: MessageCircle,
  send: ArrowUp,
}

export interface IconProps {
  name: IconName
  size?: number
  className?: string
  strokeWidth?: number
  filled?: boolean
}

export default function Icon({ name, size = 20, className = '', strokeWidth = 1.8, filled = false }: IconProps) {
  const Cmp = ICONS[name]
  return (
    <Cmp
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      aria-hidden="true"
    />
  )
}

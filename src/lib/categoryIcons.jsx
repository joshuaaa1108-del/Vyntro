import {
  Backpack,
  Banknote,
  Briefcase,
  Bus,
  Car,
  Coffee,
  Coins,
  Dumbbell,
  Film,
  Fuel,
  Gift,
  Gamepad2,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Landmark,
  PawPrint,
  PiggyBank,
  Plane,
  Receipt,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  Utensils,
  Wrench,
  Zap,
} from 'lucide-react'

/*
  Icon keys stored on each category -> the component that draws it.
  To offer a new icon: import it above and add one line here. Keys are saved in the
  database, so never rename an existing key.
*/
export const CATEGORY_ICONS = {
  utensils: Utensils,
  coffee: Coffee,
  bus: Bus,
  car: Car,
  fuel: Fuel,
  plane: Plane,
  receipt: Receipt,
  zap: Zap,
  smartphone: Smartphone,
  'shopping-bag': ShoppingBag,
  shirt: Shirt,
  'heart-pulse': HeartPulse,
  dumbbell: Dumbbell,
  'graduation-cap': GraduationCap,
  gift: Gift,
  film: Film,
  'gamepad-2': Gamepad2,
  'paw-print': PawPrint,
  wrench: Wrench,
  landmark: Landmark,
  'piggy-bank': PiggyBank,
  sparkles: Sparkles,
  briefcase: Briefcase,
  backpack: Backpack,
  store: Store,
  coins: Coins,
  'hand-coins': HandCoins,
  banknote: Banknote,
}

export const ICON_KEYS = Object.keys(CATEGORY_ICONS)

export function CategoryGlyph({ icon, size = 18 }) {
  const Glyph = CATEGORY_ICONS[icon] || Sparkles
  return <Glyph size={size} strokeWidth={1.9} aria-hidden="true" />
}

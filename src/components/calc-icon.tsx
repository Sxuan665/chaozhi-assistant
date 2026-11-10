import { Baby, Activity, Waves, Syringe, Stethoscope, Calculator } from 'lucide-react-taro'
import type { CalcCategoryKey } from '@/data/calculators'

const ICON_MAP: Record<CalcCategoryKey, typeof Baby> = {
  obstetrics: Baby,
  cardiac: Activity,
  vascular: Waves,
  smallparts: Syringe,
  abdomen: Stethoscope,
  other: Calculator,
}

interface CalcIconProps {
  category: CalcCategoryKey
  size?: number
  color?: string
  className?: string
}

export function CalcIcon({ category, size = 20, color = '#0d9488', className }: CalcIconProps) {
  const Icon = ICON_MAP[category] || Calculator
  return <Icon size={size} color={color} className={className} />
}
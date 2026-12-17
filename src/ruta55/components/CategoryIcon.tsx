import React from 'react';
import {
  Award,
  Briefcase,
  Building2,
  Bus,
  Compass,
  Flower2,
  HandHeart,
  HeartHandshake,
  HeartPulse,
  Home,
  Landmark,
  LifeBuoy,
  Pill,
  Receipt,
  Scale,
  ShieldCheck,
  Ticket,
  Users,
  Utensils,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';

interface CategoryIconProps {
  name: string;
  className?: string;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Utensils,
  Building2,
  Home,
  Landmark,
  Zap,
  Wrench,
  HeartPulse,
  Pill,
  Bus,
  HandHeart,
  ShieldCheck,
  Receipt,
  Wifi,
  Briefcase,
  Award,
  Scale,
  LifeBuoy,
  Ticket,
  Users,
  Flower2,
  HeartHandshake,
};

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name,
  className = 'w-5 h-5',
}) => {
  const IconComponent = ICON_MAP[name] || Compass;
  return <IconComponent className={className} aria-hidden="true" />;
};

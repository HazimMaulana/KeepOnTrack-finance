"use client";

import {
  Briefcase,
  Gift,
  Store,
  Laptop,
  TrendingUp,
  Sparkles,
  RotateCcw,
  PlusCircle,
  Utensils,
  ShoppingCart,
  Car,
  Zap,
  Home,
  HeartPulse,
  GraduationCap,
  Tv,
  ShoppingBag,
  Users,
  HandHeart,
  CreditCard,
  PiggyBank,
  Smile,
  Plane,
  MoreHorizontal,
  Tag,
  Wallet,
  Landmark,
  Smartphone,
  ArrowLeftRight,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  briefcase: Briefcase,
  gift: Gift,
  store: Store,
  laptop: Laptop,
  "trending-up": TrendingUp,
  sparkles: Sparkles,
  "rotate-ccw": RotateCcw,
  "plus-circle": PlusCircle,
  utensils: Utensils,
  "shopping-cart": ShoppingCart,
  car: Car,
  zap: Zap,
  home: Home,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  tv: Tv,
  "shopping-bag": ShoppingBag,
  users: Users,
  "hand-heart": HandHeart,
  "credit-card": CreditCard,
  "piggy-bank": PiggyBank,
  smile: Smile,
  plane: Plane,
  "more-horizontal": MoreHorizontal,
  tag: Tag,
  wallet: Wallet,
  landmark: Landmark,
  smartphone: Smartphone,
  transfer: ArrowLeftRight,
};

export function CategoryIcon({
  name,
  className = "h-4 w-4",
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = (name && ICON_MAP[name]) || Tag;
  return <Icon className={className} />;
}

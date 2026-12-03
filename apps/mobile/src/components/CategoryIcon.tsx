import React from 'react';
import {
  Banknote,
  Briefcase,
  Building2,
  Car,
  Coins,
  CreditCard,
  Film,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  Shield,
  ShoppingBag,
  Smartphone,
  Store,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react-native';

interface CategoryIconProps {
  name: string;
  color: string;
  size?: number;
}

export function CategoryIcon({ name, color, size = 17 }: CategoryIconProps) {
  switch (name) {
    case 'briefcase':
      return <Briefcase size={size} color={color} />;
    case 'store':
      return <Store size={size} color={color} />;
    case 'laptop':
      return <Laptop size={size} color={color} />;
    case 'building':
      return <Building2 size={size} color={color} />;
    case 'trending-up':
      return <TrendingUp size={size} color={color} />;
    case 'landmark':
      return <Landmark size={size} color={color} />;
    case 'home':
      return <Home size={size} color={color} />;
    case 'utensils':
      return <Utensils size={size} color={color} />;
    case 'car':
      return <Car size={size} color={color} />;
    case 'coins':
      return <Coins size={size} color={color} />;
    case 'zap':
      return <Zap size={size} color={color} />;
    case 'heart-pulse':
      return <HeartPulse size={size} color={color} />;
    case 'graduation-cap':
      return <GraduationCap size={size} color={color} />;
    case 'credit-card':
      return <CreditCard size={size} color={color} />;
    case 'shield':
      return <Shield size={size} color={color} />;
    case 'film':
      return <Film size={size} color={color} />;
    case 'shopping-bag':
      return <ShoppingBag size={size} color={color} />;
    case 'banknote':
      return <Banknote size={size} color={color} />;
    case 'smartphone':
      return <Smartphone size={size} color={color} />;
    case 'wallet':
      return <Wallet size={size} color={color} />;
    default:
      return <Tag size={size} color={color} />;
  }
}

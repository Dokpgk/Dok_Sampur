import {
  AlertTriangle,
  ClipboardCheck,
  FileText,
  Megaphone,
  Utensils,
} from 'lucide-react';
import { getCategoryStyle } from '../lib/constants';

interface CategoryIconProps {
  category: string;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-4 h-4' }: CategoryIconProps) {
  const style = getCategoryStyle(category);
  switch (style.iconKey) {
    case 'bullhorn':
      return <Megaphone className={className} />;
    case 'clipboard':
      return <ClipboardCheck className={className} />;
    case 'warning':
      return <AlertTriangle className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    default:
      return <FileText className={className} />;
  }
}

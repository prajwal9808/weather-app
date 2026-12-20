import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import type { WeatherKind } from '../lib/weather';

interface WeatherGlyphProps {
  kind: WeatherKind;
  isDay?: boolean;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function WeatherGlyph({
  kind,
  isDay = true,
  size = 28,
  strokeWidth = 1.8,
  className,
}: WeatherGlyphProps) {
  let Icon: typeof Sun;
  switch (kind) {
    case 'clear':
      Icon = isDay ? Sun : Moon;
      break;
    case 'partly-cloudy':
      Icon = isDay ? CloudSun : CloudMoon;
      break;
    case 'fog':
      Icon = CloudFog;
      break;
    case 'drizzle':
      Icon = CloudDrizzle;
      break;
    case 'rain':
      Icon = CloudRain;
      break;
    case 'snow':
      Icon = CloudSnow;
      break;
    case 'thunder':
      Icon = CloudLightning;
      break;
    default:
      Icon = Cloud;
  }

  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}

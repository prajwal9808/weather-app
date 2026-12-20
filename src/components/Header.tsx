import type { Units, View } from '../types';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  view: View;
  units: Units;
  onNavigate: (view: View) => void;
  onUnitsChange: (units: Units) => void;
}

export function Header({ view, units, onNavigate, onUnitsChange }: HeaderProps) {
  return (
    <header className="site-header">
      <div className="page-shell site-header__inner">
        <button
          type="button"
          className="brand"
          onClick={() => onNavigate('today')}
          aria-label="SKY CRED — go to today’s weather"
        >
          <BrandMark size={38} />
          <span className="brand__text">SKY CRED</span>
        </button>

        <nav className="site-nav" aria-label="Primary navigation">
          <button
            type="button"
            className={`site-nav__item${view === 'today' ? ' is-active' : ''}`}
            aria-current={view === 'today' ? 'page' : undefined}
            onClick={() => onNavigate('today')}
          >
            Today
          </button>
          <button
            type="button"
            className={`site-nav__item${view === 'explore' ? ' is-active' : ''}`}
            aria-current={view === 'explore' ? 'page' : undefined}
            onClick={() => onNavigate('explore')}
          >
            Explore
          </button>
        </nav>

        <div className="unit-toggle" role="group" aria-label="Temperature units">
          <button
            type="button"
            className={units === 'metric' ? 'is-active' : ''}
            aria-pressed={units === 'metric'}
            onClick={() => onUnitsChange('metric')}
          >
            °C
          </button>
          <button
            type="button"
            className={units === 'imperial' ? 'is-active' : ''}
            aria-pressed={units === 'imperial'}
            onClick={() => onUnitsChange('imperial')}
          >
            °F
          </button>
        </div>
      </div>
    </header>
  );
}

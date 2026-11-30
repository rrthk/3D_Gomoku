/**
 * Reusable crisp SVG shape badge for Stone Costumes (Sphere, Star, Cube, Tetrahedron)
 * colored accurately as Black or White stones.
 */

import React from 'react';
import { Player, StoneCostume } from '../types/game';

interface StoneCostumeIconProps {
  costume: StoneCostume;
  player: Player;
  className?: string;
}

export const StoneCostumeIcon: React.FC<StoneCostumeIconProps> = ({
  costume,
  player,
  className = 'w-4 h-4',
}) => {
  const isBlack = player === 'black';
  const fill = isBlack ? '#14171f' : '#f8fafc';
  const stroke = isBlack ? '#64748b' : '#94a3b8';

  switch (costume) {
    case 'star':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon
            points="12,2.2 14.9,8.4 21.7,9.2 16.6,13.9 18,20.6 12,17.2 6,20.6 7.4,13.9 2.3,9.2 9.1,8.4"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'cube':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon
            points="12,2.5 20,7 20,17 12,21.5 4,17 4,7"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <polyline
            points="4,7 12,11.5 20,7"
            fill="none"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line
            x1="12"
            y1="11.5"
            x2="12"
            y2="21.5"
            stroke={stroke}
            strokeWidth="1.4"
          />
        </svg>
      );
    case 'tetrahedron':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon
            points="12,3 21,18.5 3,18.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <polyline
            points="12,3 12,14.5 21,18.5"
            fill="none"
            stroke={stroke}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <line
            x1="12"
            y1="14.5"
            x2="3"
            y2="18.5"
            stroke={stroke}
            strokeWidth="1.3"
          />
        </svg>
      );
    case 'hamburger':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Top bun */}
          <path
            d="M4.5 10.2C4.5 6.4 7.8 4.2 12 4.2s7.5 2.2 7.5 6H4.5z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Middle patty/cheese */}
          <rect
            x="3.5"
            y="12.2"
            width="17"
            height="3"
            rx="1.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
          />
          {/* Bottom bun */}
          <path
            d="M5 17.2h14v1.1a2.2 2.2 0 0 1-2.2 2.2H7.2A2.2 2.2 0 0 1 5 18.3v-1.1z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'sushi':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Rice cushion */}
          <rect
            x="4.5"
            y="11"
            width="15"
            height="7.5"
            rx="2.6"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          {/* Draped fish slice */}
          <path
            d="M2.8 11.5C3.5 7.3 7.5 6 12 6s8.5 1.3 9.2 5.5c.2 1.2-.8 2-2 1.7H4.8c-1.2.3-2.2-.5-2-1.7z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Nori band */}
          <rect
            x="10.2"
            y="5.8"
            width="3.6"
            height="13.2"
            rx="1"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'dumpling':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Crescent dumpling body */}
          <path
            d="M3.2 15.6C3.2 10.6 7.1 7.2 12 7.2s8.8 3.4 8.8 8.4c0 2.1-2.2 3.4-8.8 3.4s-8.8-1.3-8.8-3.4z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Crimped top pleats */}
          <path
            d="M8.5 8l1.2 2.6M12 7.4v3M15.5 8l-1.2 2.6"
            fill="none"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 20.4s-7.4-4.7-8.8-9.5C2.2 7.3 4.8 4.4 8.2 4.4c1.9 0 3.2 1.1 3.8 2.2.6-1.1 1.9-2.2 3.8-2.2 3.4 0 6 2.9 5 6.5-1.4 4.8-8.8 9.5-8.8 9.5z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'flower':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="6.2" r="3.2" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <circle cx="17.5" cy="10.2" r="3.2" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <circle cx="15.4" cy="16.6" r="3.2" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <circle cx="8.6" cy="16.6" r="3.2" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <circle cx="6.5" cy="10.2" r="3.2" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <circle cx="12" cy="12.2" r="3.1" fill={fill} stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    case 'sphere':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle
            cx="12"
            cy="12"
            r="8.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.8"
          />
          <path
            d="M8.5 8.5a4.5 4.5 0 0 1 4-1.5"
            fill="none"
            stroke={isBlack ? '#475569' : '#ffffff'}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

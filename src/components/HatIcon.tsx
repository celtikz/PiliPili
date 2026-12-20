import React from 'react';
import type { HatId } from '../../shared/types';

export const HatIcon: React.FC<{ hat: HatId; color?: string; className?: string }> = ({
  hat,
  color = '#d8c8b0',
  className = 'w-6 h-6',
}) => {
  switch (hat) {
    case 'none':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" opacity="0.55" />
          <line x1="10" y1="22" x2="22" y2="10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
        </svg>
      );
    case 'cap':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M7 19a9 9 0 0 1 17-3h4a2 2 0 0 1 0 4H7z" fill={color} stroke="#1c100c" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="15" cy="9.5" r="1.8" fill="#1c100c" />
        </svg>
      );
    case 'tophat':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="9" y="6" width="14" height="15" rx="1.5" fill="#1f1c1a" stroke="#f5d6a5" strokeWidth="1.2" />
          <rect x="9" y="16" width="14" height="3.5" fill="#dc2626" />
          <rect x="4" y="20" width="24" height="4" rx="2" fill="#1f1c1a" stroke="#f5d6a5" strokeWidth="1.2" />
        </svg>
      );
    case 'ushanka':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M6 16c0-6 4-9 10-9s10 3 10 9v8h-4v-6H10v6H6v-8z" fill="#6b4423" stroke="#1c100c" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="8" y="11" width="16" height="6" rx="2.5" fill="#d8c8b0" stroke="#1c100c" strokeWidth="1.4" />
          <circle cx="16" cy="14" r="1.7" fill="#dc2626" />
        </svg>
      );
    case 'cowboy':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M3 19c3 3 23 3 26 0l-3-2H6l-3 2z" fill="#8b5a2b" stroke="#1c100c" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 17l2-9c2 2 8 2 10 0l2 9H9z" fill="#a46c36" stroke="#1c100c" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="9.5" y="14.5" width="13" height="2.4" fill="#3a2013" />
        </svg>
      );
    case 'beret':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="15.5" cy="18" rx="11" ry="6" transform="rotate(-10 15.5 18)" fill="#991b1b" stroke="#1c100c" strokeWidth="1.6" />
          <line x1="14" y1="12" x2="13" y2="8.5" stroke="#1c100c" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M5 22L7 10l5.5 6L16 8l3.5 8L25 10l2 12H5z" fill="#f5c419" stroke="#1c100c" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="5" y="21" width="22" height="3.5" rx="1" fill="#dca01d" stroke="#1c100c" strokeWidth="1.4" />
        </svg>
      );
    case 'beanie':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M7 20a9 9 0 0 1 18 0v2H7v-2z" fill={color} stroke="#1c100c" strokeWidth="1.6" />
          <rect x="6" y="19" width="20" height="4.5" rx="2" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.4" />
          <circle cx="16" cy="9" r="3" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.4" />
        </svg>
      );
    case 'straw':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="20" rx="13" ry="3.8" fill="#e5c168" stroke="#1c100c" strokeWidth="1.5" />
          <path d="M9 19.5c0-6 2.5-9.5 7-9.5s7 3.5 7 9.5H9z" fill="#edd082" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="9.5" y="16" width="13" height="2.8" fill="#dc2626" />
        </svg>
      );
    case 'pirate':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M3 19c3-8 7-11 13-11s10 3 13 11c-5 3-21 3-26 0z" fill="#1e1a18" stroke="#c89b4b" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="16" cy="14" r="2.6" fill="#fbf6ec" />
          <path d="M12.5 17.5l7-3.5M12.5 14l7 3.5" stroke="#fbf6ec" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'viking':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M9 15C4 14 3 9 5 5c1 4 3 6 6 7" fill="#efe6d3" stroke="#1c100c" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M23 15c5-1 6-6 4-10-1 4-3 6-6 7" fill="#efe6d3" stroke="#1c100c" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M8 21a8 8 0 0 1 16 0v2H8v-2z" fill="#94a3b8" stroke="#1c100c" strokeWidth="1.6" />
          <rect x="14.5" y="13" width="3" height="10" fill="#64748b" />
          <rect x="7.5" y="19.5" width="17" height="3.2" rx="1" fill="#475569" stroke="#1c100c" strokeWidth="1.2" />
        </svg>
      );
    case 'wizard':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="22" rx="12" ry="3.2" fill="#4c1d95" stroke="#1c100c" strokeWidth="1.5" />
          <path d="M9 21.5L17 4l6 17.5H9z" fill="#6d28d9" stroke="#1c100c" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M10 19h12l.7 2.2H9.3L10 19z" fill="#f5c419" />
          <circle cx="16" cy="14" r="1.4" fill="#fef08a" />
          <circle cx="19" cy="11" r="1" fill="#fef08a" />
        </svg>
      );
    case 'halo':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="16" rx="11" ry="4.5" fill="none" stroke="#f5c419" strokeWidth="3.8" />
          <ellipse cx="16" cy="16" rx="11" ry="4.5" fill="none" stroke="#fef08a" strokeWidth="1.4" />
        </svg>
      );
    case 'chef':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M9 17c-3 0-4.5-2.5-3.5-5s3.5-3.5 5.5-2c1-3.5 8-3.5 9.5 0 2-1.5 5-0.5 5.5 2s-.5 5-3.5 5H9z" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="9" y="16.5" width="14" height="7" rx="1.5" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.5" />
          <line x1="12.5" y1="18" x2="12.5" y2="22" stroke="#d8c8b0" strokeWidth="1.2" />
          <line x1="16" y1="18" x2="16" y2="22" stroke="#d8c8b0" strokeWidth="1.2" />
          <line x1="19.5" y1="18" x2="19.5" y2="22" stroke="#d8c8b0" strokeWidth="1.2" />
        </svg>
      );
  }
};

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Map,
  Radio,
  Thermometer,
  CheckSquare,
  Package,
} from 'lucide-react';
import { playClickSound } from '../utils/audioFeedback';
import { useAuth } from '../hooks/useAuth';

export default function MobileDock() {
  const location = useLocation();
  const { currentRole } = useAuth();
  const isCitizen = currentRole === 'citizen';

  const dockNavItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/yelahanka', label: 'Live Hub', icon: Radio },
    { path: '/risk-map', label: 'Risk Map', icon: Map },
    { path: '/climate', label: 'Climate', icon: Thermometer },
    ...(isCitizen ? [{ path: '/preparedness', label: 'Checklist', icon: CheckSquare }] : []),
    { path: '/resources', label: isCitizen ? 'Supplies' : 'Logistics', icon: Package },
  ];

  return (
    <nav
      className="mobile-dock"
      aria-label="Quick Access Dock"
      style={{
        position: 'fixed',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: 18,
        zIndex: 88,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        padding: '5px 8px',
        background: 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(25px) saturate(180%)',
        WebkitBackdropFilter: 'blur(25px) saturate(180%)',
        borderRadius: 24,
        border: '0.5px solid rgba(60, 60, 67, 0.15)',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.04)',
        maxWidth: 'calc(100vw - 20px)',
        width: 'max-content',
        boxSizing: 'border-box',
      }}
    >
      {dockNavItems.map(({ path, label, icon: Icon }) => {
        const isActive = location.pathname === path;
        return (
          <Link
            key={path}
            to={path}
            onClick={() => playClickSound()}
            style={{ textDecoration: 'none' }}
          >
            <motion.div
              whileHover={{ scale: 1.08, y: -2 }}
              whileTap={{ scale: 0.94 }}
              className="mobile-dock-item"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                color: isActive ? '#34C759' : '#8E8E93',
                padding: '5px 9px',
                borderRadius: 14,
                background: isActive ? 'rgba(52, 199, 89, 0.12)' : 'transparent',
                border: isActive ? '0.5px solid rgba(52, 199, 89, 0.3)' : '0.5px solid transparent',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Icon size={17} strokeWidth={isActive ? 2.4 : 2} />
              <span style={{ fontSize: 9.5, fontWeight: isActive ? 700 : 500, letterSpacing: 0.1, whiteSpace: 'nowrap' }}>
                {label}
              </span>
            </motion.div>
          </Link>
        );
      })}
    </nav>
  );
}

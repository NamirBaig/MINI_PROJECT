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
        gap: 6,
        padding: '6px 12px',
        background: 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRadius: 22,
        border: '1px solid #E2E8F0',
        boxShadow: '0 12px 36px -4px rgba(15, 23, 42, 0.12), 0 2px 8px -1px rgba(15, 23, 42, 0.04)',
        maxWidth: 'calc(100vw - 32px)',
        width: 'max-content',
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
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
                color: isActive ? '#059669' : '#64748B',
                padding: '6px 12px',
                borderRadius: 14,
                background: isActive ? '#ECFDF5' : 'transparent',
                border: isActive ? '1px solid #A7F3D0' : '1px solid transparent',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Icon size={18} strokeWidth={isActive ? 2.4 : 2} />
              <span style={{ fontSize: 10, fontWeight: isActive ? 700 : 500, letterSpacing: 0.2 }}>
                {label}
              </span>
            </motion.div>
          </Link>
        );
      })}
    </nav>
  );
}

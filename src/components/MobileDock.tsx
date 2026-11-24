import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Map,
  Radio,
  CheckSquare,
  Package,
} from 'lucide-react';
import { playClickSound } from '../utils/audioFeedback';
import { useAuth } from '../hooks/useAuth';

export default function MobileDock() {
  const location = useLocation();
  const { currentRole } = useAuth();
  const isCitizen = currentRole === 'citizen';

  const mobileNavItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/yelahanka', label: 'Live Hub', icon: Radio },
    { path: '/risk-map', label: 'Risk Map', icon: Map },
    ...(isCitizen ? [{ path: '/preparedness', label: 'Checklist', icon: CheckSquare }] : []),
    { path: '/resources', label: isCitizen ? 'Supplies' : 'Logistics', icon: Package },
  ];

  return (
    <nav
      className="mobile-dock"
      style={{
        position: 'fixed',
        left: 16,
        right: 16,
        bottom: 16,
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '6px 8px',
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRadius: 20,
        border: '1px solid #E2E8F0',
        boxShadow: '0 10px 30px -4px rgba(15, 23, 42, 0.12), 0 2px 6px -1px rgba(15, 23, 42, 0.04)',
      }}
    >
      {mobileNavItems.map(({ path, label, icon: Icon }) => {
        const isActive = location.pathname === path;
        return (
          <Link
            key={path}
            to={path}
            onClick={() => playClickSound()}
            style={{ textDecoration: 'none' }}
          >
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
                color: isActive ? '#059669' : '#64748B',
                padding: '6px 12px',
                borderRadius: 12,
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

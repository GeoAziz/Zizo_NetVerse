'use client';

import React from 'react';

interface RoleGuardButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  userRole: string;
  requiredRoles: string[];
  label: string;
}

export function RoleGuardButton({
  userRole,
  requiredRoles,
  label,
  className = '',
  ...props
}: RoleGuardButtonProps) {
  const allowed = requiredRoles.includes(userRole);
  return (
    <button
      {...props}
      disabled={!allowed || props.disabled}
      title={allowed ? props.title : `Requires ${requiredRoles.join(' or ')} role`}
      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
        allowed
          ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25'
          : 'cursor-not-allowed border-slate-800 bg-slate-900/50 text-slate-500'
      } ${className}`}
    >
      {label}
    </button>
  );
}

'use client';

import React from 'react';
import { Capability, UserRole, hasCapability } from '@/lib/constants';
import { ForbiddenState } from './ForbiddenState';

interface CapabilityGateProps {
  role?: UserRole;
  required: Capability;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function CapabilityGate({ role, required, children, fallback }: CapabilityGateProps) {
  if (!hasCapability(role, required)) {
    return <>{fallback ?? <ForbiddenState />}</>;
  }
  return <>{children}</>;
}

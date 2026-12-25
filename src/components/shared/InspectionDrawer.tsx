"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';

export type InspectionEntity = {
  type: 'packet' | 'device' | 'endpoint' | 'alert';
  id: string;
  title: string;
  provenance: 'observed' | 'simulated' | 'approximate' | 'unavailable';
  observedAt?: string | null;
  attributes: Record<string, string | number | boolean | null | undefined>;
};

interface InspectionDrawerProps {
  entity: InspectionEntity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function InspectionDrawer({ entity, open, onOpenChange }: InspectionDrawerProps) {
  const { role } = useAuth();
  const roleNotice =
    role === 'admin' || role === 'network_admin'
      ? 'Admin Context: Full inspection enabled.'
      : role === 'analyst' || role === 'network_analyst'
        ? 'Analyst Context: Investigation & triage enabled; administrative configuration is restricted.'
        : 'Viewer Mode (Read-Only): Administrative containment and configuration actions are disabled.';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-[480px] overflow-y-auto">
        {!entity ? (
          <div className="py-8 text-sm text-muted-foreground">No entity selected.</div>
        ) : (
          <>
            <SheetHeader>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="uppercase text-[10px]">
                  {entity.type}
                </Badge>
                <Badge
                  variant={entity.provenance === 'simulated' ? 'secondary' : 'outline'}
                  className="uppercase text-[10px]"
                >
                  {entity.provenance === 'simulated' ? 'Simulated Demo' : entity.provenance}
                </Badge>
              </div>
              <SheetTitle className="text-lg">{entity.title}</SheetTitle>
              <SheetDescription className="font-mono text-xs">
                ID: {entity.id} {entity.observedAt ? `• Observed: ${entity.observedAt}` : ''}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-6 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Observed Attributes
              </h4>
              <div className="rounded-md border border-border/50 bg-muted/20 divide-y divide-border/40">
                {Object.entries(entity.attributes).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between px-3 py-2 text-xs">
                    <span className="text-muted-foreground">{key}</span>
                    <span className="font-mono text-foreground">
                      {value === null || value === undefined || value === '' ? '—' : String(value)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground pt-2">
                {roleNotice}
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

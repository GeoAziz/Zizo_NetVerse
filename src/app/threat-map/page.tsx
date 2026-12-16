import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/shared/PageHeader';
import { Map } from 'lucide-react';
import { Suspense } from 'react';
import { ThreatMapContainer } from '@/components/visualizations/ThreatMapContainer';
import { GlobeWorkstation } from '@/components/globe/GlobeWorkstation';

export const dynamic = 'force-dynamic';

export default function ThreatMapPage() {
  const unifiedEnabled = process.env.UNIFIED_GLOBE_ENABLED === 'true';

  if (unifiedEnabled) {
    return (
      <AppLayout>
        <div className="h-[calc(100vh-4rem)] w-full overflow-hidden">
          <Suspense fallback={<div className="w-full h-full bg-[#050911] flex items-center justify-center text-slate-400">Loading Globe Workstation...</div>}>
            <GlobeWorkstation />
          </Suspense>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="h-full flex flex-col">
        <PageHeader
          title="Global Threat Activity Map"
          description="Visualize active and historical cyber threats, their origins, targets, and export data for incident response."
          icon={Map}
        />
        <div className="flex-1 overflow-hidden overflow-y-auto mt-4">
          <Suspense fallback={<div className="w-full h-full bg-black/50 flex items-center justify-center"><p className="text-muted-foreground">Loading...</p></div>}>
            <ThreatMapContainer enableExport={true} showStats={true} />
          </Suspense>
        </div>
      </div>
    </AppLayout>
  );
}

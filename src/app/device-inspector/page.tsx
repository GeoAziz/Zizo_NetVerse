
import PageHeader from '@/components/shared/PageHeader';
import AppLayout from '@/components/layout/AppLayout';
import { Cpu } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import DeviceInspectorClient from '@/components/device-inspector/DeviceInspectorClient';

export default async function DeviceInspectorPage({
  searchParams,
}: {
  searchParams?: Promise<{ id?: string; deviceId?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const deviceId = params.id || params.deviceId || '';
  return (
    <AppLayout>
      <div>
        <PageHeader
          title="Devices"
          description="Detailed dossier and management controls for network devices."
          icon={Cpu}
        />
        <DeviceInspectorClient deviceId={deviceId} />
      </div>
    </AppLayout>
  );
}

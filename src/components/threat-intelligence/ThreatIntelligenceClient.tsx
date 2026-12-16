"use client";

import { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import ThreatCard, { type Threat } from './ThreatCard';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, Bug, Fish, ShieldOff, DatabaseZap, TerminalSquare, AlertOctagon, type LucideIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import { getThreatFeeds, type ThreatFeedItem } from '@/lib/enrichmentApi';

const threatTypeToIconMap: Record<Threat['type'], LucideIcon | undefined> = {
  Malware: Bug,
  Phishing: Fish,
  DDoS: ShieldOff,
  SQLi: DatabaseZap,
  RCE: TerminalSquare,
  'Zero-day': AlertOctagon,
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 260,
      damping: 20,
    },
  },
};

export default function ThreatIntelligenceClient() {
  const [threats, setThreats] = useState<Threat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const { toast } = useToast();

  const fetchThreats = async () => {
    setIsLoading(true);
    try {
      // Fetch from Firestore as before
      const threatsCollection = collection(db, 'threats');
      const threatsSnapshot = await getDocs(threatsCollection);
      const threatsList = threatsSnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => ({
        id: doc.id,
        ...doc.data()
      })) as Threat[];
      // Fetch backend threat feeds
      let backendFeeds: ThreatFeedItem[] = [];
      try {
        const feeds = await getThreatFeeds();
        backendFeeds = feeds.feeds || [];
      } catch {}
      // Attach backend feeds to a special threat
      if (backendFeeds.length > 0) {
        threatsList.push({
          id: 'backend-feeds',
          type: 'Custom',
          description: `Custom backend threat feeds: ${backendFeeds.map(f => f.name).join(', ')}`,
          severity: 'info',
          status: 'Active',
          icon: undefined,
        } as any);
      }
      const threatsWithIcons = threatsList.map(t => ({
        ...t,
        icon: threatTypeToIconMap[t.type] || undefined,
      }));
      setThreats(threatsWithIcons);
      if (threatsWithIcons.length === 0) {
        toast({
          title: "Threat Feed Empty",
          description: "No threat intelligence data found in the database. Add data to the 'threats' collection in Firestore.",
          variant: "default",
        });
      }
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to load threat intelligence', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchThreats();
  }, []);

  const filteredThreats = threats.filter(threat => {
    const query = searchTerm.toLowerCase();
    const matchesSearch = (threat.name?.toLowerCase().includes(query) ?? false) ||
                          (threat.description?.toLowerCase().includes(query) ?? false) ||
                          (threat.aiVerdict?.toLowerCase().includes(query) ?? false);
    const matchesSeverity = severityFilter === 'all' || threat.severity === severityFilter;
    const matchesStatus = statusFilter === 'all' || threat.status === statusFilter;
    return matchesSearch && matchesSeverity && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <Card className="shadow-md">
        <CardContent className="p-4 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-4 items-center flex-grow">
            <Input
              placeholder="Search threats..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-xs flex-grow bg-input border-border focus:ring-primary"
            />
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-[180px] bg-input border-border focus:ring-primary">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="Critical">Critical</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
                <SelectItem value="Informational">Informational</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px] bg-input border-border focus:ring-primary">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Mitigated">Mitigated</SelectItem>
                <SelectItem value="Investigating">Investigating</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={fetchThreats} disabled={isLoading} variant="outline">
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Refresh Threats
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-64">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Connecting to Threat Database...</p>
        </div>
      ) : filteredThreats.length > 0 ? (
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {filteredThreats.map((threat, index) => (
            <ThreatCard key={threat.id} threat={threat} variants={cardVariants} custom={index} />
          ))}
        </motion.div>
      ) : (
        <div className="text-center py-10">
          <p className="text-xl text-muted-foreground">No threats match your criteria or database is empty.</p>
          <Button onClick={fetchThreats} variant="link" className="mt-2">Try refreshing</Button>
        </div>
      )}
    </div>
  );
}

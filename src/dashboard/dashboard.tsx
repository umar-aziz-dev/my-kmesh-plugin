import { K8s } from '@kinvolk/headlamp-plugin/lib';
import {
  SectionBox,
  SimpleTable,
  StatusLabel,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { makeCustomResourceClass } from '@kinvolk/headlamp-plugin/lib/K8s/crd';
import { Box, Chip, Divider, Grid, Paper, Typography } from '@mui/material';
import React from 'react';

// ─── CRD Definitions ─────────────────────────────────────────────────────────

// Waypoints in Kmesh are Gateway API resources filtered by Kmesh labels
const GatewayResource = makeCustomResourceClass({
  apiInfo: [{ group: 'gateway.networking.k8s.io', version: 'v1' }],
  kind: 'Gateway',
  pluralName: 'gateways',
  singularName: 'gateway',
  isNamespaced: true,
});

// KmeshNodeInfo is Kmesh's own cluster-scoped CRD
const KmeshNodeInfo = makeCustomResourceClass({
  apiInfo: [{ group: 'kmesh.net', version: 'v1alpha1' }],
  kind: 'KmeshNodeInfo',
  pluralName: 'kmeshnodeinfos',
  singularName: 'kmeshnodeinfo',
  isNamespaced: false,
});

// ─── Types ────────────────────────────────────────────────────────────────────

type GatewayItem = InstanceType<typeof GatewayResource>;
type NodeInfoItem = InstanceType<typeof KmeshNodeInfo>;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatAge(timestamp?: string): string {
  if (!timestamp) return '-';
  const created = new Date(timestamp);
  if (isNaN(created.getTime())) return '-';
  const diffMs = Date.now() - created.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 60) return `${diffMins}m`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h`;
  return `${Math.floor(diffHours / 24)}d`;
}

function isKmeshWaypoint(gateway: GatewayItem): boolean {
  const labels = gateway.metadata?.labels || {};
  return (
    labels['gateway.istio.io/managed'] === 'istio.io-mesh-controller' ||
    (gateway as any).spec?.gatewayClassName === 'istio-waypoint' ||
    (gateway as any).spec?.gatewayClassName === 'kmesh-waypoint'
  );
}

function getGatewayStatus(gateway: GatewayItem): 'success' | 'error' | 'warning' {
  const conditions = (gateway as any).status?.conditions || [];
  const ready = conditions.find((c: any) => c.type === 'Ready' || c.type === 'Programmed');
  if (!ready) return 'warning';
  return ready.status === 'True' ? 'success' : 'error';
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  color = 'primary',
}: {
  label: string;
  value: string | number;
  color?: 'primary' | 'success' | 'warning' | 'error';
}) {
  const colorMap = {
    primary: '#1976d2',
    success: '#2e7d32',
    warning: '#ed6c02',
    error: '#d32f2f',
  };

  return (
    <Paper
      elevation={2}
      sx={{ p: 2.5, borderLeft: `4px solid ${colorMap[color]}`, borderRadius: 2, minWidth: 140 }}
    >
      <Typography variant="h4" fontWeight={700} color={colorMap[color]}>
        {value}
      </Typography>
      <Typography variant="body2" color="text.secondary" mt={0.5}>
        {label}
      </Typography>
    </Paper>
  );
}

// ─── Overview Bar ─────────────────────────────────────────────────────────────

function OverviewBar({
  waypoints,
  nodeInfos,
  kmeshPods,
}: {
  waypoints: GatewayItem[];
  nodeInfos: NodeInfoItem[];
  kmeshPods: any[];
}) {
  const healthyWaypoints = waypoints.filter(w => getGatewayStatus(w) === 'success').length;
  const healthyPods = kmeshPods.filter(p => p.status?.phase === 'Running').length;

  return (
    <Box mb={3}>
      <Typography variant="h6" fontWeight={600} mb={2}>
        Mesh Overview
      </Typography>
      <Grid container spacing={2}>
        <Grid item>
          <StatCard label="Waypoints" value={waypoints.length} color="primary" />
        </Grid>
        <Grid item>
          <StatCard label="Healthy Waypoints" value={healthyWaypoints} color="success" />
        </Grid>
        <Grid item>
          <StatCard label="Mesh Nodes" value={nodeInfos.length} color="primary" />
        </Grid>
        <Grid item>
          <StatCard
            label="Kmesh Daemon Pods"
            value={`${healthyPods}/${kmeshPods.length}`}
            color={kmeshPods.length > 0 && healthyPods === kmeshPods.length ? 'success' : 'warning'}
          />
        </Grid>
      </Grid>
    </Box>
  );
}

// ─── Waypoints Table ──────────────────────────────────────────────────────────

function WaypointsTable({
  items,
  error,
  isLoading,
}: {
  items: GatewayItem[] | null;
  error: any;
  isLoading?: boolean;
}) {
  const filtered = React.useMemo(() => (items || []).filter(isKmeshWaypoint), [items]);

  const columns = React.useMemo(
    () => [
      {
        label: 'Name',
        getter: (r: GatewayItem) => r.metadata.name || '-',
        sort: true,
      },
      {
        label: 'Namespace',
        getter: (r: GatewayItem) => r.metadata.namespace || '-',
        sort: true,
      },
      {
        label: 'Gateway Class',
        getter: (r: GatewayItem) => (
          <Chip label={(r as any).spec?.gatewayClassName || '-'} size="small" variant="outlined" />
        ),
      },
      {
        label: 'Status',
        getter: (r: GatewayItem) => {
          const status = getGatewayStatus(r);
          const labelMap = { success: 'Ready', error: 'Not Ready', warning: 'Unknown' };
          return <StatusLabel status={status}>{labelMap[status]}</StatusLabel>;
        },
      },
      {
        label: 'Age',
        getter: (r: GatewayItem) => formatAge(r.metadata.creationTimestamp),
        sort: (a: GatewayItem, b: GatewayItem) =>
          new Date(a.metadata.creationTimestamp || 0).getTime() -
          new Date(b.metadata.creationTimestamp || 0).getTime(),
      },
    ],
    []
  );

  return (
    <SectionBox title="Waypoints" paddingTop={2}>
      <SimpleTable
        columns={columns}
        data={filtered}
        errorMessage={error ? error.message : null}
        emptyMessage={
          isLoading
            ? 'Loading waypoints...'
            : 'No Kmesh waypoints found. Is Kmesh installed in this cluster?'
        }
        rowsPerPage={[10, 25, 50]}
        defaultSortingColumn={1}
      />
    </SectionBox>
  );
}

// ─── Node Info Table ──────────────────────────────────────────────────────────

function NodeInfoTable({
  items,
  error,
  isLoading,
}: {
  items: NodeInfoItem[] | null;
  error: any;
  isLoading?: boolean;
}) {
  const columns = React.useMemo(
    () => [
      {
        label: 'Node Name',
        getter: (r: NodeInfoItem) => r.metadata.name || '-',
        sort: true,
      },
      {
        label: 'Node IP',
        getter: (r: NodeInfoItem) =>
          (r as any).spec?.nodeIP || (r as any).spec?.addresses?.[0]?.address || '-',
      },
      {
        label: 'Pod CIDR',
        getter: (r: NodeInfoItem) => (r as any).spec?.podCIDR || '-',
      },
      {
        label: 'Age',
        getter: (r: NodeInfoItem) => formatAge(r.metadata.creationTimestamp),
        sort: (a: NodeInfoItem, b: NodeInfoItem) =>
          new Date(a.metadata.creationTimestamp || 0).getTime() -
          new Date(b.metadata.creationTimestamp || 0).getTime(),
      },
    ],
    []
  );

  return (
    <SectionBox title="Kmesh Node Info" paddingTop={2}>
      <SimpleTable
        columns={columns}
        data={items}
        errorMessage={error ? error.message : null}
        emptyMessage={isLoading ? 'Loading node info...' : 'No KmeshNodeInfo resources found.'}
        rowsPerPage={[10, 25]}
        defaultSortingColumn={1}
      />
    </SectionBox>
  );
}

// ─── Daemon Pods Table ────────────────────────────────────────────────────────

function DaemonPodsTable({ pods, error }: { pods: any[] | null; error: any }) {
  const kmeshPods = React.useMemo(
    () =>
      (pods || []).filter((p: any) => {
        const labels = p.metadata?.labels || {};
        const name: string = p.metadata?.name || '';
        return (
          labels['app'] === 'kmesh' ||
          labels['app.kubernetes.io/name'] === 'kmesh' ||
          name.includes('kmesh')
        );
      }),
    [pods]
  );

  const columns = React.useMemo(
    () => [
      {
        label: 'Pod Name',
        getter: (p: any) => p.metadata.name || '-',
        sort: true,
      },
      {
        label: 'Node',
        getter: (p: any) => p.spec?.nodeName || '-',
        sort: true,
      },
      {
        label: 'Status',
        getter: (p: any) => {
          const phase = p.status?.phase || 'Unknown';
          const statusMap: Record<string, 'success' | 'error' | 'warning'> = {
            Running: 'success',
            Failed: 'error',
            Pending: 'warning',
          };
          return <StatusLabel status={statusMap[phase] || 'warning'}>{phase}</StatusLabel>;
        },
      },
      {
        label: 'Age',
        getter: (p: any) => formatAge(p.metadata.creationTimestamp),
      },
    ],
    []
  );

  return (
    <SectionBox title="Kmesh Daemon Pods" paddingTop={2}>
      <SimpleTable
        columns={columns}
        data={kmeshPods}
        errorMessage={error ? error.message : null}
        emptyMessage="No Kmesh daemon pods found."
        rowsPerPage={[10, 25]}
        defaultSortingColumn={1}
      />
    </SectionBox>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export function KmeshDashboard() {
  const [gateways, gatewayError] = GatewayResource.useList();
  const [nodeInfos, nodeInfoError] = KmeshNodeInfo.useList();
  const [pods, podError] = K8s.ResourceClasses.Pod.useList();

  const waypoints = React.useMemo(() => (gateways || []).filter(isKmeshWaypoint), [gateways]);

  const kmeshPods = React.useMemo(
    () =>
      (pods || []).filter((p: any) => {
        const labels = p.metadata?.labels || {};
        const name: string = p.metadata?.name || '';
        return (
          labels['app'] === 'kmesh' ||
          labels['app.kubernetes.io/name'] === 'kmesh' ||
          name.includes('kmesh')
        );
      }),
    [pods]
  );

  return (
    <Box sx={{ p: 3 }}>
      <Box mb={3} display="flex" alignItems="center" gap={1}>
        <Typography variant="h5" fontWeight={700}>
          🌐 Kmesh Dashboard
        </Typography>
        <Chip label="Beta" size="small" color="primary" variant="outlined" />
      </Box>

      <Divider sx={{ mb: 3 }} />

      <OverviewBar waypoints={waypoints} nodeInfos={nodeInfos || []} kmeshPods={kmeshPods} />

      <Divider sx={{ mb: 3 }} />

      <WaypointsTable
        items={gateways}
        error={gatewayError}
        isLoading={!gateways && !gatewayError}
      />

      <NodeInfoTable
        items={nodeInfos}
        error={nodeInfoError}
        isLoading={!nodeInfos && !nodeInfoError}
      />

      <DaemonPodsTable pods={pods} error={podError} />
    </Box>
  );
}

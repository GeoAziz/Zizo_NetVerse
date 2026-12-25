import React, { PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import InfrastructureView from '@/components/northstar/workspaces/InfrastructureView';
import IncidentsView from '@/components/northstar/workspaces/IncidentsView';
import { listOperationsDevices } from '@/lib/northstarApi';
import { sharedIncidentsApi } from '@/lib/sharedIncidentsApi';

jest.mock('@/contexts/NorthstarContext', () => ({
  useNorthstar: () => ({
    focusSiteId: 'all',
    selectEntity: jest.fn(),
    navigateToWorkspace: jest.fn(),
    setFocusSiteId: jest.fn(),
  }),
}));

jest.mock('@/lib/northstarApi', () => ({
  listOperationsDevices: jest.fn(),
}));

jest.mock('@/lib/sharedIncidentsApi', () => ({
  sharedIncidentsApi: {
    list: jest.fn(),
    timeline: jest.fn(),
  },
}));

const mockListOperationsDevices = jest.mocked(listOperationsDevices);
const mockListIncidents = jest.mocked(sharedIncidentsApi.list);
const mockIncidentTimeline = jest.mocked(sharedIncidentsApi.timeline);

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('InfrastructureView API fallback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows a clearly labeled reference snapshot after an API failure', async () => {
    mockListOperationsDevices.mockRejectedValue(new Error('API unavailable'));

    render(<InfrastructureView />, { wrapper: createWrapper() });

    expect(await screen.findByRole('status')).toHaveTextContent('simulated reference snapshot');
    expect(await screen.findByText('nbo-cr01.northstar.net')).toBeInTheDocument();
  });

  it('keeps a successful empty API response empty instead of substituting demo devices', async () => {
    mockListOperationsDevices.mockResolvedValue([]);

    render(<InfrastructureView />, { wrapper: createWrapper() });

    expect(await screen.findByText('No devices match the current search and status filters.')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByText('nbo-cr01.northstar.net')).not.toBeInTheDocument();
  });
});

describe('IncidentsView API fallback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows the simulated timeline with the simulated incidents after a live list failure', async () => {
    mockListIncidents.mockRejectedValue(new Error('API unavailable'));

    render(<IncidentsView />, { wrapper: createWrapper() });

    expect(await screen.findByText('Live incident data is unavailable; showing the simulated reference snapshot.')).toBeInTheDocument();
    expect(await screen.findByText('Live timeline unavailable; showing simulated timeline entries.')).toBeInTheDocument();
    expect(screen.getByText('Correlated BGP flap start with cfg-nbo-bgp-04 drift window.')).toBeInTheDocument();
    expect(mockIncidentTimeline).not.toHaveBeenCalled();
  });
});

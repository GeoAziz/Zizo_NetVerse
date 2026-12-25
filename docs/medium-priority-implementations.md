# Medium Priority Implementations Guide

This guide documents the implementation of four medium-priority features for Zizo NetVerse:

1. **Load Testing** - Playwright + K6 load tests
2. **Database Persistence** - Firestore incident storage
3. **Monitoring & Logging** - OpenTelemetry integration
4. **Rate Limiting** - Redis-backed rate limiting

---

## 1. Load Testing (Playwright + K6)

### Overview
Comprehensive end-to-end and API load testing to verify performance under concurrent WebSocket connections and high request volumes.

### Files Created
- `tests/load/k6-api-loadtest.js` - K6 API load test
- `tests/e2e/websocket-3d-performance.spec.ts` - Playwright 3D visualization tests
- `playwright.config.ts` - Playwright configuration

### Usage

#### K6 API Load Testing
```bash
# Run K6 load test
k6 run tests/load/k6-api-loadtest.js

# With custom base URL
BASE_URL=http://localhost:8000/api/v1 k6 run tests/load/k6-api-loadtest.js

# With authentication
BASE_URL=http://localhost:8000/api/v1 AUTH_TOKEN=your-token k6 run tests/load/k6-api-loadtest.js
```

**Metrics Tracked:**
- API response times (p95, p99)
- Error rate
- Successful requests counter
- Active WebSocket connections

#### Playwright E2E Tests
```bash
# Install Playwright (if not already installed)
npm install @playwright/test

# Run all e2e tests
npm run test:e2e

# Run with UI
npm run test:e2e:ui

# Run in debug mode
npm run test:e2e:debug

# Run specific test
npx playwright test websocket-3d-performance
```

**Test Coverage:**
- Concurrent WebSocket connections (10 active)
- 3D scene rendering performance (FPS, frame time)
- Device node interaction responsiveness
- Memory leak detection
- Rendering optimization validation
- Network lag handling

#### CI/CD Integration
Tests are automatically triggered on push to `main` and `develop` branches in `.github/workflows/ci-cd.yml`

### Recommendations
- Schedule load tests weekly to track performance trends
- Monitor results for regressions
- Adjust thresholds based on SLA requirements
- Use results to plan capacity scaling

---

## 2. Database Persistence - Incident Reports

### Overview
Incident APIs use a storage abstraction with local JSON and optional Firestore backends. Docker Compose keeps the local JSON file and uploaded threat feeds in named volumes. Firestore is opt-in and has not been validated against a live Google project.

### Files Created/Modified
- `netverse-engine/services/incident_store.py` - JSON and Firestore implementations
- `netverse-engine/api_gateway/endpoints/incidents.py` - Incident CRUD using the storage abstraction
- `netverse-engine/scripts/migrate_incidents_to_firestore.py` - Guarded JSON-to-Firestore import CLI
- `netverse-engine/tests/unit/test_incident_store.py` - Offline JSON and mocked Firestore tests

### Implementation Details

- JSON is the default backend and is persisted by the Compose `incident-data` volume.
- Firestore stores documents in the `incidents` collection; updates use transactions.
- API list filters currently run in the application after loading the collection. Pagination, batch operations, export, and TTL cleanup are not implemented.
- The JSON-to-Firestore import CLI validates without network access in `--dry-run` mode, requires `--confirm-cloud-write` for writes, skips identical documents, and rejects conflicting IDs.
- Storage failures are returned as HTTP 503. Local tests use a fake Firestore client and do not contact Google.

### Deployment

#### Local JSON Storage
```bash
INCIDENT_STORE_BACKEND=json
```

#### Enable Firestore Storage
Set `INCIDENT_STORE_BACKEND=firestore` only after approving outbound Google access and configuring a service account with the required Firestore IAM permissions. The Admin SDK uses IAM credentials and bypasses Firestore Security Rules. Run a dry-run first; actual import requires explicit cloud-write approval:

```bash
docker compose exec backend python scripts/migrate_incidents_to_firestore.py --dry-run
# Only after cloud-write approval:
docker compose exec backend python scripts/migrate_incidents_to_firestore.py --confirm-cloud-write
```

A live read/write test remains outstanding.

Automatic retention/TTL deletion is intentionally unconfigured until a retention policy is approved.
The Kubernetes backend currently runs two replicas and has no incident-data volume. Do not deploy it with the default JSON backend: replicas would diverge and pod replacement would lose writes. Before Kubernetes rollout, either obtain approval and configure the Firestore backend, or design and validate a shared persistent store and replica policy.

#### Current Local Data
```bash
docker compose exec backend python -c "from pathlib import Path; print(Path('/app/data/incidents.json').exists())"
```

### Schema
```
Collection: incidents
Document ID: {incident_id}
Fields:
  - id: string
  - title: string
  - description: string
  - severity: string (low|medium|high|critical)
  - status: string
  - incident_type: string
  - assignee: string|null
  - affected_assets: string[]
  - threat_indicators: object[]
  - detection_method: string
  - timeline: object[]
  - created_at: ISO timestamp
  - updated_at: ISO timestamp
  - resolved_at: ISO timestamp|null
```

---

## 3. Monitoring & Logging - Local Metrics

### Overview
The backend exposes health probes and Prometheus-format request metrics. Metrics are collected locally and are not pushed to an external service.

### Files Created/Modified
- `netverse-engine/main.py` - Health routes and HTTP instrumentation
- `netverse-engine/requirements.txt` - Prometheus client dependency

### Available endpoints
- `/health/live` reports process liveness.
- `/health/ready` reports Firebase Admin initialization and Redis availability.
- `/metrics` reports HTTP request counts and durations, labeled by method, route template, and status code, plus default Python/process collectors.

There is no OpenTelemetry tracing, Jaeger exporter, Redis/database instrumentation, or structured JSON logging in the current implementation. Keep `/metrics` on an internal network or restrict it at the ingress before production exposure.

---

## 4. Rate Limiting - Redis-Backed

### Overview
Fixed-window rate limits use atomic Redis counters, so limits are shared across backend processes.

### Files Created/Modified
- `netverse-engine/services/message_queue.py` - Atomic Redis increment with expiration
- `netverse-engine/services/rate_limiter.py` - Shared HTTP dependency for control/proxy
- `netverse-engine/tests/unit/test_shared_rate_limiting.py` - Threshold and Redis failure tests

### Current policies
- Control and proxy routes each allow five requests per client IP per ten-second Redis window; the sixth receives HTTP 429.
- Trace creation allows ten requests per authenticated user per minute and at most three active traces per user.
- If Redis is unavailable, control/proxy and trace creation return HTTP 503 rather than bypassing limits.

The implementation does not provide sliding windows, token buckets, response headers, retry-after metadata, or admin reset/statistics APIs.

---

## Integration Checklist

### Prerequisites
```bash
# Install all dependencies
pip install -r src/backend/requirements.txt
npm install

# Setup services
docker-compose up -d  # Redis, Firestore emulator, Jaeger
```

### Deployment Steps

1. **Load Testing**
   - [ ] Install K6: `brew install k6` or download from k6.io
   - [ ] Install Playwright: `npm install @playwright/test`
   - [ ] Update npm scripts in package.json
   - [ ] Create `.github/workflows/load-test.yml` for CI

2. **Database Persistence**
   - [ ] Set up Firestore database
   - [ ] Download service account credentials
   - [ ] Enable `USE_FIRESTORE=true` env var
   - [ ] Run migration script
   - [ ] Update endpoints to use `ai_analysis_updated.py`

3. **Monitoring & Logging**
   - [ ] Enable `ENABLE_JAEGER=true` and/or `ENABLE_PROMETHEUS=true`
   - [ ] Configure Jaeger/Prometheus
   - [ ] Update `main.py` with observability initialization
   - [ ] Test trace collection

4. **Rate Limiting**
   - [ ] Ensure Redis is running
   - [ ] Update control endpoints to `control_updated.py`
   - [ ] Configure rate limit policies
   - [ ] Test rate limiting thresholds

### Verification

```bash
# 1. Load testing
npm run test:e2e  # Should pass with performance thresholds
k6 run tests/load/k6-api-loadtest.js  # Should show metrics

# 2. Incident persistence
# Start backend with USE_FIRESTORE=true
# POST incident and verify it persists after restart

# 3. Tracing
# Visit http://localhost:16686 (Jaeger UI)
# Should see traces from API requests

# 4. Rate limiting
# Make rapid requests, should get 429 status
curl -i http://localhost:8000/api/v1/control/block-ip
curl -i http://localhost:8000/api/v1/control/block-ip
# After limit: HTTP 429 Too Many Requests
```

---

## Performance Benchmarks

### Expected Results

| Metric | Target | Strategy |
|--------|--------|----------|
| API Response p95 | < 500ms | Load test monitoring |
| 3D Rendering FPS | > 30 FPS | Playwright test |
| Memory leak rate | < 50% over 30s | Playwright memory profile |
| Rate limit overhead | < 5ms | Redis operation latency |

### Monitoring Dashboard

Create dashboards in:
- **Grafana** (with Prometheus datasource)
- **Jaeger UI** (traces)
- **CloudSQL** (Firestore metrics)

---

## Troubleshooting

### Load Tests Failing
- Check if backend is running: `curl http://localhost:8000/health`
- Verify Redis is running: `redis-cli ping`
- Check firewall rules for WebSocket connections

### Firestore Issues
- Verify credentials: `echo $GOOGLE_APPLICATION_CREDENTIALS`
- Check Firestore rules allow reads/writes
- Enable API in GCP console

### Tracing Not Appearing
- Check Jaeger is running: `curl http://localhost:16686`
- Verify `ENABLE_JAEGER=true`
- Check service name in Jaeger UI

### Rate Limiting Not Working
- Verify Redis connection: `redis-cli ping`
- Check `REDIS_URL` env var
- Look for errors in logs

---

## Migration Guide

### From In-Memory to Persistent Storage

## Step 1: Export Current Data
```bash
python src/backend/scripts/migrate_incidents_to_firestore.py \
    --export \
    --output incidents_backup.json
```

### Step 2: Enable Firestore
```bash
export USE_FIRESTORE=true
python src/backend/main.py
```

### Step 3: Import Data
```bash
python src/backend/scripts/migrate_incidents_to_firestore.py \
    --import incidents_backup.json \
    --use-firestore
```

### Step 4: Verify
```bash
curl http://localhost:8000/api/v1/ai-analysis/incidents?limit=10
```

---

## Future Enhancements

1. **Load Testing**
   - gRPC load testing
   - Database query performance testing
   - GraphQL support

2. **Persistence**
   - PostgreSQL backend option
   - Automated backups
   - Incident export formats (PDF, CSV)

3. **Observability**
   - Custom business metrics
   - Alert rules
   - Distributed correlation IDs

4. **Rate Limiting**
   - User/API key based limits
   - Per-endpoint customization
   - Dynamic adjustment based on backend load

---

## Support & Resources

- OpenTelemetry Docs: https://opentelemetry.io/docs/
- K6 Scripting: https://k6.io/docs/
- Playwright Testing: https://playwright.dev/docs/intro
- Firestore Documentation: https://firebase.google.com/docs/firestore
- Redis Rate Limiting: https://redis.io/commands/


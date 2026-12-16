# Security Best Practices Review

## Authentication & Token Handling
- Use short-lived tokens and refresh securely
- Validate tokens on every request (REST & WebSocket)
- Log and alert on suspicious auth activity

## Role-Based Access
- Enforce least privilege for all endpoints
- Document roles and permissions

### Backend API policy
- Viewer, analyst, and admin roles may access device details, logs, capture status, and visualization status.
- Analysts and admins may access device management, threat-feed listings, alert/SIEM forwarding, incident analysis, and firewall/proxy status.
- Feed uploads, incident deletion, capture start/stop, proxy changes, and device/threat control actions require admin.
- REST endpoints use Firebase Bearer-token dependencies. WebSocket streams require a Firebase ID token; unauthorized clients are rejected before joining a stream.
- Unimplemented device and threat actions return HTTP 501 rather than reporting success.

## Secrets Management
- Store secrets in environment variables or secret managers
- Never commit secrets to version control

## Recommendations
- Regularly audit authentication and access control
- Use automated tools to scan for vulnerabilities
- Document security policies and incident response

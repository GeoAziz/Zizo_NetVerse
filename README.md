
# Zizo_NetVerse

A next-generation, sci-fi themed cybersecurity command deck.

For a complete overview of the project vision, features, architecture, and value proposition, please see the **[Project Overview Document](./docs/project.md)**.

## Essence & Purpose

At its heart, Zizo_NetVerse aims to revolutionize how cybersecurity professionals monitor, analyze, and respond to threats. It's designed to be an immersive, all-in-one platform that transforms complex network data and security events into actionable intelligence through:

1.  **Intuitive & Immersive Visualization:** Moving beyond traditional dashboards, it emphasizes visually rich interfaces, including planned 3D holographic maps for local (LAN) and wide-area (WAN) networks, real-time charts, and a stylized "retro terminal" aesthetic for log streams. The goal is to make vast amounts of data quickly digestible and patterns easily identifiable.
2.  **AI-Augmented Operations:** Leveraging generative AI (via Genkit), Zizo_NetVerse assists with dynamic threat intelligence, automated incident reporting with actionable recommendations, and intelligent packet analysis.
3.  **Centralized Command & Control:** It acts as a "Mission Control" by consolidating various security functions like real-time monitoring, detailed device inspection, network traffic management, and a dedicated AI lab for threat emulation.
4.  **Proactive & Responsive Security Posture:** By providing tools for threat simulation and rapid AI-assisted analysis, it aims to help users not only react to incidents but also proactively test and strengthen their security posture.

## Key Features

*   **Dashboard ("Mission Control"):** The central hub providing an at-a-glance overview of critical stats, system vitals, access to all "Command Modules" (other sections), and a persistent notification panel.
*   **LAN View & WAN View (Placeholders):** Envisioned as dynamic 3D visualizations to offer a holographic device radar (LAN) and a global traffic monitor on a 3D Earth model (WAN).
*   **Device Inspector & Threat Map (Placeholders):** Designed for deep dives into specific device details or global threat landscapes.
*   **Logs & Terminal:** A tabbed interface (Network, System, Alerts, Audit) presenting real-time event streams in a stylized terminal format, complete with AI packet analysis capabilities.
*   **AI Lab:** A crucial module for threat emulation and AI-powered incident report generation, allowing users to test defenses and streamline reporting workflows.
*   **Threat Intelligence Feed:** Dynamically generated threat cards providing quick insights into potential dangers.
*   **Proxy Engine & Settings:** Modules for system configuration and management.

## Technology Stack

This project is built with a modern, high-performance tech stack:

*   **Frontend:** Next.js, React, TypeScript
*   **UI/Styling:** ShadCN UI, Tailwind CSS, Framer Motion
*   **AI Integration:** Genkit

## Current Status

The repository contains a Next.js frontend, a FastAPI backend, and an opt-in
Linux observation sidecar. Capability availability depends on configured
services, host permissions, and deployment network namespaces; empty data is
not evidence that discovery or capture succeeded.

The Compose sidecar is enabled with the `observer` profile and requires a
shared, randomly generated `OBS_COMMAND_SECRET_CURRENT` (for example,
`openssl rand -hex 32`). Do not use a committed or example value. It observes only its container network
namespace by default. Kubernetes manifests expect a separately provisioned
`netverse-secrets` Secret containing Redis, InfluxDB, Firebase, Gemini, and
observation command credentials. Never commit that Secret or a service-account
key.

Local Compose binds services to loopback on ports 13000 (frontend), 18000
(backend), 16379 (Redis), and 18086 (InfluxDB) by default. The backend reads
the Firebase Admin key through a read-only Compose secret mount from
`netverse-engine/serviceAccountKey.json`, stages it in tmpfs, and runs as a
non-root user; keep the source file untracked and owner-readable only. The AI
assistant and AI Lab use Gemini with `GEMINI_API_KEY`; the backend assistant
defaults to `gemini-4-hydrogen`. Evidence queries send only selected trace
summaries and the question, with provider-side interaction storage disabled.
Frontend sign-in additionally needs the six `NEXT_PUBLIC_FIREBASE_*` web-app
settings in `.env`; Compose passes them as build arguments because Next.js
embeds public settings into the browser bundle.
Incident storage defaults to local JSON for offline work. Set
`INCIDENT_STORE_BACKEND=firestore` only after enabling the Firestore API and
approving outbound Firebase access; the Firestore adapter is covered by mocked
tests, not a live cloud validation.
Firewall execution remains unavailable until a separately privileged executor
is designed, authorized, and validated.
The backend exposes local Prometheus-format request and latency metrics at
`/metrics`; it does not push telemetry to an external service.

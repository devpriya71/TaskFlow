# ⚡ Taskflow — Negotiation Simulation Platform

**B.E. Semester V · Dot Net Course · Lok Jagruti University**

A real-time multiplayer negotiation simulation platform. Facilitators design scenarios with secret role objectives; players join live sessions, exchange offers, chat, and negotiate deals — all powered by SignalR WebSockets.

---

## 🧱 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | .NET 8 Web API — Clean Architecture |
| Real-time | ASP.NET Core SignalR |
| ORM | Entity Framework Core 8 (Code-First) |
| Database | PostgreSQL 16 |
| Auth | JWT Bearer + Role-based Authorization |
| Frontend | Angular 17 (Standalone Components) |
| UI Library | Angular Material 17 |
| Charts | Chart.js via ng2-charts |
| Language | TypeScript 5 |
| Container | Docker + Docker Compose |
| Orchestration | Kubernetes (manifests included) |

---

## 📚 Syllabus Coverage

| Unit | Topic | Where |
|------|-------|-------|
| 1 | C# OOP, Collections, LINQ | `Taskflow.Core/Entities`, `Application/Services` |
| 2 | Async/Await, Lambda, Delegates | All service/repository methods |
| 5 | ASP.NET Core, EF Core, Controllers | `Taskflow.API/Controllers`, `Infrastructure/Data` |
| 6 | JWT Auth, Role & Policy Authorization | `Program.cs`, `AuthController`, `AuthService` |
| 7 | TypeScript | `frontend/src/app/shared/models` |
| 8 | Angular — Components, Routing, Services, SignalR | Entire `frontend/src/app/` |
| 9 | Clean Architecture, DI, Repository Pattern | Solution structure (4 projects) |
| 10 | Docker, Kubernetes | `docker/`, `k8s/` |

---

## 🚀 Quick Start (Local)

### Prerequisites
- [.NET 8 SDK](https://dotnet.microsoft.com/download)
- [Node.js 20+](https://nodejs.org)
- [PostgreSQL 16](https://www.postgresql.org/download/) running on port 5432
- Angular CLI: `npm install -g @angular/cli`

### 1 — Database
```bash
# Create the database (PostgreSQL must be running)
psql -U postgres -c "CREATE DATABASE taskflow_db;"
```

### 2 — Backend
```bash
cd backend

# Restore packages
dotnet restore

# Apply EF Core migrations (creates tables + seeds data)
dotnet ef database update --project Taskflow.Infrastructure --startup-project Taskflow.API

# Run the API
dotnet run --project Taskflow.API
# API available at: http://localhost:8080
# Swagger UI at:   http://localhost:8080/swagger
```

### 3 — Frontend
```bash
cd frontend

npm install
ng serve
# App available at: http://localhost:4200
```

### 4 — Login
| Email | Password | Role |
|-------|----------|------|
| facilitator@taskflow.dev | Admin@123 | Facilitator |
| (register any email) | any 6+ chars | Player |

---

## 🐳 Docker Compose (Recommended)

Runs the full stack — API + Angular + PostgreSQL — with one command.

```bash
cd docker
docker compose up --build
```

| Service | URL |
|---------|-----|
| Angular UI | http://localhost:4200 |
| .NET API | http://localhost:8080 |
| Swagger | http://localhost:8080/swagger |

---

## ☸️ Kubernetes

```bash
# Apply all manifests
kubectl apply -f k8s/

# Watch pods come up
kubectl get pods --watch

# Check HPA (auto-scaling)
kubectl get hpa

# View API logs
kubectl logs deployment/taskflow-api

# Scale manually
kubectl scale deployment taskflow-api --replicas=3
```

---

## 📁 Project Structure

```
Taskflow/
├── backend/
│   ├── Taskflow.API/           # Controllers, SignalR Hub, Program.cs
│   ├── Taskflow.Application/   # Services, DTOs, Service Interfaces
│   ├── Taskflow.Core/          # Entities, Enums, Repository Interfaces
│   └── Taskflow.Infrastructure/# EF Core DbContext, Repositories, Migrations
├── frontend/
│   └── src/app/
│       ├── auth/               # Login + Register screens
│       ├── lobby/              # Session list + join/create
│       ├── negotiation/        # Negotiation Room (hero screen)
│       ├── debrief/            # Results + charts
│       ├── core/               # Guards, Interceptors, Services
│       └── shared/models/      # TypeScript interfaces + enums
├── docker/
│   └── docker-compose.yml
└── k8s/
    ├── api-deployment.yaml     # API Deployment + Service + HPA
    └── infra.yaml              # UI, PostgreSQL, Ingress, Secrets
```

---

## 🔌 API Endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | /api/auth/register | — | Register new user |
| POST | /api/auth/login | — | Login, returns JWT |
| GET | /api/auth/me | JWT | Current user info |
| GET | /api/sessions | JWT | List active sessions |
| POST | /api/sessions | Facilitator | Create session |
| POST | /api/sessions/{code}/join | JWT | Join by code |
| GET | /api/sessions/{id}/results | JWT | Debrief data |
| GET | /api/sessions/{id}/offers | JWT | Get all offers |
| POST | /api/sessions/{id}/offers | JWT | Send new offer |
| PATCH | /api/sessions/{id}/offers/{id}/status | JWT | Accept/Reject/Counter |
| GET | /api/sessions/{id}/chat | JWT | Chat history |
| GET | /api/scenarios | JWT | List scenarios |

### SignalR Hub: `/hubs/negotiation`

| Event | Direction | Payload |
|-------|-----------|---------|
| JoinSession | Client → Server | sessionId |
| SendOffer | Client → Server | sessionId, offerDto |
| RespondToOffer | Client → Server | sessionId, offerId, status |
| SendChat | Client → Server | sessionId, text |
| OfferReceived | Server → Client | OfferDto |
| OfferStatusChanged | Server → Client | OfferDto |
| ChatMessage | Server → Client | ChatMessageDto |
| TimerTick | Server → Client | { secondsRemaining } |
| SessionEnded | Server → Client | { sessionId } |

---

## 🎯 Demo Flow (for presentation)

1. Open two browser windows
2. In window 1: login as `facilitator@taskflow.dev`
3. Create a session — note the 6-character code
4. In window 2: register as a Player, join via the code
5. Open a third window with another Player, join same session
6. As facilitator, click **Start Session**
7. Players exchange offers in real time — accept/reject/counter
8. Use the chat panel alongside offers
9. Click **View Results** to see the debrief screen with charts

---

## 🏗️ EF Core Migrations (if needed)

```bash
cd backend

# Add a new migration
dotnet ef migrations add <MigrationName> \
  --project Taskflow.Infrastructure \
  --startup-project Taskflow.API

# Apply to database
dotnet ef database update \
  --project Taskflow.Infrastructure \
  --startup-project Taskflow.API
```

---

*Built for LJU B.E. Semester V — .NET Course Project*

# JobApplicationMS

A microservices-based job application platform built with **Java 25**, **Spring Boot 4.1**, **Spring Cloud** (Eureka, Gateway, Config Server, OpenFeign), **Resilience4J**, **RabbitMQ**, **PostgreSQL**, **Zipkin**, and a **React + Vite** dashboard (`frontend/`).

## Architecture

```mermaid
flowchart LR
    UI["React + Vite Frontend<br/>(:5173 dev / :8084 static)"] --> GW["API Gateway (:8084)"]
    GW -->|/jobs/**| JOB["JobMS (:8081)"]
    GW -->|/companies/**| COMP["CompanyMS (:8082)"]
    GW -->|/reviews/**| REV["ReviewMS (:8083)"]

    JOB -->|OpenFeign + Resilience4J| COMP
    JOB -->|OpenFeign + Resilience4J| REV
    REV -->|Publish companyRatingQueue| RMQ["RabbitMQ (:5672 / :15672)"]
    RMQ -->|Consume companyRatingQueue| COMP

    JOB & COMP & REV & GW & CFG["Config Server (:8080)"] -.->|Register / Discover| EUR["Service Registry - Eureka (:8761)"]
    JOB & COMP & REV --> PG["PostgreSQL (:5432)<br/>job / company / review"]
    JOB & COMP & REV & GW -.->|Traces| ZIP["Zipkin (:9411)"]
```

## Services & Modules

| Module | Role | Port | Notes |
| --- | --- | --- | --- |
| `service-reg` | Netflix Eureka service registry | `8761` | Service discovery dashboard |
| `config-server` | Spring Cloud Config Server | `8080` | Backed by external Git config repo |
| `gateway` | Spring Cloud Gateway (WebMVC) | `8084` | Routes `/jobs/**`, `/companies/**`, `/reviews/**`, `/eureka/**` and serves built UI |
| `JobMS` | Job postings service | `8081` | Aggregates company & review data via OpenFeign + Resilience4J; DB: `job` |
| `CompanyMS` | Companies & ratings service | `8082` | Consumes `companyRatingQueue` from RabbitMQ; DB: `company` |
| `ReviewMS` | Company reviews service | `8083` | Publishes review updates to `companyRatingQueue`; DB: `review` |
| `frontend` | Orbit React 19 + Vite + Tailwind UI | `5173` (dev) | Proxies API calls to `:8084` or builds into `gateway/src/main/resources/static` |

## Tech Stack

- **Backend:** Java 25, Spring Boot 4.1.0, Spring Cloud 2025.1.x (Eureka, Gateway Server WebMVC, Config Server, OpenFeign), Spring Data JPA, Spring AMQP
- **Resilience & Observability:** Resilience4J (`companyBreaker` retry & circuit breaker config), Micrometer Tracing, Zipkin
- **Databases & Messaging:** PostgreSQL (H2 dependency included for testing/local options), RabbitMQ
- **Frontend:** React 19, Vite 7, Tailwind CSS v4, MUI, Radix UI, Motion

## Prerequisites

- **Java 25**
- **Docker & Docker Compose** (for PostgreSQL, pgAdmin, RabbitMQ, and Zipkin)
- **Node.js & npm** (for running or rebuilding `frontend/`)

## Running Locally

### 1. Start infrastructure containers

From the repository root:

```powershell
docker compose up -d
```

This starts:
- **PostgreSQL** on `localhost:5432` (default dev credentials: `bpulk` / `bpulk`)
- **pgAdmin** on `http://localhost:5050` (`pgadmin4@pgadmin.org` / `admin`)
- **RabbitMQ** on `localhost:5672` and management UI on `http://localhost:15672` (`guest` / `guest`)
- **Zipkin** on `http://localhost:9411`

Ensure the three PostgreSQL databases (`company`, `job`, and `review`) exist before starting the services (e.g. via pgAdmin or `psql`):

```sql
CREATE DATABASE company;
CREATE DATABASE job;
CREATE DATABASE review;
```

### 2. Optional: Config Server token

If your Spring Cloud Config Server points to a private Git repository, set `CONFIG_SERVER_GIT_PASSWORD` in your environment before launching `config-server`:

```powershell
$env:CONFIG_SERVER_GIT_PASSWORD = "<your-github-token>"
```

*(Note: `JobMS` currently sets `spring.config.import=optional:configserver:http://localhost:8080` with `spring.cloud.config.enabled=false` by default.)*

### 3. Start backend services

Start `service-reg` first so the remaining services can register with Eureka, then start `config-server`, the domain services, and `gateway` (each in its own terminal using the Maven Wrapper):

```powershell
# Windows PowerShell (use ./mvnw on macOS/Linux)
cd service-reg; .\mvnw.cmd spring-boot:run
cd config-server; .\mvnw.cmd spring-boot:run
cd CompanyMS; .\mvnw.cmd spring-boot:run
cd ReviewMS; .\mvnw.cmd spring-boot:run
cd JobMS; .\mvnw.cmd spring-boot:run
cd gateway; .\mvnw.cmd spring-boot:run
```

### 4. Run or build the frontend

**Development mode** (Vite dev server at `http://localhost:5173`, proxying API requests to `http://localhost:8084`):

```powershell
cd frontend
npm install
npm run dev
```

**Serve via Spring Gateway** (builds static assets into `gateway/src/main/resources/static`, served at `http://localhost:8084/`):

```powershell
cd frontend
npm run build
```

*(On initial load, the frontend seeds Meta, Apple, Amazon, Netflix, and Google via `/companies` if missing.)*

## API Endpoints (via Gateway `http://localhost:8084`)

- **Jobs:** `GET /jobs`, `GET /jobs/{id}`, `POST /jobs`, `PUT /jobs/{id}`, `DELETE /jobs/{id}`
- **Companies:** `GET /companies`, `GET /companies/{id}`, `POST /companies`, `PUT /companies/{id}`, `DELETE /companies/{id}`
- **Reviews:** `GET /reviews?companyId={id}`, `GET /reviews/{reviewId}`, `POST /reviews?companyId={id}`, `PUT /reviews/{reviewId}`, `DELETE /reviews/{reviewId}`, `GET /reviews/averageRating?CompanyId={id}`

## Useful Local URLs

- **App (via Gateway):** `http://localhost:8084`
- **Frontend Dev Server:** `http://localhost:5173`
- **Eureka Dashboard:** `http://localhost:8761`
- **Zipkin Tracing UI:** `http://localhost:9411`
- **RabbitMQ Management:** `http://localhost:15672`
- **pgAdmin:** `http://localhost:5050`

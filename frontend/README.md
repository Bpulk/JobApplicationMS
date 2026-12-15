# Orbit frontend

React + Vite frontend for the JobApplicationMS services.

## Development

From this directory, run `npm install` once, then `npm run dev`. Open the Vite URL (normally `http://localhost:5173`). API requests are proxied to the Spring Gateway on `http://localhost:8084`, so the backend services and Gateway need to be running.

## Serve through Spring Gateway

Run `npm run build` to place the optimized frontend in `gateway/src/main/resources/static`. Restart the Gateway and open `http://localhost:8084/`.

The first frontend load creates Meta, Apple, Amazon, Netflix, and Google through the existing `/companies` endpoint when those company records are missing. Those records then populate the job form's company selector.

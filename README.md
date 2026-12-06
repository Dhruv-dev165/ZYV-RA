# ZYVÉRA — The Art of Elegance

Premium editorial fashion storefront built with React + Vite and Express + MongoDB Atlas.

## Structure
- `frontend/` — responsive storefront
- `backend/` — REST API, JWT authentication, product and demo-order endpoints

## Local setup
1. Backend: `cd backend && cp .env.example .env && npm install && npm run dev`
2. Frontend: `cd frontend && npm install && npm run dev`
3. Set `VITE_API_URL=http://localhost:5000` in `frontend/.env`.
4. Set `MONGODB_URI` and a strong `JWT_SECRET` in `backend/.env`.

Checkout is demo-only: it records an order but does not collect payment. Configure and verify a payment provider server-side before accepting real payments. Replace demo images with owned/licensed assets and add shipping, tax, privacy, terms and returns policies before launch.

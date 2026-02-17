# Service Request Management System

This project includes:

- Frontend: Next.js (React) app with all required screens
- Backend: Express API with CRUD operations for master data and service requests

## Implemented Screens

1. Service Request Status Master  
2. Service Department Master  
3. Service Department Person Master  
4. Service Type Master  
5. Service Request Type Master  
6. Service Request Type-Wise Person Mapping  
7. Requestor Dashboard  
8. HOD Dashboard  
9. Technician Dashboard  

## Project Structure

- `app/` -> Next.js frontend pages
- `components/` -> reusable frontend components
- `lib/` -> shared API client and TypeScript types
- `backend/` -> Express backend server

## Run the Project

1. Install frontend dependencies:

```bash
npm install
```

2. Install backend dependencies:

```bash
cd backend
npm install
cd ..
```

3. Start both frontend and backend:

```bash
npm run dev:full
```

Frontend: `http://localhost:3000`  
Backend API: `http://localhost:5000/api`

## Useful Commands

- `npm run dev` -> run only frontend
- `npm run dev:backend` -> run only backend
- `npm run dev:full` -> run frontend + backend together

## API Base URL

Frontend uses:

- `NEXT_PUBLIC_API_BASE_URL` (default: `http://localhost:5000/api`)

Create `.env.local` if you want to override it:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api
```
"# Backendproject" 
"# Backendproject" 

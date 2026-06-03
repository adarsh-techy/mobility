# QNL Mobility

A full-stack vehicle and fleet management platform for showroom operations, test drives, maintenance, and driver coordination.

## Project Structure

```
QNL Mobility/
├── client/   # React admin dashboard (Vite + Tailwind CSS)
├── mobile/   # React Native mobile app (Expo)
└── server/   # Node.js REST API (Express + PostgreSQL)
```

## Tech Stack

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Frontend | React 18, Vite, Tailwind CSS, Recharts          |
| Mobile   | React Native 0.81, Expo 54, Nativewind          |
| Backend  | Node.js, Express 4, PostgreSQL, JWT             |

## Features

- Vehicle inventory and yard management
- Order and booking management
- Test drive scheduling and tracking
- Pre-Delivery Inspection (PDI) workflow
- Driver portal and task management
- Maintenance tracking
- SLA monitoring
- Audit logs and reports
- Role-based access control
- Document upload and verification
- Real-time notifications

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+

### Server

```bash
cd server
npm install
```

Create a `.env` file in the `server/` directory:

```env
PORT=5000
DB_HOST=localhost
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=QNL Mobility
JWT_SECRET=your_jwt_secret
```

Set up the database:

```bash
psql -U postgres -f db/schema.sql
```

Start the server:

```bash
npm run dev
```

### Client

```bash
cd client
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Mobile

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with the Expo Go app or run on an emulator.

## API Documentation

The REST API is documented in `server/swagger.yaml`. You can view it using any Swagger/OpenAPI viewer.

## Environment Variables

Never commit `.env` files. Use the template above to create your own. The `.gitignore` already excludes all `.env` files.

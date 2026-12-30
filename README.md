# WadaTech

WadaTech is a digital ward management system. Citizens can register, apply for ward services, pay service fees, submit complaints, and track applications. Ward staff can review citizen requests, approve or reject applications, and confirm cash payments.

The repository contains:

- `frontend/` — React + Vite web app
- `backend/` — Node.js + Express REST API with MongoDB

## Features

### Citizen

- Register and log in
- View ward services and submit applications
- Pay fees with eSewa, Khalti, or cash at the ward office
- Track application status and payment status
- Submit and track complaints
- View profile

### Staff (employee / admin)

- Log in to the staff dashboard
- View real citizen applications
- Approve or reject applications
- Confirm pending cash payments

### Backend

- JWT authentication with role-based access
- Separate citizen, employee, and admin login
- Citizen service applications with tracking IDs (`WARD-YYYY-NNNNN`)
- Complaints, feedback, notifications, and profile APIs
- File uploads (images and PDF, max 5 MB)
- Password reset by email (logged to the console if SMTP is not configured)

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, Axios, React Icons |
| Backend | Node.js, Express, MongoDB, Mongoose, JWT, Yup, Multer, Nodemailer |
| Auth | JWT Bearer tokens, bcrypt password hashing |

## Project structure

```text
WadaTech/
├── frontend/
│   ├── src/
│   │   ├── api/              # Axios client and API helpers
│   │   ├── components/       # Home, citizen, and staff UI
│   │   ├── pages/            # Route pages
│   │   ├── styles/           # CSS
│   │   └── utils/            # Auth storage and helpers
│   └── .env                  # VITE_API_URL
├── backend/
│   ├── config/               # MongoDB connection
│   ├── controllers/          # Route handlers
│   ├── middleware/           # Auth, validation, uploads
│   ├── models/               # Mongoose schemas
│   ├── routes/               # API routes
│   ├── scripts/seedStaff.js  # Create employee/admin test accounts
│   ├── uploads/              # Uploaded files
│   └── .env                  # Server, database, JWT, email
└── README.md
```

## Prerequisites

- Node.js 18+
- MongoDB running locally on port `27017`, or a MongoDB Atlas URI
- npm

If you use Docker for MongoDB:

```bash
docker start wardtech-mongo
# first time only:
# docker run -d --name wardtech-mongo -p 27017:27017 mongo:7
```

## Setup

### 1. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=9001
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/wardtech
JWT_SECRET=change_this_secret
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM=WardTech <noreply@wardtech.local>
```

Seed staff accounts, then start the API:

```bash
node scripts/seedStaff.js
npm run dev
```

API: [http://localhost:9001](http://localhost:9001)  
Health check: [http://localhost:9001/api/health](http://localhost:9001/api/health)

### 2. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:9001
```

Start the app:

```bash
npm run dev
```

Frontend: [http://localhost:5173](http://localhost:5173)

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Employee | `employee@wardtech.local` | `Employee@123` |
| Admin | `admin@wardtech.local` | `Admin@1234` |

Citizens register from the Register page. Passwords must be at least 8 characters and include uppercase, lowercase, a number, and a special character. Example: `Citizen@123`.

Staff can log in from the Login page. Click **Staff**, or enter staff credentials on the Citizen tab; the app detects staff accounts and opens `/staff`.

## How to use

### Citizen flow

1. Register or log in
2. Open a service, for example Marriage Certificate
3. Submit the application form
4. Open the **Payment** tab and choose eSewa, Khalti, or Cash
5. Track the application from **Track Applications**
6. Submit complaints from **Inquiries**

eSewa and Khalti payments in this project are demo wallet payments. Use a 10-digit number starting with `97` or `98` and any 4-digit PIN. No real money is charged.

Cash payments stay **Pending** until staff confirm them.

### Staff flow

1. Log in as employee or admin
2. Open `/staff`
3. In **Citizen Requests**, approve or reject applications
4. In **Pending Cash Payments**, confirm cash payments

## Service fees (NPR)

| Service | Fee |
|---|---|
| Birth Certificate | 100 |
| Death Certificate | 100 |
| Marriage Certificate | 200 |
| Home Tax | 500 |
| Nagarita | 50 |
| NID | 100 |

## Main frontend routes

| Path | Page |
|---|---|
| `/` | Public home |
| `/login` | Login |
| `/register` | Citizen registration |
| `/citizen` | Citizen home |
| `/citizen/profile` | Citizen profile |
| `/citizen/services/:serviceId` | Service apply, pay, and track |
| `/inquiries` | Complaints |
| `/staff` | Staff dashboard |

## Main API routes

| Prefix | Purpose |
|---|---|
| `/api/auth` | Register, login, logout, password reset |
| `/api/citizen` | Profile |
| `/api/services` | Applications, tracking, payment |
| `/api/services/staff` | Staff review and cash confirmation |
| `/api/complaints` | Complaints |
| `/api/feedback` | Feedback |
| `/api/notifications` | Notifications |

Protected routes require:

```http
Authorization: Bearer <token>
```

More backend detail is in `backend/BACKEND_API_DOCS.md`.

## Notes

- Start MongoDB before the backend. If MongoDB is stopped, the API exits with `ECONNREFUSED 127.0.0.1:27017`.
- Do not commit `.env` files or database passwords.
- Uploaded files are stored in `backend/uploads` and served from `/uploads`.

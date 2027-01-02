# WadaTech

WadaTech is a digital ward management system. Citizens can register, apply for ward services, pay service fees, submit complaints, track applications, and ask the Ward Assistant how to apply. Ward staff can review citizen requests, approve or reject applications, confirm cash payments, and publish notices and events.

The repository contains:

- `frontend/` — React + Vite web app
- `backend/` — Node.js + Express REST API with MongoDB
- `rag/` — Ward Assistant service that answers from the Markdown guides in `rag/docs/`

## Features

### Citizen

- Register and log in
- View ward services and submit applications
- Apply for a marriage certificate with separate Male and Female details, photos, and documents
- Pay fees with eSewa, Khalti, or cash at the ward office
- Track application status and payment status
- Submit and track complaints
- View notices and events published by staff
- Ask the Ward Assistant about a service, in English, Nepali, or Romanized Nepali
- View profile

### Staff (employee / admin)

- Log in to the staff dashboard
- Search, review, print, and export citizen applications
- Preview and download uploaded photos and documents
- Approve or reject applications
- Confirm pending cash payments
- Publish and delete notices and events
- Admins also see collected fees and a list of registered users

### Ward Assistant

- Chat button at the bottom right of every page
- Logged-in users can ask about the selected service
- Answers come only from the service guides, including what the service is, how to apply, documents, fees, payment, and tracking
- The backend checks login, limits each user to 10 questions per minute, and forwards the question to the RAG service
- Citizen applications, uploads, and profile data are not sent to the assistant

### Backend

- JWT authentication with role-based access
- Separate citizen, employee, and admin login
- Citizen service applications with tracking IDs (`WARD-YYYY-NNNNN`)
- Complaints, feedback, notifications, posts, and profile APIs
- File uploads (images and PDF, max 5 MB)
- Password reset by email (logged to the console if SMTP is not configured)

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, Axios, React Icons |
| Backend | Node.js, Express, MongoDB, Mongoose, JWT, Yup, Multer, Nodemailer |
| Ward Assistant | Python, FastAPI, ChromaDB, multilingual-e5-small, an OpenAI-compatible LLM API |
| Auth | JWT Bearer tokens, bcrypt password hashing |

## Project structure

```text
WadaTech/
├── frontend/
│   ├── src/
│   │   ├── api/              # Axios client and API helpers
│   │   ├── components/       # Home, citizen, staff, and Ward Assistant UI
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
│   ├── scripts/migrateBirthDetails.js # Optional cleanup of old birth records
│   ├── utils/                # Certificate rules and email
│   ├── uploads/              # Uploaded files
│   └── .env                  # Server, database, JWT, email
├── rag/
│   ├── docs/                 # Service guides used by the assistant
│   ├── app.py                # FastAPI service on 127.0.0.1:8000
│   ├── ingest.py             # Builds the Chroma index from docs/
│   ├── requirements.txt
│   └── .env                  # LLM URL, API key, and model
└── README.md
```

## Prerequisites

- Node.js 18+
- Python 3.11 recommended for the Ward Assistant
- MongoDB running locally on port `27017`, or a MongoDB Atlas URI
- npm

If you use Docker for MongoDB:

```bash
docker start wardtech-mongo
# first time only:
# docker run -d --name wardtech-mongo -p 27017:27017 mongo:7
```

## Setup

Start MongoDB first, then the backend, the Ward Assistant, and the frontend.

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
RAG_URL=http://127.0.0.1:8000
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM=WardTech <noreply@wardtech.local>
```

`RAG_URL` is optional. If it is omitted, the API uses `http://127.0.0.1:8000`.

Seed staff accounts, then start the API:

```bash
node scripts/seedStaff.js
npm run dev
```

API: [http://localhost:9001](http://localhost:9001)  
Health check: [http://localhost:9001/api/health](http://localhost:9001/api/health)

### 2. Ward Assistant

Run these from the `rag/` folder:

```bash
python3.11 -m venv .venv
source .venv/bin/activate
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
cp .env.example .env
```

Fill in `rag/.env`:

```env
LLM_BASE_URL=https://your-provider.example/v1
LLM_API_KEY=replace-with-your-key
LLM_MODEL=replace-with-model-name
MAX_DISTANCE=0.18
```

`LLM_BASE_URL` must be an OpenAI-compatible endpoint. Include the `/v1` suffix when the provider uses one. For Gemini, use `https://generativelanguage.googleapis.com/v1beta/openai/` and a model available to that key.

Build the index, then start the service:

```bash
python ingest.py
python app.py
```

The first ingest downloads the embedding model (about 470 MB). Re-run `python ingest.py` whenever `rag/docs/` changes.

The assistant listens on [http://127.0.0.1:8000](http://127.0.0.1:8000). More detail is in `rag/README.md`.

### 3. Frontend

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

Staff can log in from the Login page. Click **Staff**, or enter staff credentials on the Citizen tab; the app detects staff accounts and opens `/staff` (employee) or `/admin` (admin).

## How to use

### Citizen flow

1. Register or log in
2. Open a service, for example Marriage Certificate
3. Submit the application form
4. Open the **Payment** tab and choose eSewa, Khalti, or Cash
5. Track the application from **Track Applications**
6. Submit complaints from **Inquiries**
7. Open **Ask** at the bottom right to ask the Ward Assistant about the service

eSewa and Khalti payments in this project are demo wallet payments. Use a 10-digit number starting with `97` or `98` and any 4-digit PIN. No real money is charged.

Cash payments stay **Pending** until staff confirm them.

### Ward Assistant

1. Log in. Logged-out visitors are asked to log in before they can ask a question.
2. Click **Ask**.
3. On a service page, that service is already selected. Otherwise choose a service.
4. Use a suggested question, or type a question in English, Nepali, or Romanized Nepali, for example `death certificate vaneko k ho?`
5. Press Enter to send. The answer is shown with the guides it came from.

The assistant answers only from `rag/docs/`. If the question is not covered by those guides, it asks the citizen to check with the ward office.

### Staff flow

1. Log in as employee or admin
2. Employees land on `/staff` and admins on `/admin`
3. In **Requests**, click **Review** to see the full application and its files, then approve or reject it
4. In **Payments**, confirm cash payments
5. In **Posts**, publish notices and events for citizens

## Service-specific rules

- **Birth Certificate** and **Nagarita** (citizenship) applications do not collect a citizenship number. The API ignores that field on new submissions and hides it on older records. To delete it permanently from the database, run `npm run migrate:birth` in `backend/`.
- **Marriage Certificate** applications require a full name, citizenship number, phone, email, and photo for both the male and female applicant. Each may attach up to 5 PDF or image documents. Citizens can edit the application and replace files while it is pending and unpaid.
- **Nagarita** applications require an applicant photo and a birth certificate (PDF or image). `/citizenship-certificate` redirects to `/nagarita`.
- **Home Tax** applications require a home number. Older records show "Not provided" until the citizen edits them.
- Notices and events posted by staff are saved in MongoDB and shown to all citizens.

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
| `/services`, `/contact`, `/faq` | Public pages |
| `/login` | Login |
| `/register` | Citizen registration |
| `/citizen` | Citizen home |
| `/citizen/profile` | Citizen profile |
| `/citizen/services`, `/citizen/events`, `/citizen/notices`, `/citizen/faq`, `/citizen/contact` | Citizen pages |
| `/citizen/events/:category` | Event category |
| `/birth-certificate`, `/marriage-certificate`, `/death-certificate`, `/home-tax`, `/nagarita`, `/nid` | Service instructions |
| `/<service>/apply`, `/<service>/payment`, `/<service>/track`, `/<service>/track/:id` | Apply, pay, track, and view an application |
| `/inquiries` | Complaints |
| `/staff`, `/staff/requests`, `/staff/requests/:id`, `/staff/payments`, `/staff/posts`, `/staff/profile` | Employee area |
| `/admin/...` | Admin area with the same pages, plus `/admin/users` |
| Any other path | 404 page |

The Ward Assistant is available on every page.

Old `/citizen/services/:serviceId` links and section anchors redirect to the matching page. When deploying, configure the web server to serve `index.html` for every frontend path.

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
| `/api/posts` | Notices and events |
| `/api/assistant/ask` | Ward Assistant questions |

Protected routes require:

```http
Authorization: Bearer <token>
```

`POST /api/assistant/ask` requires a logged-in user and a JSON body with `question` and `service`. The service name must match an application type, for example `Death Certificate`.

More backend detail is in `backend/BACKEND_API_DOCS.md`.

## Notes

- Start MongoDB before the backend. If MongoDB is stopped, the API exits with `ECONNREFUSED 127.0.0.1:27017`.
- Start the Ward Assistant before asking questions. If it is stopped, the assistant reports that it is unavailable.
- Do not commit `.env` files, API keys, or database passwords.
- Do not put citizen data, applications, or uploads in `rag/docs/`.
- Uploaded files are stored in `backend/uploads` and served only to the owner and staff through `/api/services/applications/:id/files/:name`.

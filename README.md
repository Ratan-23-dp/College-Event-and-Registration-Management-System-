# College Event and Registration Management System

A web-based College Event and Registration Management System designed to simplify event creation, management, and student registration. The platform allows college administrators and organizers to manage events while students can explore upcoming events and register online.

## 🎯 Project Objective

To develop a backend platform where college administrators can manage events and students can register for events efficiently. The system provides secure authentication, role-based access control, event management, and registration tracking.

## 🚀 Key Features

### 1. Authentication & Authorization
- Student registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Role-Based Access Control (RBAC).
- Three user roles: Student, Organizer, and Admin.
- Protected routes and API endpoints.

### 2. Event Management
- Create new college events.
- Update and cancel existing events.
- View upcoming and past events.
- Search events by title, category, or date.
- Set event venue, date, registration deadline, and maximum capacity.
- Restrict event management to authorized users.

### 3. Event Registration
- Students can register for upcoming events.
- Prevent duplicate registrations.
- Prevent registration after the deadline.
- Automatically check event capacity.
- Allow students to cancel registrations when permitted.
- View personal registration history.

### 4. Organizer Dashboard
- View events managed by the organizer.
- View registered students.
- Track total registrations.
- Monitor available seats.
- Search registered students by name or email.

### 5. Admin Dashboard
- Manage students and organizers.
- View and manage all events.
- Monitor event registrations.
- Approve or reject event requests.
- Access overall event management information.

## 👥 User Roles

| Role | Permissions |
|---|---|
| Admin | Complete system management |
| Organizer | Manage authorized events and registrations |
| Student | Browse events and register |

## 🛠️ Technology Stack

Update this section according to the technologies used in your project.

- Frontend: React.js / HTML / CSS / JavaScript
- Backend: Node.js and Express.js
- Database: MongoDB
- Authentication: JSON Web Token (JWT)
- Password Security: bcrypt

## 📡 API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a student |
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Get logged-in user details |

### Events

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/events` | Create an event |
| GET | `/api/events` | Get all available events |
| GET | `/api/events/:id` | Get event details |
| PUT | `/api/events/:id` | Update an event |
| DELETE | `/api/events/:id` | Cancel/delete an event |
| POST | `/api/events/:id/register` | Register for an event |

### Registrations

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/registrations/my` | View personal registrations |
| GET | `/api/events/:id/registrations` | View event attendees |
| DELETE | `/api/registrations/:id` | Cancel registration |

All protected endpoints require valid authentication and appropriate user permissions.

## 🔐 Security Features

- Password encryption using bcrypt hashing.
- JWT-based authentication.
- Role-based authorization.
- Input validation and error handling.
- Prevention of duplicate registrations.
- Event ownership verification.
- Protection against unauthorized API access.
- Environment variables for sensitive credentials.

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB
- Git

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Navigate to the Project

```bash
cd your-project-folder
```

### Step 3: Install Dependencies

```bash
npm install
```

If your project has separate frontend and backend folders, install dependencies in both directories.

### Step 4: Configure Environment Variables

Create a `.env` file in the backend directory.

Example:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Never upload your actual `.env` file or secret credentials to GitHub.

### Step 5: Start the Application

```bash
npm run dev
```

Use the appropriate start command defined in your project's `package.json`.

## 📂 Project Structure

Example structure (actual structure may vary):

```text
college-event-management/
│
├── frontend/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env
│   ├── .env.example
│   └── server.js
│
├── .gitignore
└── README.md
```

## 🧪 Testing

The following scenarios should be tested:

- Student registration and login.
- Invalid login credentials.
- JWT authentication.
- Role-based access restrictions.
- Event creation and modification.
- Duplicate event registration prevention.
- Registration deadline validation.
- Maximum event capacity validation.
- Registration cancellation.
- Organizer event ownership restrictions.

## 🔮 Future Enhancements

- Email notifications for successful registration.
- QR-code-based event attendance.
- Digital participation certificates.
- Event feedback and rating system.
- Payment integration for paid events.
- Advanced analytics and reporting.

## 👨‍💻 Project Information

**Project Name:** College Event and Registration Management System

**Project Type:** Academic Assignment

**Domain:** Web Development / Backend Development

**Purpose:** To simplify college event management and student registration through a centralized digital platform.

---

⭐ Developed as part of an academic project to demonstrate backend development, authentication, authorization, database management, and REST API development.
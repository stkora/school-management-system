<h1 align="center">
    SCHOOL MANAGEMENT SYSTEM
</h1>

<h3 align="center">
Streamline school management, class organization, and add students and faculty.<br>
Seamlessly track attendance, assess performance, and provide feedback. <br>
Access records, view marks, and communicate effortlessly.
</h3>

<p>
  <a href="https://youtu.be/ol650KwQkgY?si=rKcboqSv3n-e4UbC">Youtube Video</a>
</p>

<p>
  <a href="https://www.linkedin.com/in/yogndrr/">LinkedIn</a>
</p>


# About

The School Management System is a web-based application built with React, Express, Firebase Authentication, and Cloud Firestore. It aims to streamline school management, class organization, and facilitate communication between students, teachers, and administrators.

## Features

- **User Roles:** The system supports three user roles: Admin, Teacher, and Student. Each role has specific functionalities and access levels.

- **Admin Dashboard:** Administrators can add new students and teachers, create classes and subjects, manage user accounts, and oversee system settings.

- **Student and Teacher Registration:** Students and teachers can sign up from the portal by selecting an existing school and class. School administrators must create the school and at least one class before signup.

- **Attendance Tracking:** Teachers can easily take attendance for their classes, mark students as present or absent, and generate attendance reports.

- **Performance Assessment:** Teachers can assess students' performance by providing marks and feedback. Students can view their marks and track their progress over time.

- **Data Visualization:** Students can visualize their performance data through interactive charts and tables, helping them understand their academic performance at a glance.

- **Communication:** Users can communicate effortlessly through the system. Teachers can send messages to students and vice versa, promoting effective communication and collaboration.

## Technologies Used

- Frontend: React.js, Material UI, Redux
- Backend: Node.js, Express.js
- Authentication and database: Firebase Authentication and Cloud Firestore

<br>

# Installation

Clone the project:

```
git clone https://github.com/Yogndrr/MERN-School-Management-System.git
```

There are three branches in this repository. Each serves a different purpose.

`main` contains the work that reflects my current standards. I am rebuilding the project architecture here with updated patterns, cleaner structure, and better practices than the original version.

`community-version` collects community contributions and external PRs. It stays separate from main while I rebuild the core.

`legacy-version` contains the same code shown in the YouTube tutorial. If you came from the video and want the exact version demonstrated there, switch to this branch after cloning.
Open a terminal and paste this command to switch to the `legacy-version` branch. But if you want to try the latest one then you can stay in the main branch.

```
git checkout legacy-version
```

Open two terminals.

Backend setup:

```
cd backend
npm install
```

For the Firebase project `school-management-system-9a775`, complete these steps
in the [Firebase Console](https://console.firebase.google.com/project/school-management-system-9a775):

1. In **Authentication → Sign-in method**, enable **Email/Password**. See the
   [Firebase password authentication guide](https://firebase.google.com/docs/auth/web/password-auth).
2. In **Firestore Database**, create a database and choose its location. See
   [Get started with Cloud Firestore](https://firebase.google.com/docs/firestore/quickstart).
3. If using Realtime Database, create/verify the database at the URL below. The
   app initializes it, but school records continue to use Firestore. See
   [Realtime Database web setup](https://firebase.google.com/docs/database/web/start).
4. Configure private Admin SDK credentials for the backend. On a local
   development machine, download a service-account JSON from
   **Project settings → Service accounts → Generate new private key**, store it
   outside the repository, and set `GOOGLE_APPLICATION_CREDENTIALS` to its path.
   The Admin SDK's
   [credential setup guide](https://firebase.google.com/docs/admin/setup) also
   documents Application Default Credentials. Never commit or share the key.

The public Firebase web-app settings are already configured in
`frontend/src/config/firebase.js` and `frontend/.env.example`.

Create `backend/.env` with:

```
FIREBASE_PROJECT_ID=school-management-system-9a775
FIREBASE_DATABASE_URL=https://school-management-system-9a775-default-rtdb.firebaseio.com
GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\service-account.json
PORT=5000
```

The API starts only after it can reach Firestore. The frontend Firebase Auth
client configuration is public; Firestore access is restricted to the backend
Admin SDK and the rules in `firestore.rules`.
Realtime Database is initialized alongside Firestore, but existing application
records continue to be read and written in Firestore; no data is synchronized
between the two databases.

Start the backend:

```
npm start
```

Frontend setup:

```
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env` and set the API URL for your environment:

```
REACT_APP_BASE_URL=http://localhost:5000
REACT_APP_FIREBASE_DATABASE_URL=https://school-management-system-9a775-default-rtdb.firebaseio.com
```

If a .env file already exists and the line is commented out, remove the comment.

```
npm start
```

Frontend runs at localhost:3000. Backend runs at localhost:5000.

# Migrating existing MongoDB data

The running application now uses Firebase Authentication and Cloud Firestore.
To copy the existing MongoDB records, keep the old database available and set
`MONGO_URL` in `backend/.env`. Configure the Firebase Admin SDK credentials
privately as described above, then run a read-only preflight:

```
cd backend
npm run migrate:dry-run
```

After checking the record counts, execute the one-time migration:

```
npm run migrate -- --execute
```

The migration leaves MongoDB untouched. Existing admin/teacher accounts are
imported where possible. Existing students are migrated as pending accounts;
they must register with a new email and provide their previous password to link
their migrated student record. New student registrations require an email.

# Branch selection

If you are learning from the YouTube video and want the same project the tutorial was based on, use legacy-version.

If you want the original project but also want to apply new changes yourself, stay on legacy-version and modify it as needed.

If you want the updated architecture, use main. This is under active development and contains major improvements.

If you want to contribute, use community-version. All external PRs land there.

# Deployment

## Deployment-ready Docker option

The repository includes a production Dockerfile that builds the React frontend and runs
the Express API as one web service.

Configure these environment variables in your hosting provider:

- `FIREBASE_PROJECT_ID`: Firebase project ID
- `FIREBASE_DATABASE_URL`: Firebase Realtime Database URL
- `FIREBASE_SERVICE_ACCOUNT_JSON`: private Admin SDK service-account JSON
- `CORS_ORIGINS`: optional comma-separated frontend origins
- `PORT`: usually supplied automatically by the hosting platform

For Render, this repository includes `render.yaml`. Create a Render Blueprint and
set the private Firebase service-account value when prompted. The service exposes
`/health` for platform health checks.

For a local production container:

```sh
docker build -t school-management-system .
docker run --env-file backend/.env -p 5000:5000 school-management-system
```

There are multiple ways to deploy the project. Use any combination depending on how you prefer to manage the client and server.

## Deploying the backend

### Render

Render works well for Express-based APIs and requires almost no infrastructure setup.

1. Push your code to GitHub.
2. Create a new Web Service in Render.
3. Select your backend folder as the root.
4. Set the build command to:

```
npm install
```

5. Set the start command to:

```
npm start
```

6. Add `FIREBASE_PROJECT_ID` and the private `FIREBASE_SERVICE_ACCOUNT_JSON` environment variable. MongoDB is needed only for the one-time migration.

Render automatically redeploys on every push.

## Deploying the frontend

### Netlify

Netlify builds and serves the React application.

Steps:

1. Push your frontend folder to GitHub.
2. Create a new Netlify project.
3. Set the build command:

```
npm run build
```

4. Set the publish directory:

```
build
```

5. Add an environment variable if needed for the API endpoint:

```
REACT_APP_BASE_URL=https://your-backend-url
```

Netlify auto-builds on every push.

### Vercel

Vercel deploys React-based frontends easily. Same build command. Same publish directory.

## Connecting frontend and backend

After deploying both sides, set the frontend environment variable to point to your backend URL. For example:

```
REACT_APP_BASE_URL=https://your-backend.onrender.com
```

Rebuild the frontend when deploying to Netlify or Vercel.

# Notes

The legacy-version branch remains available for anyone who needs the original two-year-old tutorial code. The main branch will continue to evolve as I rebuild the project's architecture using the practices I use today. The community-version branch is available for contributions without affecting the core redesign.
#   s c h o o l - m a n a g e m e n t - s y s t e m  
 
# UpSkillr-AI-course-generator
UpSkillr: an AI-powered course generator that turns any topic into a structured course with chapters and videos. Built with React, Vite, Express, PostgreSQL and Gemini.


## Overview :mag:
An AI-powered platform for creating and managing online courses. Built using **React**, **Vite** and **Express**, and integrated with **Clerk** for authentication, **Gemini API** for AI-generated content, **PostgreSQL** for course data, and **Firebase** for image storage, this platform allows users to create, track, and manage their courses, while administrators can oversee user and course management.

## Features :sparkles:

- **Courses from your own sources** :page_facing_up:
    - Upload up to 5 PDF, DOCX, TXT or Markdown files (10 MB each), or paste links to web pages or PDFs.
    - Text is split into ~800-token passages, embedded with Gemini (`gemini-embedding-001`) and stored in Postgres; retrieval ranks them by cosine similarity.
    - Outlines and chapters are written only from the retrieved passages. Each paragraph cites them as [1], [2]; selecting a number shows the file, page and exact passage.
    - Parts of the topic the sources don't cover are listed, never made up. "Topic only" mode still exists and is labelled "not source-grounded".
    - Links are fetched server-side over http(s) only, with private and local addresses blocked.

- **Progress** :chart_with_upwards_trend:
    - The Progress page shows your current and longest streak (days in a row with a finished chapter, in your time zone), chapters finished, courses completed and how far you are in each course.

- **Learning tools** :mortar_board:
    - Reading progress saved to your account, so it follows you across devices.
    - A printable certificate once every chapter is done.
    - Search and category filters on Explore.

- **User Authentication** :lock:
    - Managed via Clerk.
    - Users can sign up, log in, and manage their profiles securely.
    - Ensures secure access to the platform.

- **Admin Dashboard** :bar_chart: 
    - Special access for administrators.
    - Admins can view registered users.
    - Provides tools for overseeing platform activities.

- **Course Creation** :books: 
    - Users can generate and manage their own courses.
    - Utilizes AI for content creation.
    - Simplifies the process of course development.

- **File Storage** :floppy_disk: 
    - Course cover images are stored in Firebase.
    - Ensures reliable and scalable storage solutions.
    - Facilitates easy access and management of course images.

- **AI Integration** :robot: 
    - Content is generated with the Gemini API.
    - Enhances course content with AI-generated materials.
    - Provides dynamic and engaging learning experiences.

- **Responsive UI** :iphone: 
    - Optimized for both desktop and mobile devices.
    - Ensures a seamless user experience across different devices.
    - Adapts to various screen sizes for better accessibility.

- **Usage Tracking** :chart_with_upwards_trend: 
    - Displays how many courses a user has created.
    - Helps users keep track of their free course limit.
    - Shows when an upgrade is needed.

- **Role-based Management** :busts_in_silhouette: 
    - Different views for admin and regular users.
    - Ensures appropriate access and functionality based on user roles.
    - Enhances security and user experience by tailoring features to roles.


## Technologies Used

| Technology      | Description                                                                 |
|-----------------|-----------------------------------------------------------------------------|
| **React 19**    | A library for building the user interface.                                  |
| **Vite 8**      | A fast development server and build tool.                                   |
| **Express 5**   | A Node.js framework that runs the backend API.                              |
| **PostgreSQL (Neon)** | Stores courses, chapters, sources and reading progress.               |
| **Drizzle ORM** | Handles database queries and table definitions.                             |
| **Clerk**       | Manages authentication and user profiles securely.                          |
| **Gemini API**  | Generates AI-powered course content.                                        |
| **Firebase**    | Provides storage for course cover images.                                   |
| **YouTube Data API** | Finds videos for each chapter.                                         |
| **Tailwind CSS**| A utility-first CSS framework for styling.                                  |
| **React Icons** | A library of icons for React applications.                                  |



## Installation :wrench:

- **Clone the repository**

   ```bash
    git clone https://github.com/User-Name/UpSkillr-AI-course-generator.git
   ```
- **Navigate to the project directory**

   ```bash
    cd UpSkillr-AI-course-generator
   ```
- **Install the dependencies**

   ```bash
    npm install
   ```
- **Create the environment files, then fill in your own keys**

   ```bash
    cp server/.env.example server/.env
    cp client/.env.example client/.env.local
   ```
- **Create the database tables**

   ```bash
    npm run db:push
   ```
- **Run the development server**

   ```bash
    npm run dev
   ```

   Open http://localhost:5173 in your browser.

## Deploying :rocket:

The Express server serves the API and the built React app from one process, so any Node host works (Render, Railway, Fly.io, a VPS).

1. Set the variables from `server/.env.example` on the host, plus `NODE_ENV=production`.
   Build the client with `VITE_CLERK_PUBLISHABLE_KEY` (and the `VITE_FIREBASE_*` keys) set.
2. Build command: `npm ci && npm run build`. Start command: `npm start`.
3. Run `npm run db:push` once against the production database to create the tables and indexes.
4. Paste `storage.rules` into Firebase Console → Storage → Rules (5 MB JPEG/PNG uploads only).

What production mode adds:

- Security headers: a strict Content-Security-Policy, HSTS, no framing, no MIME sniffing.
- Limits: 600 API requests per IP per 10 minutes, 60 AI chapter requests per user per hour,
  2 free courses per user (admins exempt), 100 KB request bodies.
- Hashed assets cached for a year, `index.html` never cached, graceful shutdown on `SIGTERM`.
- `TRUST_PROXY` (default 1 in production) says how many proxies sit in front of the app, so limits see the real visitor IP.

The rate limits live in memory, so they apply per server instance. That is fine for one instance; move them to the database or Redis before scaling out.

## Contribution Guidelines :raising_hand: 

We welcome contributions to improve the platform. Here are the steps to get started:

### 1. Fork the Repository

Click the "Fork" button at the top right of the repository page to create a copy of the repository in your GitHub account.

### 2. Clone Your Fork

Clone your forked repository to your local machine using the following command:

```bash
git clone https://github.com/Rushikesh-Bolusani/UpSkillr-AI-course-generator.git
```

### 3. Create a Branch

Create a new branch for your feature or bug fix:

```bash
git checkout -b feature-or-bugfix-name
```

### 4. Make Changes

Make your changes to the codebase. Ensure your code follows the project's coding standards and passes all tests.

### 5. Commit Your Changes

Commit your changes with a descriptive commit message:

```bash
git add .
git commit -m "Description of the feature or fix"
```

### 6. Push to Your Fork

Push your changes to your forked repository:

```bash
git push origin feature-or-bugfix-name
```

### 7. Create a Pull Request

Go to the original repository and click the "New Pull Request" button. Select your branch and submit the pull request for review.

### 8. Review Process

Your pull request will be reviewed by the maintainers. Please be responsive to any feedback or requests for changes.

### 9. Merge

Once approved, your pull request will be merged into the main branch. Congratulations on your contribution!



## Author

Maintained by [Rushikesh-Bolusani](https://github.com/Rushikesh-Bolusani).


# Student Task Manager

Welcome to the Student Task Manager web app. This app helps you sign in, create, track, and manage tasks securely with your own account.

What this app does
- Sign in or sign up with email and password.
- Create new tasks with title, description, due date, and status.
- Edit existing tasks and update their status.
- Delete tasks you no longer need.
- Keep tasks private: only your account can see and manage your tasks.

How to use
1. Open the app in a supported browser: Chrome, Firefox, Edge, or Safari.
2. Sign in if you already have an account, or sign up to create a new one.
3. After signing in, the task workspace appears.
4. Use the Add New Task form to enter a task title, description, due date, and status.
5. Click Create Task to save it.
6. Use Edit to change a task and Save Changes to update it.
7. Use Delete to remove tasks you no longer need.

If you see a blank page
- The app must be served over HTTP because it uses modern JavaScript modules.
- Do not open the file directly with a browser file URL.

If you have trouble signing in
- Make sure your email and password are entered correctly.
- If sign-in fails, try signing up first and then checking your email if confirmation is required.

If tasks do not appear
- Make sure you are signed in successfully.
- Your tasks are loaded only for the signed-in account.

How the database works
- Your tasks are stored in a Supabase database so they stay private and are available whenever you sign in.
- Each task is linked to your account, and only you can see or manage the tasks you created.
- The app uses a small server-side setup to keep your task data safe and separate from other users.

More information
- `index.html` contains the app layout and the sign-in/task pages.
- `script.js` contains the code that handles sign in, task management, and UI updates.
- `supabase.js` contains the configuration needed to connect the app to its database.
- `style.css` contains the visual styling for the app.
- `SUPABASE_SETUP.md` explains the database schema and the Supabase settings that make the app work.

License
- MIT — feel free to use and modify this app for your own task management.

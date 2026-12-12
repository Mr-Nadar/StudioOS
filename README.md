# StudioOS

StudioOS is a React/Vite frontend with an Express/MongoDB backend.

## Deploy to Vercel

Deploy the frontend and backend as separate Vercel projects from this repository:

1. Import the repository in Vercel and set the project's **Root Directory** to `backend`.
   The backend's `vercel.json` configures the API function. Add `MONGODB_URI` in the
   Vercel project's Environment Variables, then deploy. The database must accept
   connections from your Vercel deployment.
2. Import the same repository again as a second Vercel project and set **Root
   Directory** to `frontend`. Use the Vite framework preset, with `npm run build`
   as the build command and `dist` as the output directory.
3. In the frontend project's Environment Variables, set
   `VITE_API_BASE_URL` to the backend deployment URL followed by `/api`, for
   example `https://your-backend.vercel.app/api`. Redeploy the frontend after
   setting it.

Do not commit `.env` files or database credentials. Configure secrets in each
deployment project's Environment Variables.

## Local development

- Backend: from `backend`, install dependencies and run `npm start`.
- Frontend: from `frontend`, install dependencies and run `npm run dev`.
- Set `VITE_API_BASE_URL` in `frontend/.env` to `http://localhost:5000/api`.
- Set `MONGODB_URI` in `backend/.env` to your MongoDB connection string.

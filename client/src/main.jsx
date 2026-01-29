import * as React from "react";
import * as ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import App from "./App";
import "./index.css";
import Clients from "./views/admin/clients/Clients";
import SaveClient from "./views/admin/clients/SaveClient";
import Login from "./views/Login";
import Users from "./views/client/users/Users";
import SaveUser from "./views/client/users/SaveUser";
import Home from "./views/Home";
import Players from "./views/client/players/Players";
import Tournaments from "./views/client/tournaments/Tournaments";
import Register from "./views/Register";
import Profile from "./views/Profile";
import { ToastProvider } from "./components/Toast";
import Admins from "./views/admin/clients/admins/Admins";
import TournamentDetails from "./views/client/tournaments/TournamentDetails";
import Index from "./views/Index";
import Tournament from "./views/Tournament";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    errorElement: <div>Page Not Found</div>,
    children: [
      {
        path: "/index",
        element: <Index />,
      },
      {
        path: "/:id/home",
        element: <Home />,
      },
      {
        path: "/:id/home/:tournamentId",
        element: <Tournament />,
      },
      {
        path: "/clients",
        element: <Clients />,
        children: [
          {
            path: "/clients/create",
            element: <SaveClient />,
          },
        ],
      },
      {
        path: "/admins",
        element: <Admins />,
      },
      {
        path: "/:id/register",
        element: <Register />,
      },
      {
        path: "/:id/users",
        element: <Users />,
        children: [
          {
            path: "/:id/users/create",
            element: <SaveUser />,
          },
        ],
      },
      {
        path: "/:id/players",
        element: <Players />,
        children: [
          {
            path: "/:id/players/create",
            element: <>to be done</>,
          },
        ],
      },
      {
        path: "/:id/tournaments",
        element: <Tournaments />,
        children: [
          {
            path: ":tournamentId",
            element: <TournamentDetails />,
          },
        ],
      },
      {
        path: "/profile",
        element: <Profile />,
      },
    ],
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "*",
    element: <div>Page Not Found</div>,
  },
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  </React.StrictMode>,
);

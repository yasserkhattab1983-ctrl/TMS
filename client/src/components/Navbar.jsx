import { useEffect, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router-dom";

export default function Navbar() {
  const { id } = useParams();
  const userType = localStorage.getItem("user_type");
  const clientLogo = localStorage.getItem("client_logo");
  const clientName = localStorage.getItem("client_name");
  const storedClientId = localStorage.getItem("client_id");
  const clientId = id || storedClientId;
  const userName = localStorage.getItem("user_name");
  const userEmail = localStorage.getItem("user_email");
  const player_uid = localStorage.getItem("player_uid");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (id && id !== storedClientId) {
      localStorage.setItem("client_id", id);
    }
  }, [id, storedClientId]);

  function handleLogout() {
    localStorage.clear();
    navigate("/login");
  }

  function toggleMenu() {
    setIsMenuOpen((prev) => !prev);
  }

  function closeMenu() {
    setIsMenuOpen(false);
  }

  return (
    <div>
      <nav className="border-b border-slate-200 pb-4 mb-6">
        <div className="flex items-center justify-between gap-4 md:hidden">
          <NavLink
            to={clientId ? `/${clientId}/home` : "/index"}
            onClick={closeMenu}
            className="flex items-center"
          >
            {(userType === "client_admin" ||
              userType === "referee" ||
              userType === "player") &&
            clientLogo ? (
              <img alt={clientName} className="h-20 w-auto" src={clientLogo} />
            ) : userType === "admin" ? (
              <strong>TMS Admin Panel</strong>
            ) : undefined}
          </NavLink>

          <div className="flex items-center gap-2">
            {!userType && (
              <NavLink
                to="/login"
                className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
              >
                Log in
              </NavLink>
            )}
            <button
              type="button"
              className="inline-flex items-center justify-center bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
              onClick={toggleMenu}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav"
            >
              <span aria-hidden="true" className="flex flex-col gap-1">
                <span className="h-0.5 w-5 rounded-full bg-slate-600"></span>
                <span className="h-0.5 w-5 rounded-full bg-slate-600"></span>
                <span className="h-0.5 w-5 rounded-full bg-slate-600"></span>
              </span>
            </button>
          </div>
        </div>

        <div className="hidden md:flex md:items-center md:justify-between md:gap-6">
          <NavLink
            to={clientId ? `/${clientId}/home` : "/index"}
            onClick={closeMenu}
            className="flex items-center"
          >
            {(userType === "client_admin" ||
              userType === "referee" ||
              userType === "player") &&
            clientLogo ? (
              <img alt={clientName} className="h-20 w-auto" src={clientLogo} />
            ) : userType === "admin" ? (
              <strong>TMS Admin Panel</strong>
            ) : undefined}
          </NavLink>

          <div className="flex flex-1 items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <NavLink
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                    isActive
                      ? "bg-slate-900 text-white shadow"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
                to={clientId ? `/${clientId}/home` : "/index"}
              >
                Home
              </NavLink>
              {userType === "client_admin" && (
                <>
                  <NavLink
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                        isActive
                          ? "bg-slate-900 text-white shadow"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`
                    }
                    to={`${clientId}/users`}
                  >
                    Users
                  </NavLink>
                </>
              )}
              {(userType === "client_admin" || userType === "referee") && (
                <>
                  <NavLink
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                        isActive
                          ? "bg-slate-900 text-white shadow"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`
                    }
                    to={`${clientId}/players`}
                  >
                    Players
                  </NavLink>
                  <NavLink
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                        isActive
                          ? "bg-slate-900 text-white shadow"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`
                    }
                    to={`${clientId}/tournaments`}
                  >
                    Tournaments
                  </NavLink>
                  <NavLink
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                        isActive
                          ? "bg-slate-900 text-white shadow"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`
                    }
                    to={`${clientId}/register`}
                  >
                    Register
                  </NavLink>
                </>
              )}

              {userType === "admin" && (
                <>
                  <NavLink
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                        isActive
                          ? "bg-slate-900 text-white shadow"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`
                    }
                    to="/clients"
                  >
                    Clients
                  </NavLink>
                  <NavLink
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                        isActive
                          ? "bg-slate-900 text-white shadow"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`
                    }
                    to="/admins"
                  >
                    Admins
                  </NavLink>
                </>
              )}
              {userType && (
                <NavLink
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                      isActive
                        ? "bg-slate-900 text-white shadow"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`
                  }
                  to="/profile"
                  onClick={closeMenu}
                >
                  Profile
                </NavLink>
              )}
            </div>
            <div className="flex items-center gap-3">
              {userType === "client_admin" || userType === "referee" ? (
                <span className="flex flex-col text-right">
                  <strong>{clientName}</strong>
                  <span className="text-slate-500 text-s">
                    {userName} {player_uid ? `(${player_uid})` : ""}
                  </span>
                  <span className="text-slate-400 text-xs">{userEmail}</span>
                </span>
              ) : (
                <span className="flex flex-col text-right">
                  <strong>
                    {userName} {player_uid ? `(${player_uid})` : ""}
                  </strong>
                  {userEmail && userEmail !== userName && (
                    <span className="text-slate-400 text-xs">{userEmail}</span>
                  )}
                </span>
              )}
              {userType ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
                >
                  Logout
                </button>
              ) : (
                <NavLink
                  to="/login"
                  className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
                >
                  Log in
                </NavLink>
              )}
            </div>
          </div>
        </div>

        {isMenuOpen && userType && (
          <div className="fixed inset-0 z-40 md:hidden">
            <div
              className="absolute inset-0 bg-slate-900/40"
              onClick={closeMenu}
            />
            <div
              id="mobile-nav"
              className="absolute right-0 top-0 h-full w-[70%] bg-white p-4 shadow-xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700"></span>
                <button
                  type="button"
                  className="text-sm font-medium text-slate-500"
                  onClick={closeMenu}
                  aria-label="Close menu"
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </div>
              <div className="mb-6 space-y-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
                {userType === "client_admin" && (
                  <div className="text-sm font-semibold text-slate-800">
                    {clientName}
                  </div>
                )}
                <div className="text-sm text-slate-600">
                  {userName} {player_uid ? `(${player_uid})` : ""}
                </div>
                {userEmail && userEmail !== userName && (
                  <div className="text-xs text-slate-500">{userEmail}</div>
                )}
                {userType && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex mt-4 items-center justify-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-100"
                  >
                    Logout
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <NavLink
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      isActive
                        ? "bg-slate-900 text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`
                  }
                  to={clientId ? `/${clientId}/home` : "/index"}
                  onClick={closeMenu}
                >
                  Home
                </NavLink>
                {userType === "client_admin" && (
                  <>
                    <NavLink
                      className={({ isActive }) =>
                        `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                          isActive
                            ? "bg-slate-900 text-white"
                            : "text-slate-700 hover:bg-slate-100"
                        }`
                      }
                      to={`${clientId}/users`}
                      onClick={closeMenu}
                    >
                      Users
                    </NavLink>
                  </>
                )}
                {(userType === "client_admin" || userType === "referee") && (
                  <>
                    <NavLink
                      className={({ isActive }) =>
                        `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                          isActive
                            ? "bg-slate-900 text-white"
                            : "text-slate-700 hover:bg-slate-100"
                        }`
                      }
                      to={`${clientId}/players`}
                      onClick={closeMenu}
                    >
                      Players
                    </NavLink>
                    <NavLink
                      className={({ isActive }) =>
                        `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                          isActive
                            ? "bg-slate-900 text-white"
                            : "text-slate-700 hover:bg-slate-100"
                        }`
                      }
                      to={`${clientId}/tournaments`}
                      onClick={closeMenu}
                    >
                      Tournaments
                    </NavLink>
                  </>
                )}
                {userType === "admin" && (
                  <>
                    <NavLink
                      className={({ isActive }) =>
                        `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                          isActive
                            ? "bg-slate-900 text-white"
                            : "text-slate-700 hover:bg-slate-100"
                        }`
                      }
                      to="/clients"
                      onClick={closeMenu}
                    >
                      Clients
                    </NavLink>
                    <NavLink
                      className={({ isActive }) =>
                        `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                          isActive
                            ? "bg-slate-900 text-white"
                            : "text-slate-700 hover:bg-slate-100"
                        }`
                      }
                      to="/admins"
                      onClick={closeMenu}
                    >
                      Admins
                    </NavLink>
                  </>
                )}
                {userType && (
                  <NavLink
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                        isActive
                          ? "bg-slate-900 text-white"
                          : "text-slate-700 hover:bg-slate-100"
                      }`
                    }
                    to="/profile"
                    onClick={closeMenu}
                  >
                    Profile
                  </NavLink>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>
    </div>
  );
}

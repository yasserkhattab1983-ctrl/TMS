import { Outlet } from "react-router-dom";
import Navbar from "./components/Navbar";

const App = () => {
  return (
    <div className="min-h-screen w-full bg-slate-50">
      <div className="mx-auto flex min-h-screen w-full max-w-[90rem] flex-col px-6 py-6">
        <Navbar />
        <main className="flex-1">
          <Outlet />
        </main>
        <footer className="mt-8 border-t border-slate-200 py-4 text-sm text-slate-500">
          © Copyright {new Date().getFullYear()} Tournaments Management System
        </footer>
      </div>
    </div>
  );
};
export default App;

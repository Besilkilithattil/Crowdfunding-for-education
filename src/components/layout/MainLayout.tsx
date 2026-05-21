import { Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import Sidebar from "./Sidebar";

export default function MainLayout() {
  const { currentUser } = useAuth();
  
  return (
    <div className="min-h-screen bg-background">
      {currentUser && <Sidebar />}
      <div className={currentUser ? "pl-64" : ""}>
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { 
  Home, 
  BookOpen, 
  Heart, 
  User, 
  PlusCircle, 
  FileText, 
  LogOut,
  CheckCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Sidebar() {
  const location = useLocation();
  const { currentUser, logout } = useAuth();

  if (!currentUser) return null;

  const getNavigationItems = () => {
    switch (currentUser.role) {
      case 'student':
        return [
          { name: 'Dashboard', href: '/student', icon: Home },
          { name: 'My Campaigns', href: '/student/campaigns', icon: BookOpen },
          { name: 'Create Campaign', href: '/student/create-campaign', icon: PlusCircle },
          { name: 'Browse All', href: '/campaigns', icon: FileText },
        ];
      case 'donor':
        return [
          { name: 'Dashboard', href: '/donor', icon: Home },
          { name: 'My Donations', href: '/donor/donations', icon: Heart },
          { name: 'Browse Campaigns', href: '/campaigns', icon: BookOpen },
        ];
      case 'admin':
        return [
          { name: 'Dashboard', href: '/admin', icon: Home },
          { name: 'Verifications', href: '/admin/verifications', icon: CheckCircle },
          { name: 'All Campaigns', href: '/campaigns', icon: BookOpen },
        ];
      default:
        return [
          { name: 'Campaigns', href: '/campaigns', icon: BookOpen },
        ];
    }
  };

  const navigationItems = getNavigationItems();

  return (
    <div className="fixed inset-y-0 left-0 w-64 bg-card border-r border-border">
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">
            EduChain
          </h2>
          <p className="text-sm text-muted-foreground capitalize">
            {currentUser.role} Dashboard
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {navigationItems.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                location.pathname === item.href
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-border space-y-2">
          <Link
            to="/profile"
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
              location.pathname === "/profile"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <User className="h-4 w-4" />
            Profile
          </Link>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>
    </div>
  );
}
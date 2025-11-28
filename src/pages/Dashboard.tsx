import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Menu, Search, Plus, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { usePresence } from "@/contexts/PresenceContext";

interface Profile {
  id: string;
  username: string;
  display_name: string;
  online_status: boolean;
  last_seen: string;
}

const Dashboard = () => {
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [otherUser, setOtherUser] = useState<Profile | null>(null);
  const navigate = useNavigate();
  const { onlineUserIds } = usePresence();

  useEffect(() => {
    const userStr = localStorage.getItem("currentUser");
    if (!userStr) {
      navigate("/login");
      return;
    }

    const user = JSON.parse(userStr);
    setCurrentUser(user);
    loadOtherUser(user.id);

    // Subscribe to online status changes
    const channel = supabase
      .channel("profiles-changes")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
        },
        (payload) => {
          if (payload.new.id !== user.id) {
            setOtherUser(payload.new as Profile);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [navigate]);

  const loadOtherUser = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .neq("id", userId)
      .single();

    if (data) {
      setOtherUser(data as Profile);
    }
  };

  const handleLogout = async () => {
    // Clear local storage
    localStorage.removeItem("currentUser");

    // Trigger presence update
    window.dispatchEvent(new Event("auth-change"));

    navigate("/login");
  };

  const isOtherUserOnline = otherUser ? onlineUserIds.has(otherUser.id) : false;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Navigation */}
      <div className="h-16 bg-card border-b border-border flex items-center px-4 gap-3">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 bg-card">
            <SheetHeader>
              <SheetTitle className="text-left">LoveChatty</SheetTitle>
            </SheetHeader>
            <div className="mt-6 space-y-2">
              <Button variant="ghost" className="w-full justify-start">
                Settings
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start"
                onClick={handleLogout}
              >
                Logout
              </Button>
            </div>
          </SheetContent>
        </Sheet>

        <div className="font-bold text-lg bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          LoveChatty
        </div>

        <div className="flex-1 max-w-md mx-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search messages..."
              className="pl-10 bg-secondary border-0"
            />
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="gap-2 bg-primary/10 hover:bg-primary/20"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="hidden md:inline-flex"
        >
          Logout
        </Button>
      </div>

      {/* Contact List */}
      <div className="flex-1 overflow-auto p-4">
        {otherUser && (
          <div
            onClick={() => navigate(`/chat/${otherUser.id}`)}
            className="flex items-center gap-4 p-4 rounded-lg bg-card hover:bg-card/80 cursor-pointer transition-colors border border-border animate-fade-in"
          >
            <div className="relative">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-xl font-semibold">
                {otherUser.display_name[0]}
              </div>
              {isOtherUserOnline && (
                <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-card"></div>
              )}
            </div>
            <div className="flex-1">
              <div className="font-semibold text-foreground">
                {otherUser.display_name}
              </div>
              <div className="text-sm text-muted-foreground">
                {isOtherUserOnline ? "Online" : "Offline"}
              </div>
            </div>
            <MessageCircle className="w-5 h-5 text-primary" />
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

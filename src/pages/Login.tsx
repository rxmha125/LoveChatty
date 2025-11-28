import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Heart } from "lucide-react";

const Login = () => {
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("password", password)
        .single();

      if (error || !profiles) {
        toast({
          title: "Invalid Password",
          description: "Please check your password and try again.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Store user in localStorage
      localStorage.setItem("currentUser", JSON.stringify(profiles));

      // Trigger presence update
      window.dispatchEvent(new Event("auth-change"));

      toast({
        title: "Welcome!",
        description: `Logged in as ${profiles.display_name}`,
      });

      navigate("/dashboard");
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md animate-fade-in">
        <div className="text-center mb-8">
          <img
            src="/logo_new.png"
            alt="LoveChatty Logo"
            className="w-auto max-w-full mb-4"
          />
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
            LoveChatty
          </h1>
          <p className="text-muted-foreground">Enter your password to continue</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <Input
              type="password"
              placeholder="Enter your password..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-14 bg-card border-border text-lg"
              disabled={isLoading}
            />
          </div>

          <Button
            type="submit"
            className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
            disabled={isLoading}
          >
            {isLoading ? "Logging in..." : "Login"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-6">
          This is a private chat application
        </p>
      </div>
    </div>
  );
};

export default Login;

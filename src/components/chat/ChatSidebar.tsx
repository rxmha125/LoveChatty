import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { themes } from "@/config/themes";
import { useTheme } from "@/contexts/ThemeContext";

interface ChatSidebarProps {
    currentUser: any;
    otherUser: any;
}

const ChatSidebar = ({ currentUser, otherUser }: ChatSidebarProps) => {
    const { currentTheme, setTheme } = useTheme();
    const [customNickname, setCustomNickname] = useState("");
    const { toast } = useToast();

    useEffect(() => {
        if (currentUser) {
            loadSettings();
        }
    }, [currentUser]);

    const loadSettings = async () => {
        const { data } = await supabase
            .from("chat_settings")
            .select("custom_nickname")
            .eq("user_id", currentUser.id)
            .single();

        if (data) {
            setCustomNickname(data.custom_nickname || "");
        }
    };

    const handleSave = async () => {
        const { error } = await supabase.from("chat_settings").upsert({
            user_id: currentUser.id,
            theme: currentTheme.id,
            custom_nickname: customNickname,
        });

        if (error) {
            toast({
                title: "Error",
                description: "Failed to save settings",
                variant: "destructive",
            });
        } else {
            toast({
                title: "Success",
                description: "Settings saved successfully",
            });
        }
    };

    return (
        <div className="h-full border-l border-border bg-card/50 p-4 overflow-y-auto">
            <h2 className="text-lg font-semibold mb-6">Chat Details</h2>

            <div className="space-y-6">
                <div className="space-y-2">
                    <Label>Theme</Label>
                    <div className="grid grid-cols-2 gap-2">
                        {themes.map((theme) => (
                            <Button
                                key={theme.id}
                                variant={currentTheme?.id === theme.id ? "default" : "outline"}
                                className={`h-16 rounded-2xl transition-all duration-200 hover:scale-105 relative overflow-hidden ${currentTheme?.id === theme.id
                                    ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                                    : "hover:bg-secondary"
                                    }`}
                                onClick={() => setTheme(theme.id)}
                            >
                                <div className={`absolute inset-0 opacity-50 ${theme.background}`} />
                                <span className="relative z-10">{theme.name}</span>
                            </Button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                    <Label>Nicknames</Label>
                    <div className="space-y-2 p-3 bg-secondary rounded-2xl">
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">You</span>
                            <span className="font-semibold">{currentUser?.display_name}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Contact</span>
                            <span className="font-semibold">{otherUser?.display_name}</span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="nickname">Custom Nickname</Label>
                        <Input
                            id="nickname"
                            value={customNickname}
                            onChange={(e) => setCustomNickname(e.target.value)}
                            placeholder={`Nickname for ${otherUser?.display_name}`}
                        />
                    </div>
                </div>

                <Button onClick={handleSave} className="w-full">
                    Save Settings
                </Button>
            </div>

        </div>
    );
};

export default ChatSidebar;

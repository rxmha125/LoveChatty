import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { themes, Theme } from "@/config/themes";

interface ThemeContextType {
    currentTheme: Theme;
    setTheme: (themeId: string) => Promise<void>;
    isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
    // Initialize with a safe default to prevent undefined state
    const [currentTheme, setCurrentTheme] = useState<Theme>(themes[0] || {
        id: "default",
        name: "Default",
        background: "bg-background",
        bubbleOwn: "bg-primary text-primary-foreground",
        bubbleOther: "bg-card text-card-foreground border border-border",
        accent: "#000000"
    });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadTheme = async () => {
            try {
                const userStr = localStorage.getItem("currentUser");
                if (!userStr) {
                    setIsLoading(false);
                    return;
                }

                const user = JSON.parse(userStr);
                const { data } = await supabase
                    .from("chat_settings")
                    .select("theme")
                    .eq("user_id", user.id)
                    .single();

                if (data && data.theme) {
                    const foundTheme = themes.find((t) => t.id === data.theme);
                    if (foundTheme) {
                        setCurrentTheme(foundTheme);
                    }
                }
            } catch (error) {
                console.error("Error loading theme:", error);
                // Keep the default theme if loading fails
            } finally {
                setIsLoading(false);
            }
        };

        loadTheme();
    }, []);

    // Preload theme images
    useEffect(() => {
        try {
            if (Array.isArray(themes)) {
                themes.forEach((theme) => {
                    if (theme.background) {
                        const match = theme.background.match(/url\(['"]?([^'"]+)['"]?\)/);
                        if (match && match[1]) {
                            const img = new Image();
                            img.src = match[1];
                        }
                    }
                });
            }
        } catch (e) {
            console.error("Error preloading images:", e);
        }
    }, []);

    const setTheme = async (themeId: string) => {
        const newTheme = themes.find((t) => t.id === themeId);
        if (!newTheme) return;

        // Optimistic update
        setCurrentTheme(newTheme);

        try {
            const userStr = localStorage.getItem("currentUser");
            if (userStr) {
                const user = JSON.parse(userStr);
                await supabase.from("chat_settings").upsert({
                    user_id: user.id,
                    theme: themeId,
                });
            }
        } catch (error) {
            console.error("Error saving theme:", error);
        }
    };

    return (
        <ThemeContext.Provider value={{ currentTheme, setTheme, isLoading }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }
    return context;
};

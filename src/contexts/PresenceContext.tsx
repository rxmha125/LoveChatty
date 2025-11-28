import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

interface PresenceContextType {
    onlineUserIds: Set<string>;
}

const PresenceContext = createContext<PresenceContextType | undefined>(undefined);

export const PresenceProvider = ({ children }: { children: ReactNode }) => {
    const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        let channel: any = null;

        const connectPresence = () => {
            const userStr = localStorage.getItem("currentUser");
            const userId = userStr ? JSON.parse(userStr).id : null;

            if (!userId) {
                console.log("PresenceContext: No user logged in");
                setOnlineUserIds(new Set());
                return;
            }

            console.log("PresenceContext: Connecting presence for user:", userId);

            channel = supabase.channel("global_presence", {
                config: {
                    presence: {
                        key: userId,
                    },
                },
            });

            channel
                .on("presence", { event: "sync" }, () => {
                    const newState = channel.presenceState();
                    const onlineIds = new Set(Object.keys(newState));
                    console.log("PresenceContext: Presence sync, online users:", Array.from(onlineIds));
                    setOnlineUserIds(onlineIds);
                })
                .on("presence", { event: "join" }, ({ key }: { key: string }) => {
                    console.log("PresenceContext: User joined:", key);
                    setOnlineUserIds((prev) => {
                        const newSet = new Set(prev);
                        newSet.add(key);
                        return newSet;
                    });
                })
                .on("presence", { event: "leave" }, ({ key }: { key: string }) => {
                    console.log("PresenceContext: User left:", key);
                    setOnlineUserIds((prev) => {
                        const newSet = new Set(prev);
                        newSet.delete(key);
                        return newSet;
                    });
                })
                .subscribe(async (status: string) => {
                    if (status === "SUBSCRIBED") {
                        console.log("PresenceContext: Channel subscribed, tracking presence");
                        await channel.track({
                            online_at: new Date().toISOString(),
                            user_id: userId,
                        });
                    }
                });
        };

        connectPresence();

        const handleAuthChange = () => {
            console.log("PresenceContext: Auth change detected");
            if (channel) {
                channel.unsubscribe();
            }
            connectPresence();
        };

        window.addEventListener("auth-change", handleAuthChange);

        return () => {
            window.removeEventListener("auth-change", handleAuthChange);
            if (channel) {
                console.log("PresenceContext: Cleaning up channel");
                channel.unsubscribe();
            }
        };
    }, []);

    return (
        <PresenceContext.Provider value={{ onlineUserIds }}>
            {children}
        </PresenceContext.Provider>
    );
};

export const usePresence = () => {
    const context = useContext(PresenceContext);
    if (context === undefined) {
        throw new Error("usePresence must be used within a PresenceProvider");
    }
    return context;
};

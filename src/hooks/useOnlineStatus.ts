import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useOnlineStatus = () => {
    useEffect(() => {
        const updateStatus = async (status: boolean) => {
            const userStr = localStorage.getItem("currentUser");
            if (!userStr) return;

            try {
                const user = JSON.parse(userStr);
                await supabase
                    .from("profiles")
                    .update({
                        online_status: status,
                        last_seen: new Date().toISOString()
                    })
                    .eq("id", user.id);
            } catch (error) {
                console.error("Error updating status:", error);
            }
        };

        // Set online on mount
        updateStatus(true);

        // Handle window close/refresh
        const handleBeforeUnload = () => {
            // We use navigator.sendBeacon or synchronous XHR for reliability on page unload
            // But Supabase JS client might not support synchronous requests easily.
            // For now, we try best effort with the standard update.
            // Note: For 100% reliability on tab close, Supabase Realtime Presence is better,
            // but sticking to the current database-driven approach as requested.
            updateStatus(false);
        };

        window.addEventListener("beforeunload", handleBeforeUnload);

        // Set offline on unmount
        return () => {
            window.removeEventListener("beforeunload", handleBeforeUnload);
            updateStatus(false);
        };
    }, []);
};

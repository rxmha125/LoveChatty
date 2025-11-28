import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { MessageCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { usePresence } from "@/contexts/PresenceContext";

interface Profile {
    id: string;
    username: string;
    display_name: string;
    online_status: boolean;
    last_seen: string;
}

const ContactList = () => {
    const [contacts, setContacts] = useState<Profile[]>([]);
    const navigate = useNavigate();
    const { userId } = useParams();
    const [currentUser, setCurrentUser] = useState<Profile | null>(null);
    const { onlineUserIds } = usePresence();

    useEffect(() => {
        const userStr = localStorage.getItem("currentUser");
        if (userStr) {
            const user = JSON.parse(userStr);
            setCurrentUser(user);
            loadContacts(user.id);
        }

        // We can keep the subscription for profile updates (like name changes)
        // but online_status will be handled by PresenceContext
        const channel = supabase
            .channel("contact-list-changes")
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "profiles",
                },
                (payload) => {
                    setContacts((prev) =>
                        prev.map((contact) =>
                            contact.id === payload.new.id ? (payload.new as Profile) : contact
                        )
                    );
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const loadContacts = async (currentUserId: string) => {
        const { data } = await supabase
            .from("profiles")
            .select("*")
            .neq("id", currentUserId);

        if (data) {
            setContacts(data as Profile[]);
        }
    };

    return (
        <div className="flex flex-col h-full border-r border-border bg-card/50">
            <div className="p-4 border-b border-border">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Search contacts..."
                        className="pl-10 bg-secondary border-0"
                    />
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {contacts.map((contact) => {
                    const isOnline = onlineUserIds.has(contact.id);
                    return (
                        <div
                            key={contact.id}
                            onClick={() => navigate(`/chat/${contact.id}`)}
                            className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-all duration-200 ${userId === contact.id
                                ? "bg-primary/10 border-primary/20 shadow-sm"
                                : "hover:bg-secondary/50 border-transparent hover:scale-[1.02] active:scale-[0.98]"
                                } border`}
                        >
                            <div className="relative">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-semibold">
                                    {contact.display_name[0]}
                                </div>
                                {isOnline && (
                                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-card"></div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="font-medium text-foreground truncate">
                                    {contact.display_name}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {isOnline ? "Online" : "Offline"}
                                </div>
                            </div>
                            {userId === contact.id && (
                                <MessageCircle className="w-4 h-4 text-primary" />
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default ContactList;

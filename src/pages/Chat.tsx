import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Paperclip, Send, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import MessageBubble from "@/components/chat/MessageBubble";
import AttachmentMenu from "@/components/chat/AttachmentMenu";
import ChatSettings from "@/components/chat/ChatSettings";
import ContactList from "@/components/chat/ContactList";
import ChatSidebar from "@/components/chat/ChatSidebar";
import ImageViewer from "@/components/chat/ImageViewer";
import { usePresence } from "@/contexts/PresenceContext";

interface Profile {
  id: string;
  display_name: string;
  online_status: boolean;
}

interface Message {
  id: string;
  content: string;
  sender_id: string;
  receiver_id: string;
  created_at: string;
  read_at: string | null;
  status: string;
  file_url: string | null;
  file_type: string | null;
  reply_to_id: string | null;
}

import { themes, Theme } from "@/config/themes";
import { useTheme } from "@/contexts/ThemeContext";

const Chat = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [otherUser, setOtherUser] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [viewingImageId, setViewingImageId] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);

  const { currentTheme } = useTheme();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { onlineUserIds } = usePresence();
  const isOtherUserOnline = otherUser ? onlineUserIds.has(otherUser.id) : false;

  useEffect(() => {
    const userStr = localStorage.getItem("currentUser");
    if (!userStr) {
      navigate("/login");
      return;
    }

    let user;
    try {
      user = JSON.parse(userStr);
      setCurrentUser(user);
      loadOtherUser();
      loadMessages(user.id);
    } catch (e) {
      console.error("Error parsing user data:", e);
      navigate("/login");
      return;
    }
    // Theme is now handled by ThemeContext

    // Subscribe to new messages - listen for ALL events to catch status updates
    const channel = supabase
      .channel("messages-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          console.log("Message change detected:", payload);
          loadMessages(user.id);
        }
      )
      .subscribe();

    // Subscribe to online status
    const profileChannel = supabase
      .channel("profile-status")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${userId}`,
        },
        (payload) => {
          setOtherUser(payload.new as Profile);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(profileChannel);
    };
  }, [userId, navigate]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadOtherUser = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (data) {
      setOtherUser(data as Profile);
    }
  };



  const loadMessages = async (currentUserId: string) => {
    console.log("Loading messages for user:", currentUserId);
    const { data } = await supabase
      .from("messages")
      .select("*")
      .or(
        `and(sender_id.eq.${currentUserId},receiver_id.eq.${userId}),and(sender_id.eq.${userId},receiver_id.eq.${currentUserId})`
      )
      .order("created_at", { ascending: true });

    if (data) {
      console.log("Loaded messages count:", data.length);

      // Set messages IMMEDIATELY so UI updates
      setMessages(data as Message[]);

      // Mark unread messages as read in background
      const unreadMessages = data.filter(
        (msg: Message) => msg.receiver_id === currentUserId && !msg.read_at
      );

      if (unreadMessages.length > 0) {
        console.log("Marking messages as read:", unreadMessages.length);

        const { error } = await supabase
          .from("messages")
          .update({ read_at: new Date().toISOString(), status: "read" })
          .in(
            "id",
            unreadMessages.map((msg: Message) => msg.id)
          );

        if (error) {
          console.error("Error marking messages as read:", error);
        } else {
          console.log("Successfully marked messages as read");
          // The realtime subscription will automatically trigger a reload
        }
      }
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentUser || !userId) return;

    const tempId = Date.now().toString();
    const optimisticMessage: Message = {
      id: tempId,
      content: newMessage,
      sender_id: currentUser.id,
      receiver_id: userId,
      created_at: new Date().toISOString(),
      read_at: null,
      status: "sending",
      file_url: null,
      file_type: null,
      reply_to_id: replyTo?.id || null,
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setNewMessage("");
    setReplyTo(null);

    const { error } = await supabase.from("messages").insert({
      content: newMessage,
      sender_id: currentUser.id,
      receiver_id: userId,
      status: "sent",
      reply_to_id: replyTo?.id || null,
    });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    const { error } = await supabase
      .from("messages")
      .update({ content: "This message was removed", status: "deleted" })
      .eq("id", messageId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete message",
        variant: "destructive",
      });
    }
  };

  const handleFileUpload = async (file: File, type: string) => {
    if (!currentUser || !userId) return;

    const fileExt = file.name.split(".").pop();
    const fileName = `${currentUser.id}-${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("chat-files")
      .upload(filePath, file);

    if (uploadError) {
      toast({
        title: "Error",
        description: "Failed to upload file",
        variant: "destructive",
      });
      return;
    }

    const { data } = supabase.storage.from("chat-files").getPublicUrl(filePath);

    await supabase.from("messages").insert({
      content: "",
      sender_id: currentUser.id,
      receiver_id: userId,
      file_url: data.publicUrl,
      file_type: type,
      status: "sent",

    });

    setShowAttachmentMenu(false);
  };

  return (
    <div className="h-[100dvh] overflow-hidden bg-background flex md:p-4 md:gap-4">
      {/* Left Sidebar - Contact List (Desktop) */}
      <div className="hidden md:flex w-1/4 min-w-[250px] max-w-sm flex-col bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <ContactList />
      </div>

      {/* Main Chat Area */}
      <div className={`flex-1 flex flex-col min-w-0 md:border md:border-border md:rounded-2xl overflow-hidden shadow-sm ${currentTheme?.background || "bg-background"}`}>
        {/* Header */}
        <div className="h-16 bg-black/20 backdrop-blur-md border-b border-white/10 flex items-center px-4 gap-3 z-10">
          <button
            onClick={() => navigate("/dashboard")}
            className="md:hidden p-2 rounded-md hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>

          <div className="flex items-center gap-3 flex-1">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-semibold">
                {otherUser?.display_name[0]}
              </div>
              {isOtherUserOnline && (
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-transparent"></div>
              )}
            </div>
            <div>
              <h2 className="font-semibold text-foreground">{otherUser?.display_name}</h2>
              <p className="text-xs text-muted-foreground">
                {isOtherUserOnline ? "Online" : "Offline"}
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowSettings(true)}
            className="md:hidden p-2 rounded-md hover:bg-white/10 transition-colors"
          >
            <Settings2 className="w-5 h-5 text-foreground" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-auto p-4 space-y-3">
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isOwn={message.sender_id === currentUser?.id}
              onReply={() => setReplyTo(message)}
              onDelete={handleDeleteMessage}
              replyToMessage={
                message.reply_to_id
                  ? messages.find((m) => m.id === message.reply_to_id)
                  : undefined
              }
              onImageClick={(id) => setViewingImageId(id)}
              theme={currentTheme}
            />
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="bg-transparent p-4">
          {replyTo && (
            <div className="mb-2 p-2 bg-secondary rounded-lg flex items-center justify-between">
              <div className="text-sm">
                <span className="text-muted-foreground">Replying to: </span>
                <span className="text-foreground">{replyTo.content}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setReplyTo(null)}
                className="h-6 px-2"
              >
                Cancel
              </Button>
            </div>
          )}
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <AttachmentMenu
              open={showAttachmentMenu}
              onOpenChange={setShowAttachmentMenu}
              onFileSelect={handleFileUpload}
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0"
              >
                <Paperclip className="w-5 h-5 text-foreground" />
              </Button>
            </AttachmentMenu>

            <div className="flex-1 flex items-center bg-secondary rounded-2xl px-4 py-3">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <Button
              type="submit"
              size="icon"
              className="shrink-0 bg-primary hover:bg-primary/90"
              disabled={!newMessage.trim()}
            >
              <Send className="w-5 h-5 text-primary-foreground" />
            </Button>
          </form>
        </div>
      </div>

      {/* Right Sidebar - Settings (Desktop) */}
      <div className="hidden md:block w-80 bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <ChatSidebar currentUser={currentUser} otherUser={otherUser} />
      </div>

      {/* Modals (Mobile Only) */}
      <ChatSettings
        open={showSettings}
        onClose={() => setShowSettings(false)}
        currentUser={currentUser}
        otherUser={otherUser}
      />

      <ImageViewer
        isOpen={!!viewingImageId}
        onClose={() => setViewingImageId(null)}
        currentImageId={viewingImageId || ""}
        images={messages
          .filter((m) => m.file_url && m.file_type === "image")
          .map((m) => ({
            id: m.id,
            file_url: m.file_url!,
            content: m.content || "",
          }))}
        onSelectImage={setViewingImageId}
      />
    </div>
  );
};

export default Chat;

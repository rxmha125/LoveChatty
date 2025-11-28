import { format } from "date-fns";
import { Check, CheckCheck, Reply, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Theme } from "@/config/themes";

interface MessageBubbleProps {
  message: {
    id: string;
    content: string;
    created_at: string;
    status: string;
    read_at: string | null;
    file_url: string | null;
    file_type: string | null;
    sender_id: string;
  };
  isOwn: boolean;
  onReply?: () => void;
  onDelete?: (messageId: string) => void;
  onImageClick?: (messageId: string) => void;
  replyToMessage?: {
    content: string;
    sender_id: string;
  };
  theme?: Theme;
}

const MessageBubble = ({ message, isOwn, onReply, onDelete, replyToMessage, onImageClick, theme }: MessageBubbleProps) => {
  const [showActions, setShowActions] = useState(false);
  const isDeleted = message.status === "deleted";

  return (
    <div
      className={cn(
        "flex animate-slide-up group",
        isOwn ? "justify-end" : "justify-start"
      )}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="relative max-w-[70%]">
        <div
          className={cn(
            "space-y-2 shadow-sm transition-colors duration-300",
            !message.content && message.file_url ? "p-0 bg-transparent shadow-none" : "px-4 py-3",
            // Shape logic: "Widget" style - More pronounced
            isOwn ? "rounded-[22px] rounded-tr-[2px]" : "rounded-[22px] rounded-tl-[2px]",
            // Color logic: Use theme or fallback
            isOwn
              ? (!message.content && message.file_url ? "" : (theme?.bubbleOwn || "bg-primary text-primary-foreground"))
              : (!message.content && message.file_url ? "" : (theme?.bubbleOther || "bg-card text-card-foreground border border-border"))
          )}
        >
          {replyToMessage && (
            <div className="text-xs opacity-70 pb-2 border-b border-current/20">
              <Reply className="w-3 h-3 inline mr-1" />
              <span className="italic">{replyToMessage.content}</span>
            </div>
          )}

          {message.file_url && !isDeleted && (
            <div className={cn(message.content && "mb-2", "relative")}>
              {message.file_type === "image" ? (
                <>
                  <img
                    src={message.file_url}
                    alt="Shared"
                    onClick={() => onImageClick?.(message.id)}
                    className={cn(
                      "max-w-full h-auto shadow-md cursor-pointer hover:opacity-95 transition-opacity",
                      !message.content ? (isOwn ? "rounded-2xl rounded-tr-sm" : "rounded-2xl rounded-tl-sm") : "rounded-xl"
                    )}
                  />
                  {!message.content && !isDeleted && (
                    <div className="absolute bottom-2 right-2 px-2 py-1 rounded-full bg-black/40 backdrop-blur-sm flex items-center gap-1">
                      <span className="text-[10px] text-white/90">
                        {format(new Date(message.created_at), "HH:mm")}
                      </span>
                      {isOwn && (
                        <>
                          {message.status === "sending" && (
                            <div className="w-2.5 h-2.5 border-2 border-white/90 border-t-transparent rounded-full animate-spin" />
                          )}
                          {message.status === "sent" && <Check className="w-3 h-3 text-white/90" />}
                          {message.status === "delivered" && (
                            <CheckCheck className="w-3 h-3 text-white/90" />
                          )}
                          {message.read_at && <CheckCheck className="w-3 h-3 text-blue-400" />}
                        </>
                      )}
                    </div>
                  )}
                </>
              ) : message.file_type === "video" ? (
                <video
                  src={message.file_url}
                  controls
                  className={cn(
                    "max-w-full shadow-md",
                    !message.content ? (isOwn ? "rounded-2xl rounded-tr-sm" : "rounded-2xl rounded-tl-sm") : "rounded-xl"
                  )}
                />
              ) : null}
            </div>
          )}

          {message.content && (
            <p className={cn("break-words text-sm inline-block", isDeleted && "italic opacity-60")}>
              {message.content}
              {isOwn && !isDeleted && (
                <span className="inline-flex ml-1 align-bottom translate-y-[2px]">
                  {message.status === "sending" && (
                    <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  )}
                  {message.status === "sent" && <Check className="w-3.5 h-3.5 opacity-70" />}
                  {message.status === "delivered" && (
                    <CheckCheck className="w-3.5 h-3.5 opacity-70" />
                  )}
                  {message.read_at && <CheckCheck className="w-3.5 h-3.5 text-blue-400" />}
                </span>
              )}
            </p>
          )}
        </div>

        {showActions && !isDeleted && (
          <div className={cn(
            "absolute top-1/2 -translate-y-1/2 flex gap-1 items-center",
            isOwn ? "right-full mr-2" : "left-full ml-2"
          )}>
            {onReply && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 bg-card hover:bg-secondary border border-border shadow-md"
                onClick={onReply}
              >
                <Reply className="w-4 h-4 text-foreground" />
              </Button>
            )}
            {isOwn && onDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 bg-card hover:bg-destructive/10 border border-border shadow-md"
                onClick={() => onDelete(message.id)}
              >
                <Trash2 className="w-4 h-4 text-destructive" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;

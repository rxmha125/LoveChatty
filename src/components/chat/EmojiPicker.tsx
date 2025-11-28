import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface EmojiPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (emoji: string) => void;
}

const emojis = [
  "😊", "😂", "❤️", "😍", "🥰", "😘", "💕", "💖",
  "😁", "😎", "🤗", "🤩", "😇", "🥳", "😋", "😜",
  "🤔", "😴", "😪", "🤤", "🥹", "🥺", "😢", "😭"
];

const EmojiPicker = ({ open, onClose, onSelect }: EmojiPickerProps) => {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card max-w-sm">
        <DialogHeader>
          <DialogTitle>Select Emoji</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-8 gap-2 py-4">
          {emojis.map((emoji) => (
            <Button
              key={emoji}
              variant="ghost"
              className="h-12 text-2xl hover:bg-primary/10"
              onClick={() => onSelect(emoji)}
            >
              {emoji}
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EmojiPicker;

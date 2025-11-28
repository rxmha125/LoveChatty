export interface Theme {
    id: string;
    name: string;
    background: string; // CSS background property (gradient or color)
    bubbleOwn: string; // Tailwind classes for own message bubble
    bubbleOther: string; // Tailwind classes for other message bubble
    accent: string; // Hex color for UI accents (optional)
}

export const themes: Theme[] = [
    {
        id: "default",
        name: "Default",
        background: "bg-background",
        bubbleOwn: "bg-primary text-primary-foreground",
        bubbleOther: "bg-card text-card-foreground border border-border",
        accent: "hsl(var(--primary))",
    },
    {
        id: "love",
        name: "Love",
        background: "bg-[url('/themes/love_dark.png')] bg-cover bg-center bg-no-repeat bg-fixed",
        bubbleOwn: "bg-pink-600 text-white shadow-md shadow-pink-900/30",
        bubbleOther: "bg-black/60 text-pink-100 backdrop-blur-md border border-pink-500/20",
        accent: "#db2777",
    },
    {
        id: "forest",
        name: "Forest",
        background: "bg-[url('/themes/forest.png')] bg-cover bg-center bg-no-repeat bg-fixed",
        bubbleOwn: "bg-emerald-700 text-emerald-50 shadow-md shadow-emerald-900/40",
        bubbleOther: "bg-black/40 text-emerald-100 backdrop-blur-md border border-emerald-800/30",
        accent: "#059669",
    },
    {
        id: "midnight",
        name: "Midnight",
        background: "bg-[url('/themes/midnight.png')] bg-cover bg-center bg-no-repeat bg-fixed",
        bubbleOwn: "bg-indigo-600 text-indigo-50 shadow-md shadow-indigo-900/40",
        bubbleOther: "bg-slate-900/60 text-slate-200 backdrop-blur-md border border-slate-700/50",
        accent: "#4f46e5",
    },
];

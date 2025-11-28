import { X, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useRef } from "react";

interface ImageViewerProps {
    isOpen: boolean;
    onClose: () => void;
    currentImageId: string;
    images: {
        id: string;
        file_url: string;
        content: string;
    }[];
    onSelectImage: (id: string) => void;
}

const ImageViewer = ({
    isOpen,
    onClose,
    currentImageId,
    images,
    onSelectImage,
}: ImageViewerProps) => {
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const currentIndex = images.findIndex((img) => img.id === currentImageId);
    const currentImage = images[currentIndex];
    const hasNext = currentIndex < images.length - 1;
    const hasPrev = currentIndex > 0;

    const handleNext = () => {
        if (hasNext) onSelectImage(images[currentIndex + 1].id);
    };

    const handlePrev = () => {
        if (hasPrev) onSelectImage(images[currentIndex - 1].id);
    };

    const handleDownload = async () => {
        if (!currentImage) return;
        try {
            const response = await fetch(currentImage.file_url);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            const ext = currentImage.file_url.split(".").pop()?.split("?")[0] || "png";
            link.download = `image-${currentImage.id}.${ext}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error("Download failed:", error);
        }
    };

    useEffect(() => {
        if (isOpen && currentImageId && scrollContainerRef.current) {
            const selectedThumbnail = document.getElementById(`thumb-${currentImageId}`);
            if (selectedThumbnail) {
                selectedThumbnail.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                    inline: "center",
                });
            }
        }
    }, [isOpen, currentImageId]);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            if (e.key === "ArrowRight") handleNext();
            if (e.key === "ArrowLeft") handlePrev();
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose, hasNext, hasPrev, currentIndex, images, onSelectImage]);

    if (!isOpen || !currentImage) return null;

    return (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col animate-in fade-in duration-200">
            {/* Header / Actions */}
            <div className="absolute top-4 left-4 z-50">
                <Button
                    variant="ghost"
                    size="icon"
                    className="text-white/70 hover:text-white hover:bg-white/10 rounded-full w-10 h-10"
                    onClick={handleDownload}
                >
                    <Download className="w-6 h-6" />
                </Button>
            </div>

            <div className="absolute top-4 right-4 z-50">
                <Button
                    variant="ghost"
                    size="icon"
                    className="text-white/70 hover:text-white hover:bg-white/10 rounded-full w-10 h-10"
                    onClick={onClose}
                >
                    <X className="w-6 h-6" />
                </Button>
            </div>

            {/* Main Image Area */}
            <div className="flex-1 flex items-center justify-center relative p-4">
                {hasPrev && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="absolute left-4 text-white/50 hover:text-white hover:bg-white/10 rounded-full w-12 h-12 hidden md:flex"
                        onClick={handlePrev}
                    >
                        <ChevronLeft className="w-8 h-8" />
                    </Button>
                )}

                <img
                    src={currentImage.file_url}
                    alt="Full screen view"
                    className="max-h-[80vh] max-w-full object-contain animate-in zoom-in-95 duration-200"
                />

                {hasNext && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="absolute right-4 text-white/50 hover:text-white hover:bg-white/10 rounded-full w-12 h-12 hidden md:flex"
                        onClick={handleNext}
                    >
                        <ChevronRight className="w-8 h-8" />
                    </Button>
                )}
            </div>

            {/* Thumbnail Strip */}
            <div className="h-24 bg-black/80 backdrop-blur-md border-t border-white/10 flex items-center justify-center z-50">
                <div
                    ref={scrollContainerRef}
                    className="flex gap-3 overflow-x-auto max-w-full px-4 scrollbar-hide items-center"
                    style={{ scrollBehavior: "smooth" }}
                >
                    {images.map((img) => (
                        <button
                            key={img.id}
                            id={`thumb-${img.id}`}
                            onClick={() => onSelectImage(img.id)}
                            className={`relative flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden transition-all duration-200 border-2 ${img.id === currentImageId
                                ? "border-primary scale-110 opacity-100 shadow-lg shadow-primary/20"
                                : "border-transparent opacity-50 hover:opacity-80 hover:scale-105"
                                }`}
                        >
                            <img
                                src={img.file_url}
                                alt="Thumbnail"
                                className="w-full h-full object-cover"
                            />
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ImageViewer;

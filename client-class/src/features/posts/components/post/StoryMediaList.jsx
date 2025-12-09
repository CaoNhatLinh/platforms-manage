import React from 'react';
import { GripVertical, Pencil, Link2, Trash2, Film } from 'lucide-react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
const SortableMediaItem = ({ id, file, index, onRemove, onEdit }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id });
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };
    const isVideo = file.type?.startsWith('video') || file.resource_type === 'video';
    const src = file.url || (file instanceof File ? URL.createObjectURL(file) : file);
    const width = file.width || 'Unknown';
    const height = file.height || 'Unknown';
    const dimensions = width !== 'Unknown' && height !== 'Unknown'
        ? `${width} × ${height}`
        : 'Unknown size';
    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-colors ${isDragging ? 'shadow-lg z-10' : ''
                }`}
        >
            <button
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600 p-1"
            >
                <GripVertical size={18} />
            </button>
            <div className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 relative">
                {isVideo ? (
                    <>
                        <video src={src} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <Film size={16} className="text-white" />
                        </div>
                    </>
                ) : (
                    <img src={src} alt={`Media ${index + 1}`} className="w-full h-full object-cover" />
                )}
            </div>
            <div className="flex-1 min-w-0">
                <span className="text-sm text-slate-700 font-medium">{dimensions}</span>
            </div>
            <div className="flex items-center gap-2">
                <button
                    onClick={() => onEdit?.(index)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
                >
                    <Pencil size={14} />
                    <span>Edit</span>
                </button>
                <button className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors">
                    <Link2 size={14} />
                    <span>Add link</span>
                </button>
                <button
                    onClick={() => onRemove(index)}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                    <Trash2 size={16} />
                </button>
            </div>
        </div>
    );
};
class StoryMediaList extends React.Component {
    constructor(props) {
        super(props);
        this.sensors = null;
    }
    handleDragEnd = (event) => {
        const { active, over } = event;
        if (active.id !== over?.id) {
            const { media, setMedia } = this.props;
            const oldIndex = media.findIndex((item) => item.id === active.id);
            const newIndex = media.findIndex((item) => item.id === over.id);
            if (oldIndex !== -1 && newIndex !== -1) {
                const newMedia = arrayMove(media, oldIndex, newIndex);
                setMedia(newMedia);
            }
        }
    };
    render() {
        const { media = [], onRemoveMedia, onEditMedia, isUploading } = this.props;
        if (!media || (media.length === 0 && !isUploading)) {
            return null;
        }
        
        const validMedia = media.filter(m => m && m.id);
        const mediaIds = validMedia.map(m => m.id);

        return (
            <div className="flex flex-col gap-2">
                <div className="px-1">
                    <h4 className="text-sm font-semibold text-slate-800">Media</h4>
                    <p className="text-xs text-slate-500">You can upload up to 10 images and videos.</p>
                </div>
                <StoryMediaListDndWrapper
                    mediaIds={mediaIds}
                    media={validMedia}
                    onDragEnd={this.handleDragEnd}
                    onRemove={onRemoveMedia}
                    onEdit={onEditMedia}
                />
                {isUploading && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600"></div>
                        <span className="text-sm text-slate-600">Uploading...</span>
                    </div>
                )}
            </div>
        );
    }
}
const StoryMediaListDndWrapper = ({ mediaIds, media, onDragEnd, onRemove, onEdit }) => {
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );
    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
        >
            <SortableContext items={mediaIds} strategy={verticalListSortingStrategy}>
                <div className="flex flex-col gap-2">
                    {media.map((file, index) => (
                        <SortableMediaItem
                            key={file.id}
                            id={file.id}
                            file={file}
                            index={index}
                            onRemove={onRemove}
                            onEdit={onEdit}
                        />
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    );
};
export default StoryMediaList;
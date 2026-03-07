import { logError } from './logger';

const handleFolderTreeDrop = async (sourceId, targetId, action, service) => {
    if (sourceId === targetId) return;

    try {
        if (action === 'nest') {
            await service.moveFolder(sourceId, targetId);
        } else {
            throw new Error('Reordering logic requires component-level handling');
        }
        return true;
    } catch (error) {
        logError('handleFolderTreeDrop', error);
        return false;
    }
};

export { handleFolderTreeDrop };

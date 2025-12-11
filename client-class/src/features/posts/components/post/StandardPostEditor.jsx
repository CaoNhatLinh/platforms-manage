import React from 'react';
import BaseEditor from './BaseEditor';
import GoogleOptions from './GoogleOptions';
import LinkInput from './LinkInput';
import PlatformWarnings from './PlatformWarnings';
import { PLATFORM_TABS } from '@/common/constants/platforms';
import PlatformTabs from './PlatformTabs';
class StandardPostEditor extends React.Component {
    render() {
        const {
            postText,
            setPostText,
            link,
            setLink,
            media,
            setMedia,
            activeTab,
            onTabChange,
            isUploading,
            onUploadStatusChange,
            isEditMode,
            lockedPlatform,
            topicType,
            setTopicType,
            cta,
            setCta,
            event,
            setEvent,
            offer,
            setOffer
        } = this.props;
        return (
            <div className="flex-1 flex flex-col bg-white h-full overflow-hidden relative">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50/50">
                    <PlatformTabs
                        tabs={PLATFORM_TABS}
                        activeTab={activeTab}
                        onTabChange={onTabChange}
                        isEditMode={isEditMode}
                        lockedPlatform={lockedPlatform}
                    />
                </div>
                <BaseEditor
                    postText={postText}
                    setPostText={setPostText}
                    media={media}
                    setMedia={setMedia}
                    activeTab={activeTab}
                    isUploading={isUploading}
                    onUploadStatusChange={onUploadStatusChange}
                    placeholder={activeTab === 'instagram' ? "Write a caption..." : "What's on your mind?"}
                >
                    {activeTab === 'google' && (
                        <GoogleOptions
                            topicType={topicType}
                            setTopicType={setTopicType}
                            cta={cta}
                            setCta={setCta}
                            event={event}
                            setEvent={setEvent}
                            offer={offer}
                            setOffer={setOffer}
                        />
                    )}
                    <LinkInput
                        activeTab={activeTab}
                        link={link}
                        setLink={setLink}
                        hasMedia={media.length > 0}
                    />
                    <PlatformWarnings
                        activeTab={activeTab}
                        media={media}
                        isReel={false}
                        isStory={false}
                    />
                </BaseEditor>
            </div>
        );
    }
}
export default StandardPostEditor;
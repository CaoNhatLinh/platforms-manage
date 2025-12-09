import React from 'react';
import StandardPostEditor from './StandardPostEditor';
import ReelEditor from '../reel/ReelEditor';
import StoryEditor from './StoryEditor';

class PostEditor extends React.Component {
    constructor(props) {
        super(props);
        // Ref cho ReelEditor để parent có thể gọi handleBulkPublish
        this.reelEditorRef = React.createRef();
    }

    // Expose handleBulkPublish để parent (Composer) có thể gọi
    handleBulkPublish = () => {
        if (this.reelEditorRef.current?.handleBulkPublish) {
            this.reelEditorRef.current.handleBulkPublish();
        }
    };

    render() {
        const { isStory, isReel, ...props } = this.props;

        if (isStory) {
            return <StoryEditor {...props} isStory={isStory} />;
        }
        if (isReel) {
            return <ReelEditor ref={this.reelEditorRef} {...props} isReel={isReel} />;
        }
        return <StandardPostEditor {...props} />;
    }
}

export default PostEditor;

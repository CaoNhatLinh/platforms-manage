import React, { Component } from 'react';
import {
    Bold, Italic, Underline, Strikethrough,
    List, ListOrdered, Link as LinkIcon, Unlink
} from 'lucide-react';
import './RichTextEditor.scss';
class RichTextEditor extends Component {
    constructor(props) {
        super(props);
        this.state = {
            html: props.initialValue || '',
            activeFormats: new Set(),
            showLinkInput: false,
            linkUrl: '',
            selectedText: '',
            selectionRange: null
        };
        this.editorRef = React.createRef();
    }
    componentDidMount() {
        document.addEventListener('selectionchange', this.handleSelectionChange);
        if (this.props.initialValue && this.editorRef.current) {
            this.editorRef.current.innerHTML = this.props.initialValue;
        }
    }
    componentWillUnmount() {
        document.removeEventListener('selectionchange', this.handleSelectionChange);
    }
    componentDidUpdate(prevProps) {
        if (prevProps.initialValue !== this.props.initialValue) {
            if (this.editorRef.current && this.editorRef.current.innerHTML !== this.props.initialValue) {
                this.editorRef.current.innerHTML = this.props.initialValue || '';
            }
        }
    }
    handleSelectionChange = () => {
        if (!this.editorRef.current) return;

        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;

        const range = selection.getRangeAt(0);

        if (!this.editorRef.current.contains(range.commonAncestorContainer)) {
            return;
        }

        const selectedText = selection.toString();

        this.setState({
            selectedText,
            selectionRange: selectedText ? range.cloneRange() : null
        });

        this.updateFormatState();

        if (this.props.onSelectionChange) {
            this.props.onSelectionChange(selectedText, range);
        }
    };
    updateFormatState = () => {
        if (!this.editorRef.current) return;
        const formats = new Set();
        if (document.queryCommandState('bold')) formats.add('bold');
        if (document.queryCommandState('italic')) formats.add('italic');
        if (document.queryCommandState('underline')) formats.add('underline');
        if (document.queryCommandState('strikeThrough')) formats.add('strikethrough');
        if (document.queryCommandState('insertUnorderedList')) formats.add('unorderedList');
        if (document.queryCommandState('insertOrderedList')) formats.add('orderedList');
        this.setState({ activeFormats: formats });
    };
    execCommand = (command, value = null) => {
        document.execCommand(command, false, value);
        this.editorRef.current.focus();
        this.updateFormatState();
        this.handleInput();
    };
    handleInput = () => {
        if (this.editorRef.current) {
            const html = this.editorRef.current.innerHTML;
            const plainText = this.editorRef.current.innerText;
            this.setState({ html });
            if (this.props.onChange) {
                this.props.onChange(html, plainText);
            }
        }
    };
    handleKeyDown = (e) => {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key.toLowerCase()) {
                case 'b':
                    e.preventDefault();
                    this.execCommand('bold');
                    break;
                case 'i':
                    e.preventDefault();
                    this.execCommand('italic');
                    break;
                case 'u':
                    e.preventDefault();
                    this.execCommand('underline');
                    break;
                default: break;
            }
        }
    };
    handlePaste = (e) => {
        e.preventDefault();
        const text = e.clipboardData.getData('text/plain');
        document.execCommand('insertText', false, text);
    };
    promptLink = () => {
        const url = prompt('Enter URL:');
        if (url) {
            this.execCommand('createLink', url);
        }
    };
    replaceSelection = (newContent) => {
        const { selectionRange } = this.state;
        if (!selectionRange || !this.editorRef.current) return;

        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(selectionRange);

        document.execCommand('insertHTML', false, newContent);

        this.handleInput();
        this.setState({ selectedText: '', selectionRange: null });
    };
    render() {
        const { activeFormats } = this.state;
        const { placeholder } = this.props;
        return (
            <div className="rich-editor-container">
                <div className="rich-editor-toolbar">
                    <button
                        className={`toolbar-button ${activeFormats.has('bold') ? 'active' : ''}`}
                        onClick={() => this.execCommand('bold')}
                        title="Bold (Ctrl+B)"
                    >
                        <Bold size={18} />
                    </button>
                    <button
                        className={`toolbar-button ${activeFormats.has('italic') ? 'active' : ''}`}
                        onClick={() => this.execCommand('italic')}
                        title="Italic (Ctrl+I)"
                    >
                        <Italic size={18} />
                    </button>
                    <button
                        className={`toolbar-button ${activeFormats.has('underline') ? 'active' : ''}`}
                        onClick={() => this.execCommand('underline')}
                        title="Underline (Ctrl+U)"
                    >
                        <Underline size={18} />
                    </button>
                    <button
                        className={`toolbar-button ${activeFormats.has('strikethrough') ? 'active' : ''}`}
                        onClick={() => this.execCommand('strikeThrough')}
                        title="Strikethrough"
                    >
                        <Strikethrough size={18} />
                    </button>
                    <div className="toolbar-separator" />
                    <button
                        className={`toolbar-button ${activeFormats.has('unorderedList') ? 'active' : ''}`}
                        onClick={() => this.execCommand('insertUnorderedList')}
                        title="Bullet List"
                    >
                        <List size={18} />
                    </button>
                    <button
                        className={`toolbar-button ${activeFormats.has('orderedList') ? 'active' : ''}`}
                        onClick={() => this.execCommand('insertOrderedList')}
                        title="Numbered List"
                    >
                        <ListOrdered size={18} />
                    </button>
                    <div className="toolbar-separator" />
                    <button
                        className="toolbar-button"
                        onClick={this.promptLink}
                        title="Insert Link"
                    >
                        <LinkIcon size={18} />
                    </button>
                    <button
                        className="toolbar-button"
                        onClick={() => this.execCommand('unlink')}
                        title="Remove Link"
                    >
                        <Unlink size={18} />
                    </button>
                </div>
                <div
                    ref={this.editorRef}
                    className="editor-content"
                    contentEditable
                    onInput={this.handleInput}
                    onKeyDown={this.handleKeyDown}
                    onPaste={this.handlePaste}
                    onMouseUp={this.handleSelectionChange}
                    onKeyUp={this.handleSelectionChange}
                    placeholder={placeholder}
                />
            </div>
        );
    }
}
export default RichTextEditor;

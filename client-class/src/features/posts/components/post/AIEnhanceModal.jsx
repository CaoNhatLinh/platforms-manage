import React, { Component } from 'react';
import { X, Copy, RefreshCw, CheckCircle2, Sparkles, ChevronLeft, ChevronRight, Settings, AlertTriangle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { apiClient } from '@/features/auth/services/authService';
import { aiService } from '@/common/services/aiService';
import { markdownToHtml } from '@/common/utils/markdownToHtml';

class AIEnhanceModal extends Component {
    constructor(props) {
        super(props);
        const savedSettings = JSON.parse(localStorage.getItem('ai_settings') || '{}');
        this.state = {
            versions: [],
            currentIndex: 0,
            copied: false,
            isEnhancing: false,
            showSettings: false,
            quotaError: null,
            options: {
                tone: 'friendly',
                length: 'Medium',
                emojiLevel: 'Moderate',
                ctaStyle: 'Engagement',
                integrateHashtags: false,
                imageSuggestion: false,
                ...savedSettings
            }
        };
    }

    componentDidMount() {
        this.fetchAIConfig();
    }

    fetchAIConfig = async () => {
        try {
            const configRes = await apiClient.get('/api/ai/config');
            const config = configRes.data.data || {};

            if (config.defaultOptions) {
                this.setState(prevState => ({
                    options: { ...prevState.options, ...config.defaultOptions }
                }));
            }
        } catch (error) {
            console.error('Error fetching AI config:', error);
        }
    };

    handleEnhance = async () => {
        const { originalText, platform } = this.props;
        const { options } = this.state;

        this.setState({ isEnhancing: true, quotaError: null });

        try {
            const { enhancedText } = await aiService.enhanceText({
                text: originalText,
                platform,
                options
            });

            this.setState(prevState => ({
                versions: [...prevState.versions, enhancedText],
                currentIndex: prevState.versions.length
            }));
        } catch (error) {
            console.error('Enhance error:', error);
            const errorMessage = error.message || '';

            if (errorMessage.includes('Quota') || error.response?.status === 429) {
                this.setState({ quotaError: 'Quota exceeded. Please try again later.' });
            } else {
                toast.error('Unable to enhance text. Please try again.');
            }
        } finally {
            this.setState({ isEnhancing: false });
        }
    };

    handleOptionChange = (key, value) => {
        this.setState(prevState => {
            const newOptions = { ...prevState.options, [key]: value };
            localStorage.setItem('ai_settings', JSON.stringify(newOptions));
            return { options: newOptions };
        });
    };

    handleCopy = async () => {
        const { versions, currentIndex } = this.state;
        const textToCopy = versions[currentIndex];

        try {
            await navigator.clipboard.writeText(textToCopy);
            this.setState({ copied: true });
            toast.success('Copied!');
            setTimeout(() => {
                this.setState({ copied: false });
            }, 2000);
        } catch (error) {
            console.error('Failed to copy:', error);
            toast.error('Unable to copy');
        }
    };

    handlePreviousVersion = () => {
        this.setState(prevState => ({
            currentIndex: Math.max(0, prevState.currentIndex - 1)
        }));
    };

    handleNextVersion = () => {
        this.setState(prevState => ({
            currentIndex: Math.min(prevState.versions.length - 1, prevState.currentIndex + 1)
        }));
    };

    handleAccept = () => {
        const { versions, currentIndex } = this.state;
        const selectedText = versions[currentIndex];

        if (this.props.onAccept) {
            const html = markdownToHtml(selectedText);
            this.props.onAccept(html);
        }
    };

    toggleSettings = () => {
        this.setState(prevState => ({ showSettings: !prevState.showSettings }));
    };

    render() {
        const { isOpen, originalText, onClose, platform } = this.props;
        const { versions, currentIndex, copied, isEnhancing, showSettings, options, quotaError } = this.state;

        if (!isOpen) return null;

        const currentEnhancedText = versions[currentIndex];
        const hasMultipleVersions = versions.length > 1;
        const hasEnhancedText = versions.length > 0;

        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-300">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg">
                                <Sparkles className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900">AI Text Enhancement</h2>
                                <p className="text-xs text-slate-500 capitalize">
                                    {this.props.isSelectionMode ? (
                                        <span className="text-amber-600 font-medium">Enhancing selected text only</span>
                                    ) : (
                                        <>Optimized for {platform}</>
                                    )}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={this.toggleSettings}
                                className={`p-2 rounded-lg transition-colors ${showSettings ? 'bg-purple-100 text-purple-600' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
                                title="AI Settings"
                            >
                                <Settings size={20} />
                            </button>
                            <button
                                onClick={onClose}
                                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-1 overflow-hidden">
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    Original Text
                                </label>
                                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                                    <p className="text-slate-700 whitespace-pre-wrap">{originalText}</p>
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="block text-sm font-medium text-slate-700">
                                        Enhanced by AI
                                    </label>
                                    {hasMultipleVersions && (
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={this.handlePreviousVersion}
                                                disabled={currentIndex === 0}
                                                className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed rounded transition-colors"
                                            >
                                                <ChevronLeft size={18} />
                                            </button>
                                            <span className="text-xs text-slate-500 font-medium">
                                                {currentIndex + 1} / {versions.length}
                                            </span>
                                            <button
                                                onClick={this.handleNextVersion}
                                                disabled={currentIndex === versions.length - 1}
                                                className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed rounded transition-colors"
                                            >
                                                <ChevronRight size={18} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {quotaError && (
                                    <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2 text-amber-700 text-sm">
                                        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                                        <div>
                                            <p className="font-medium">Quota Exceeded</p>
                                            <p>{quotaError}</p>
                                        </div>
                                    </div>
                                )}

                                {isEnhancing ? (
                                    <div className="p-8 bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-lg flex flex-col items-center justify-center min-h-[200px]">
                                        <div className="relative">
                                            <Sparkles className="w-12 h-12 text-purple-500 animate-pulse" />
                                            <div className="absolute inset-0 animate-ping">
                                                <Sparkles className="w-12 h-12 text-purple-300 opacity-50" />
                                            </div>
                                        </div>
                                        <p className="mt-4 text-sm font-medium text-purple-600 animate-pulse">
                                            AI is enhancing the content...
                                        </p>
                                    </div>
                                ) : hasEnhancedText ? (
                                    <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-lg min-h-[200px]">
                                        <div
                                            className="text-slate-800 leading-relaxed"
                                            dangerouslySetInnerHTML={{ __html: markdownToHtml(currentEnhancedText) }}
                                        />
                                    </div>
                                ) : (
                                    <div className="p-8 bg-slate-50 border border-slate-200 rounded-lg text-center min-h-[200px] flex flex-col items-center justify-center">
                                        <Sparkles className="w-12 h-12 text-slate-300 mb-4" />
                                        <p className="text-slate-500 mb-4">Click the button below to have AI enhance the content</p>
                                        <button
                                            onClick={this.handleEnhance}
                                            className="px-6 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2"
                                        >
                                            <Sparkles size={16} />
                                            Enhance Now
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {showSettings && (
                            <div className="w-80 border-l border-slate-200 bg-slate-50 p-6 overflow-y-auto animate-in slide-in-from-right duration-300">
                                <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
                                    <Settings size={16} />
                                    Advanced Settings
                                </h3>
                                <div className="space-y-5">
                                    <div className="space-y-2">
                                        <label className="text-xs font-medium text-slate-700">Tone</label>
                                        <select
                                            value={options.tone}
                                            onChange={(e) => this.handleOptionChange('tone', e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                                        >
                                            <option value="friendly">Friendly</option>
                                            <option value="professional">Professional</option>
                                            <option value="fun">Fun</option>
                                            <option value="luxury">Luxury</option>
                                            <option value="casual">Casual</option>
                                        </select>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-medium text-slate-700">Length</label>
                                        <div className="grid grid-cols-3 gap-2">
                                            {['Short', 'Medium', 'Long'].map((len) => (
                                                <button
                                                    key={len}
                                                    onClick={() => this.handleOptionChange('length', len)}
                                                    className={`px-2 py-1.5 text-xs rounded-md border ${options.length === len
                                                        ? 'bg-purple-100 border-purple-300 text-purple-700 font-medium'
                                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                                        }`}
                                                >
                                                    {len}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-medium text-slate-700">Emoji Level</label>
                                        <select
                                            value={options.emojiLevel}
                                            onChange={(e) => this.handleOptionChange('emojiLevel', e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                                        >
                                            <option value="Minimal">Minimal (1-2)</option>
                                            <option value="Moderate">Moderate</option>
                                            <option value="High">High (Vibrant)</option>
                                        </select>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-medium text-slate-700">CTA Style</label>
                                        <select
                                            value={options.ctaStyle}
                                            onChange={(e) => this.handleOptionChange('ctaStyle', e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                                        >
                                            <option value="Engagement">Engagement (Tag/Comment)</option>
                                            <option value="Sales">Sales (Buy Now)</option>
                                            <option value="Traffic">Traffic (Click Link)</option>
                                        </select>
                                    </div>

                                    <div className="space-y-3 pt-2">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={options.integrateHashtags}
                                                onChange={(e) => this.handleOptionChange('integrateHashtags', e.target.checked)}
                                                className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                                            />
                                            <span className="text-xs text-slate-700">Integrate Hashtags in text</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={options.imageSuggestion}
                                                onChange={(e) => this.handleOptionChange('imageSuggestion', e.target.checked)}
                                                className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                                            />
                                            <span className="text-xs text-slate-700">Suggest Image Prompt</span>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50">
                        <button
                            onClick={this.handleCopy}
                            disabled={!hasEnhancedText || isEnhancing}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-white border border-slate-200 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {copied ? (
                                <>
                                    <CheckCircle2 size={16} className="text-green-500" />
                                    <span>Copied!</span>
                                </>
                            ) : (
                                <>
                                    <Copy size={16} />
                                    <span>Copy</span>
                                </>
                            )}
                        </button>
                        <div className="flex items-center gap-3">
                            {hasEnhancedText && (
                                <button
                                    onClick={this.handleEnhance}
                                    disabled={isEnhancing}
                                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-purple-600 hover:text-purple-700 hover:bg-purple-50 border border-purple-200 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <RefreshCw size={16} className={isEnhancing ? 'animate-spin' : ''} />
                                    <span>Regenerate</span>
                                </button>
                            )}
                            <button
                                onClick={onClose}
                                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={this.handleAccept}
                                disabled={!hasEnhancedText || isEnhancing}
                                className="px-6 py-2 text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-lg shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Apply
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }
}

export default AIEnhanceModal;

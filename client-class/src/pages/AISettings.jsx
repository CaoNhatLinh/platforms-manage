import React, { Component } from 'react';
import { Save, Settings, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { apiClient } from '@/features/auth/services/authService';

class AISettings extends Component {
    constructor(props) {
        super(props);
        this.state = {
            isLoading: true,
            isSaving: false,
            defaultOptions: {
                tone: 'friendly',
                length: 'Medium',
                emojiLevel: 'Moderate',
                ctaStyle: 'Engagement',
                integrateHashtags: false,
                imageSuggestion: false
            }
        };
    }

    componentDidMount() {
        this.fetchSettings();
    }

    fetchSettings = async () => {
        try {
            const configRes = await apiClient.get('/api/ai/config');
            const data = configRes.data.data;
            if (data?.defaultOptions) {
                this.setState(prevState => ({
                    defaultOptions: { ...prevState.defaultOptions, ...data.defaultOptions }
                }));
            }
        } catch (error) {
            console.error('Error fetching settings:', error);
            toast.error('Unable to load AI settings');
        } finally {
            this.setState({ isLoading: false });
        }
    };

    handleSave = async () => {
        this.setState({ isSaving: true });
        try {
            await apiClient.post('/api/ai/config', {
                defaultOptions: this.state.defaultOptions
            });
            toast.success('Settings saved successfully!');
        } catch (error) {
            console.error('Save error:', error);
            toast.error('Error saving settings');
        } finally {
            this.setState({ isSaving: false });
        }
    };

    handleOptionChange = (key, value) => {
        this.setState(prevState => ({
            defaultOptions: { ...prevState.defaultOptions, [key]: value }
        }));
    };

    render() {
        const { isLoading, isSaving, defaultOptions } = this.state;

        if (isLoading) {
            return (
                <div className="flex items-center justify-center min-h-screen">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                </div>
            );
        }

        return (
        <div className="p-8 max-w-5xl mx-auto space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">AI Configuration</h1>
                    <p className="text-slate-500 mt-1">Cấu hình tùy chọn mặc định cho AI.</p>
                </div>
                <button
                    onClick={this.handleSave}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50 font-medium shadow-sm"
                >
                    {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    Lưu thay đổi
                </button>
            </div>

            <div className="space-y-6">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                    <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                        <Settings className="w-5 h-5 text-purple-600" />
                        Default Preferences
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Default Tone</label>
                            <select
                                value={defaultOptions.tone}
                                onChange={(e) => this.handleOptionChange('tone', e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                <option value="friendly">Friendly</option>
                                <option value="professional">Professional</option>
                                <option value="fun">Fun</option>
                                <option value="luxury">Luxury</option>
                                <option value="casual">Casual</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Default Length</label>
                            <select
                                value={defaultOptions.length}
                                onChange={(e) => this.handleOptionChange('length', e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                <option value="Short">Short</option>
                                <option value="Medium">Medium</option>
                                <option value="Long">Long</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Emoji Level</label>
                            <select
                                value={defaultOptions.emojiLevel}
                                onChange={(e) => this.handleOptionChange('emojiLevel', e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                <option value="Minimal">Minimal</option>
                                <option value="Moderate">Moderate</option>
                                <option value="High">High</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">CTA Style</label>
                            <select
                                value={defaultOptions.ctaStyle}
                                onChange={(e) => this.handleOptionChange('ctaStyle', e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                <option value="Engagement">Engagement</option>
                                <option value="Sales">Sales</option>
                                <option value="Traffic">Traffic</option>
                            </select>
                        </div>
                    </div>
                    <div className="mt-6 space-y-3">
                        <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all">
                            <input
                                type="checkbox"
                                checked={defaultOptions.integrateHashtags}
                                onChange={(e) => this.handleOptionChange('integrateHashtags', e.target.checked)}
                                className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                            />
                            <span className="text-sm text-slate-700 font-medium">Integrate Hashtags in text</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all">
                            <input
                                type="checkbox"
                                checked={defaultOptions.imageSuggestion}
                                onChange={(e) => this.handleOptionChange('imageSuggestion', e.target.checked)}
                                className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                            />
                            <span className="text-sm text-slate-700 font-medium">Suggest Image Prompt</span>
                        </label>
                    </div>
                </div>
            </div>
        </div>
        );
    }
}

export default AISettings;

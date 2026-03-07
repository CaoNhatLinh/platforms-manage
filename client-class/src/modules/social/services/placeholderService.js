import placeholderPresetService from './placeholderPresetService';
import { dynamicResolver } from './dynamicResolver';
import { PLACEHOLDER_TYPES } from '../constants/placeholder';
import { logError } from '../utils/logger';

const CATEGORY_ICON_MAP = {
    account: 'HiOutlineUser',
    brand: 'HiOutlineSparkles',
    date: 'HiOutlineCalendar',
    time: 'HiOutlineClock',
    product: 'HiOutlineCube',
    promo: 'HiOutlineTicket',
    custom: 'HiOutlineBeaker'
};

const DEFAULT_ICON = 'HiOutlineSparkles';

class PlaceholderService {
    constructor() {
        this.placeholderPattern = /\{([a-zA-Z][a-zA-Z0-9_.]*)\}/g;
        this._presets = [];
        this._presetsIndex = {};
        this._presetsLoaded = false;
        this._loadingPromise = null;
    }

    async loadPresets(forceRefresh = false) {
        if (this._presetsLoaded && !forceRefresh) {
            return this._presets;
        }

        if (this._loadingPromise) {
            return this._loadingPromise;
        }

        this._loadingPromise = (async () => {
            try {
                const result = await placeholderPresetService.getPresets();
                if (result.success && Array.isArray(result.data)) {
                    this._presets = result.data;
                    this._buildIndex();
                    this._presetsLoaded = true;
                }
            } catch (error) {
                logError('Failed to load placeholder presets', error);
            } finally {
                this._loadingPromise = null;
            }
            return this._presets;
        })();

        return this._loadingPromise;
    }

    getPresets() {
        return this._presets;
    }

    _buildIndex() {
        this._presetsIndex = {};
        this._presets.forEach(preset => {
            this._presetsIndex[preset.key] = preset;
        });
    }

    getRegistry() {
        const registry = {};
        this._presets.forEach(preset => {
            registry[preset.key] = {
                label: preset.label,
                category: preset.category,
                type: preset.type,
                example: preset.sampleValue,
                description: preset.description,
                isSystem: preset.isSystem
            };
        });
        return registry;
    }

    getCategoryLabels() {
        const labels = {};
        this._presets.forEach(preset => {
            if (!labels[preset.category]) {
                labels[preset.category] = preset.category.charAt(0).toUpperCase() + preset.category.slice(1);
            }
        });
        return labels;
    }

    getPlaceholderInfo(key) {
        const preset = this._presetsIndex[key];
        if (!preset) return null;

        return {
            label: preset.label,
            category: preset.category,
            type: preset.type,
            example: preset.sampleValue,
            description: preset.description,
            isSystem: preset.isSystem,
            icon: this._getIconForCategory(preset.category)
        };
    }

    _getIconForCategory(category) {
        return CATEGORY_ICON_MAP[category] || DEFAULT_ICON;
    }

    getSuggestions(searchText = '') {
        const suggestions = this._presets.map(preset => ({
            key: preset.key,
            label: preset.label,
            category: preset.category,
            type: preset.type,
            example: preset.sampleValue,
            icon: this._getIconForCategory(preset.category)
        }));

        if (!searchText.trim()) {
            return suggestions;
        }

        const search = searchText.toLowerCase();
        return suggestions.filter(
            item =>
                item.key.toLowerCase().includes(search) ||
                item.label.toLowerCase().includes(search)
        );
    }

    detectPlaceholders(content) {
        if (!content) return [];

        const matches = [];
        let match;

        this.placeholderPattern.lastIndex = 0;

        while ((match = this.placeholderPattern.exec(content)) !== null) {
            matches.push({
                key: match[1],
                fullMatch: match[0],
                start: match.index,
                end: match.index + match[0].length
            });
        }

        return matches;
    }

    validatePlaceholders(content) {
        const placeholders = this.detectPlaceholders(content);
        const unknown = [];

        placeholders.forEach(({ key }) => {
            const info = this.getPlaceholderInfo(key);
            if (!info && !key.startsWith('custom.')) {
                unknown.push(key);
            }
        });

        return {
            valid: unknown.length === 0,
            unknown
        };
    }

    validateContent(content) {
        const result = this.validatePlaceholders(content);
        return {
            isValid: result.valid,
            errors: result.unknown.map(key => `Unknown placeholder: {${key}}`)
        };
    }

    validatePlaceholder(key) {
        const info = this.getPlaceholderInfo(key);
        return !!info || key.startsWith('custom.');
    }

    getUniquePlaceholders(content) {
        const placeholders = this.detectPlaceholders(content);
        const keys = placeholders.map(p => p.key);
        return [...new Set(keys)];
    }

    replacePlaceholders(content, dataMap = {}) {
        if (!content) return '';

        this.placeholderPattern.lastIndex = 0;
        return content.replace(this.placeholderPattern, (fullMatch, key) => {
            const value = this.resolvePlaceholderValue(key, dataMap);
            return (value !== null && value !== undefined) ? value : fullMatch;
        });
    }

    resolvePlaceholderValue(key, dataMap = {}, context = {}) {
        const info = this.getPlaceholderInfo(key);

        if (info && info.type === PLACEHOLDER_TYPES.DYNAMIC) {
            const dynamicType = info.example || info.value;
            const result = dynamicResolver.resolve(dynamicType, context);
            return result !== undefined ? result : null;
        }

        if (key.startsWith('date.') || key.startsWith('time.')) {
            const result = this.computeValue(key);
            return result !== undefined ? result : null;
        }

        const keys = key.split('.');
        let value = dataMap;
        let foundInData = true;

        for (const k of keys) {
            if (value && typeof value === 'object' && k in value) {
                value = value[k];
            } else {
                foundInData = false;
                break;
            }
        }

        if (foundInData && value !== undefined) {
            return value;
        }

        if (info && info.example !== undefined) {
            return info.example;
        }

        return null;
    }

    computeValue(key) {
        const now = new Date();

        switch (key) {
            case 'date.today':
                return now.toLocaleDateString('vi-VN');
            case 'date.tomorrow': {
                const tomorrow = new Date(now);
                tomorrow.setDate(tomorrow.getDate() + 1);
                return tomorrow.toLocaleDateString('vi-VN');
            }
            case 'time.now':
                return now.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true
                });
            default:
                return dynamicResolver.resolve(key, {});
        }
    }

    generatePreviewData(placeholderKeys = []) {
        const dataMap = {};

        placeholderKeys.forEach(key => {
            const preset = this._presets.find(p => p.key === key);
            if (preset) {
                const keys = key.split('.');
                let current = dataMap;

                for (let i = 0; i < keys.length - 1; i++) {
                    if (!current[keys[i]]) {
                        current[keys[i]] = {};
                    }
                    current = current[keys[i]];
                }

                current[keys[keys.length - 1]] = preset.sampleValue;
            }
        });

        return dataMap;
    }

    highlightPlaceholders(content) {
        if (!content) return '';

        return content.replace(
            this.placeholderPattern,
            (match, key) => {
                const info = this.getPlaceholderInfo(key);
                const isValid = info || key.startsWith('custom.');
                const className = isValid
                    ? 'placeholder-highlight valid'
                    : 'placeholder-highlight invalid';
                return `<span class="${className}">${match}</span>`;
            }
        );
    }

    async refresh() {
        this._presetsLoaded = false;
        return this.loadPresets(true);
    }
}

export const placeholderService = new PlaceholderService();
export default placeholderService;

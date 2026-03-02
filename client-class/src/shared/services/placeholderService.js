/**
 * Placeholder Service
 *
 * Service cho việc xử lý placeholder trong templates.
 * Lấy dữ liệu DYNAMIC từ backend API, không hard-code.
 */

import placeholderPresetService from '@/shared/services/placeholderPresetService';
import { dynamicResolver } from '@/shared/services/dynamicResolver';
import { PLACEHOLDER_TYPES } from '@/shared/constants/placeholder';
import { logError } from '@/shared/utils/logger';

class PlaceholderService {
    constructor() {
        // Pattern để detect placeholder: {key.subkey}
        this.placeholderPattern = /\{([a-zA-Z][a-zA-Z0-9_.]*)\}/g;

        // Cache presets từ backend
        this._presets = [];
        this._presetsIndex = {}; // Index map cho O(1) lookup (Rule 7)
        this._presetsLoaded = false;
        this._loadingPromise = null;
    }

    /**
     * Load presets từ backend API
     * Sử dụng singleton pattern để tránh multiple calls
     */
    async loadPresets(forceRefresh = false) {
        // Nếu đã load và không force refresh, return cached data
        if (this._presetsLoaded && !forceRefresh) {
            return this._presets;
        }

        // Nếu đang loading, chờ promise hiện tại
        if (this._loadingPromise) {
            return this._loadingPromise;
        }

        // Bắt đầu loading
        this._loadingPromise = (async () => {
            try {
                const result = await placeholderPresetService.getPresets();
                if (result.success && Array.isArray(result.data)) {
                    this._presets = result.data;
                    this._buildIndex(); // Xây dựng index map (Rule 7)
                    this._presetsLoaded = true;
                }
            } catch (error) {
                logError('Failed to load placeholder presets', error);
                // Giữ nguyên data cũ nếu có lỗi
            } finally {
                this._loadingPromise = null;
            }
            return this._presets;
        })();

        return this._loadingPromise;
    }

    /**
     * Lấy presets đã cache (sync) - dùng cho các method cần sync
     */
    getPresets() {
        return this._presets;
    }

    /**
     * Xây dựng index map cho presets (Rule 7: Build index maps for repeated lookups)
     */
    _buildIndex() {
        this._presetsIndex = {};
        this._presets.forEach(preset => {
            this._presetsIndex[preset.key] = preset;
        });
    }

    /**
     * Chuyển presets array thành registry map { key: info }
     */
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

    /**
     * Lấy category labels từ presets
     */
    getCategoryLabels() {
        const labels = {};
        this._presets.forEach(preset => {
            if (!labels[preset.category]) {
                // Capitalize first letter
                labels[preset.category] = preset.category.charAt(0).toUpperCase() + preset.category.slice(1);
            }
        });
        return labels;
    }

    /**
     * Lấy thông tin placeholder từ presets
     */
    getPlaceholderInfo(key) {
        // O(1) lookup thay vì O(N) find (Rule 7)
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

    /**
     * Map category sang icon name
     */
    _getIconForCategory(category) {
        const iconMap = {
            account: 'HiOutlineUser',
            brand: 'HiOutlineSparkles',
            date: 'HiOutlineCalendar',
            time: 'HiOutlineClock',
            product: 'HiOutlineCube',
            promo: 'HiOutlineTicket',
            custom: 'HiOutlineBeaker'
        };
        return iconMap[category] || 'HiOutlineSparkles';
    }

    /**
     * Lấy tất cả placeholders có sẵn dưới dạng suggestions
     */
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

    /**
     * Detect tất cả placeholders trong content
     * @returns Array of { key, fullMatch, start, end }
     */
    detectPlaceholders(content) {
        if (!content) return [];

        const matches = [];
        let match;

        // Reset regex lastIndex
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

    /**
     * Validate placeholders trong content
     * @returns { valid: boolean, unknown: string[] }
     */
    validatePlaceholders(content) {
        const placeholders = this.detectPlaceholders(content);
        const unknown = [];

        placeholders.forEach(({ key }) => {
            const info = this.getPlaceholderInfo(key);
            // Cho phép custom placeholders (custom.xxx)
            if (!info && !key.startsWith('custom.')) {
                unknown.push(key);
            }
        });

        return {
            valid: unknown.length === 0,
            unknown
        };
    }

    /**
     * Validate content - alias cho validatePlaceholders
     * @returns { isValid: boolean, errors: string[] }
     */
    validateContent(content) {
        const result = this.validatePlaceholders(content);
        return {
            isValid: result.valid,
            errors: result.unknown.map(key => `Unknown placeholder: {${key}}`)
        };
    }

    /**
     * Validate single placeholder key
     * @returns boolean
     */
    validatePlaceholder(key) {
        const info = this.getPlaceholderInfo(key);
        return !!info || key.startsWith('custom.');
    }

    /**
     * Lấy danh sách unique placeholder keys từ content
     * @returns Array of unique placeholder keys
     */
    getUniquePlaceholders(content) {
        const placeholders = this.detectPlaceholders(content);
        const keys = placeholders.map(p => p.key);
        return [...new Set(keys)];
    }

    /**
     * Replace tất cả placeholders trong content với actual values.
     * Uses single-pass regex replacement for O(n) performance.
     */
    replacePlaceholders(content, dataMap = {}) {
        if (!content) return '';

        this.placeholderPattern.lastIndex = 0;
        return content.replace(this.placeholderPattern, (fullMatch, key) => {
            const value = this.resolvePlaceholderValue(key, dataMap);
            return (value !== null && value !== undefined) ? value : fullMatch;
        });
    }

    /**
     * Resolve giá trị của placeholder
     * Hỗ trợ cả static và dynamic placeholders
     * Trả về null nếu không tìm thấy (để replacePlaceholders biết giữ nguyên text gốc)
     */
    resolvePlaceholderValue(key, dataMap = {}, context = {}) {
        const info = this.getPlaceholderInfo(key);

        // Nếu là dynamic placeholder, sử dụng dynamicResolver
        if (info && info.type === PLACEHOLDER_TYPES.DYNAMIC) {
            const dynamicType = info.example || info.value;
            // Nếu dynamic resolver trả về null/undefined, fallback về null
            const result = dynamicResolver.resolve(dynamicType, context);
            return result !== undefined ? result : null;
        }

        // Legacy: Computed values (date/time) - giữ lại để tương thích ngược
        if (key.startsWith('date.') || key.startsWith('time.')) {
            const result = this.computeValue(key);
            return result !== undefined ? result : null;
        }

        // Từ dataMap (có thể nested như account.name)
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

        // Nếu có info (static preset), trả về sampleValue (example)
        if (info && info.example !== undefined) {
            return info.example;
        }

        // Không tìm thấy nguồn nào -> null
        return null;
    }

    /**
     * Compute giá trị cho date/time placeholders (legacy support)
     */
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
                // Fallback to dynamicResolver
                return dynamicResolver.resolve(key, {});
        }
    }

    /**
     * Generate preview data từ detected placeholder keys
     * Lấy sampleValue từ presets
     */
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

    /**
     * Highlight placeholders trong content cho display
     * Trả về HTML string với placeholders được wrap trong <span>
     */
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

    /**
     * Reset cache và reload từ backend
     */
    async refresh() {
        this._presetsLoaded = false;
        return this.loadPresets(true);
    }
}

// Singleton instance
export const placeholderService = new PlaceholderService();
export default placeholderService;

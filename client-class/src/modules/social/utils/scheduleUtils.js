import { addDays, addWeeks, addMonths } from 'date-fns';

const INTERVAL_FN_MAP = {
    daily: addDays,
    weekly: addWeeks,
    monthly: addMonths
};

const repeatToScheduleTimes = (baseDate, frequency, count) => {
    const base = new Date(baseDate);
    const times = [base];
    const addFn = INTERVAL_FN_MAP[frequency] || addWeeks;

    for (let i = 1; i < count; i++) {
        times.push(addFn(base, i));
    }

    return times;
};

const combineScheduleSources = ({
    aiSuggestions = [],
    manualSchedules = [],
    repeatConfig = null
}) => {
    const allDates = [];

    aiSuggestions
        .filter(s => s.selected)
        .forEach(s => allDates.push(new Date(s.datetime)));

    manualSchedules.forEach(s => {
        if (s.date && s.time) {
            allDates.push(new Date(`${s.date}T${s.time}`));
        }
    });

    if (repeatConfig && repeatConfig.baseDate && allDates.length === 0) {
        const repeatDates = repeatToScheduleTimes(
            repeatConfig.baseDate,
            repeatConfig.frequency,
            repeatConfig.count
        );
        allDates.push(...repeatDates);
    }

    const uniqueTimes = [...new Set(allDates.map(d => d.getTime()))];
    return uniqueTimes.sort((a, b) => a - b).map(t => new Date(t));
};

const formatSchedulePreview = (times) => {
    if (!times || times.length === 0) return 'No schedule';
    if (times.length === 1) {
        return times[0].toLocaleString();
    }
    return `${times[0].toLocaleString()} + ${times.length - 1} more`;
};

export { repeatToScheduleTimes, combineScheduleSources, formatSchedulePreview };

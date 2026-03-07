import {
  HiDocumentText as FileText,
  HiLink as LinkIcon,
  HiPhoto as PhotoIcon,
  HiVideoCamera as VideoIcon,
  MdAutoAwesomeMotion as Layers,
} from 'react-icons/hi2';

export const INSIGHTS_PERIODS = [
    { value: "day", label: "Today" },
    { value: "week", label: "7 Days" },
    { value: "days_28", label: "28 Days" },
];

export const INSIGHTS_TABS = [
    { id: "overview", label: "Overview" },
    { id: "posts", label: "Posts" },
    { id: "stories", label: "Stories" },
    { id: "audience", label: "Audience" },
];
export const CHART_COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ec4899", "#06b6d4"];
export const POST_TYPE_ICONS = {
    Text: FileText,
    Photo: PhotoIcon,
    Video: VideoIcon,
    Link: LinkIcon,
    Other: Layers,
};

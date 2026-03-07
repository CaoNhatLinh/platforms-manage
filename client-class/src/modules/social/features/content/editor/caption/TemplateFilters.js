/**
 * Pure utility for filtering and sorting caption templates.
 *
 * @param {Array} templates - List of templates
 * @param {Object} options
 * @param {string} options.searchTerm
 * @param {string} options.selectedCategory
 * @param {Array} options.selectedTags
 * @param {string} options.sortBy - "name" | "usageCount" | "createdAt" | "category"
 * @param {string} options.sortDir - "asc" | "desc"
 * @returns {Array} Filtered and sorted templates
 */
export function filterAndSortTemplates(
  templates,
  { searchTerm, selectedCategory, selectedTags, sortBy, sortDir },
) {
  let filtered = Array.isArray(templates) ? templates : [];

  if (searchTerm) {
    const lowerTerm = searchTerm.toLowerCase();
    filtered = filtered.filter((template) => {
      const name = template.name?.toLowerCase() || "";
      const content = template.content?.toLowerCase() || "";
      const category = template.category?.toLowerCase() || "";
      return (
        name.includes(lowerTerm) ||
        content.includes(lowerTerm) ||
        category.includes(lowerTerm)
      );
    });
  }

  if (selectedCategory) {
    filtered = filtered.filter(
      (template) => template.category === selectedCategory,
    );
  }

  if (selectedTags.length > 0) {
    filtered = filtered.filter((template) =>
      selectedTags.every(
        (tagId) =>
          Array.isArray(template.tags) && template.tags.includes(tagId),
      ),
    );
  }

  filtered.sort((a, b) => {
    let aValue, bValue;

    switch (sortBy) {
      case "name":
        aValue = a.name?.toLowerCase() || "";
        bValue = b.name?.toLowerCase() || "";
        break;
      case "usageCount":
        aValue = a.usageCount || 0;
        bValue = b.usageCount || 0;
        break;
      case "createdAt":
        aValue = new Date(a.createdAt || 0).getTime();
        bValue = new Date(b.createdAt || 0).getTime();
        break;
      case "category":
        aValue = a.category || "";
        bValue = b.category || "";
        break;
      default:
        return 0;
    }

    if (aValue < bValue) return sortDir === "asc" ? -1 : 1;
    if (aValue > bValue) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  return filtered;
}

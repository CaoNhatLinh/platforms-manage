import React from "react";
import { HiChevronUpDown, HiChevronUp, HiChevronDown } from "react-icons/hi2";
import { cn } from "../../../utils/uiUtils";

class Table extends React.Component {
  handleSort = (columnKey) => {
    const { onSort, sortConfig } = this.props;
    if (!onSort) return;

    const direction =
      sortConfig?.key === columnKey && sortConfig?.direction === "asc"
        ? "desc"
        : "asc";

    onSort(columnKey, direction);
  };

  handleSortFromData = (e) => {
    const columnKey = e.currentTarget.dataset.columnKey;
    const sortable = e.currentTarget.dataset.sortable === "true";
    if (sortable && columnKey) this.handleSort(columnKey);
  };

  handleRowClick = (e) => {
    const { onRowClick, data } = this.props;
    if (!onRowClick) return;
    const rowIndex = Number(e.currentTarget.dataset.rowIndex);
    const row = data[rowIndex];
    if (row) onRowClick(row);
  };

  getSortIcon = (columnKey) => {
    const { sortConfig } = this.props;
    if (!sortConfig || sortConfig.key !== columnKey) {
      return <HiChevronUpDown className="w-4 h-4 text-slate-400" />;
    }
    return sortConfig.direction === "asc" ? (
      <HiChevronUp className="w-4 h-4 text-indigo-600" />
    ) : (
      <HiChevronDown className="w-4 h-4 text-indigo-600" />
    );
  };

  render() {
    const {
      columns,
      data,
      onRowClick,
      emptyMessage = "No records found",
      className,
    } = this.props;

    return (
      <div
        className={cn(
          "overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]",
          className,
        )}
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--color-border)]">
            <thead className="bg-[var(--color-secondary)]">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    data-column-key={column.key}
                    data-sortable={column.sortable ? "true" : "false"}
                    onClick={this.handleSortFromData}
                    className={cn(
                      "px-6 py-3 text-left text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider whitespace-nowrap",
                      column.sortable &&
                        "cursor-pointer hover:text-[var(--color-text-main)] transition-colors group",
                      column.className,
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span>{column.label}</span>
                      {column.sortable && (
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          {this.getSortIcon(column.key)}
                        </div>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-[var(--color-surface)] divide-y divide-[var(--color-border)]">
              {data.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-6 py-12 text-center text-sm text-[var(--color-text-muted)]"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                data.map((row, rowIndex) => (
                  <tr
                    key={rowIndex}
                    data-row-index={rowIndex}
                    onClick={this.handleRowClick}
                    className={cn(
                      "transition-colors",
                      onRowClick
                        ? "cursor-pointer hover:bg-[var(--color-secondary)]"
                        : "hover:bg-[var(--color-secondary)]/50",
                    )}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          "px-6 py-4 whitespace-nowrap text-sm text-[var(--color-text-main)]",
                          column.cellClassName,
                        )}
                      >
                        {column.render
                          ? column.render(row[column.key], row)
                          : row[column.key]}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
}

export default Table;

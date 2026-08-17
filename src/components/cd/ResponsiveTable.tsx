import { useTranslation } from "react-i18next";
import { Card } from "./Card";

interface Column<T> {
  header: string;
  accessor: (row: T) => React.ReactNode;
  className?: string;
}

interface ResponsiveTableProps<T> {
  columns: Column<T>[];
  data: T[];
  renderMobileCard: (row: T) => React.ReactNode;
  emptyMessage?: string;
  keyExtractor: (row: T) => string;
}

export function ResponsiveTable<T>({
  columns,
  data,
  renderMobileCard,
  emptyMessage,
  keyExtractor,
}: ResponsiveTableProps<T>) {
  const { t } = useTranslation();

  if (!data || data.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-text-secondary border border-dashed rounded-xl">
        {emptyMessage ?? t("common.noData")}
      </div>
    );
  }

  return (
    <>
      {/* Desktop View */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-border bg-card">
        <table className="min-w-full text-sm">
          <thead className="bg-secondary/50 text-text-secondary text-xs uppercase tracking-wider">
            <tr>
              {columns.map((col, i) => (
                <th key={i} className={`p-4 text-left font-semibold ${col.className ?? ""}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row) => (
              <tr key={keyExtractor(row)} className="hover:bg-secondary/20 transition-colors">
                {columns.map((col, i) => (
                  <td key={i} className={`p-4 ${col.className ?? ""}`}>
                    {col.accessor(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile View */}
      <div className="md:hidden space-y-3">
        {data.map((row) => (
          <Card key={keyExtractor(row)} className="p-0 overflow-hidden border-border/50">
            {renderMobileCard(row)}
          </Card>
        ))}
      </div>
    </>
  );
}

import { Button } from "./button";

export function Pagination({
  current,
  pages,
  onChange,
  disabled,
  label = "分页",
}: {
  current: number;
  pages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
  label?: string;
}) {
  if (pages <= 1) return null;
  return (
    <nav className="ui-pagination flex items-center gap-3" aria-label={label}>
      <Button
        size="sm"
        disabled={disabled || current <= 1}
        onClick={() => onChange(current - 1)}
      >
        上一页
      </Button>
      <span className="tabular-nums">
        {current} / {pages}
      </span>
      <Button
        size="sm"
        disabled={disabled || current >= pages}
        onClick={() => onChange(current + 1)}
      >
        下一页
      </Button>
    </nav>
  );
}

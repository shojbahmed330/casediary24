const PRESETS = ["#1B3A6B","#C9A84C","#16A34A","#DC2626","#7C3AED","#0D9488"];

export function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((c) => {
          const active = value.toLowerCase() === c.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              onClick={() => onChange(c)}
              className={`w-11 h-11 rounded-full transition border-2 ${
                active ? "border-foreground scale-110" : "border-transparent"
              }`}
              style={{ backgroundColor: c }}
              aria-label={c}
            />
          );
        })}
        <label className="w-11 h-11 rounded-full border-2 border-dashed border-border flex items-center justify-center cursor-pointer overflow-hidden relative">
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <span className="text-[10px] text-text-secondary">#</span>
        </label>
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-32 h-9 px-3 rounded-lg border border-border bg-background text-xs font-mono"
        maxLength={7}
      />
    </div>
  );
}
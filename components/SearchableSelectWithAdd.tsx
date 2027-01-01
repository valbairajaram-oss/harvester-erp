"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Plus, Search, Check } from "lucide-react";

interface Option {
  value: string;
  label: string;
  subLabel?: string;
}

interface SearchableSelectWithAddProps {
  label?: string;
  placeholder?: string;
  value: string;
  options: Option[];
  onChange: (val: string) => void;
  onQuickAdd?: (newName: string) => Promise<string | void>;
  addPlaceholder?: string;
  required?: boolean;
}

export default function SearchableSelectWithAdd({
  label,
  placeholder = "પસંદ કરો...",
  value,
  options,
  onChange,
  onQuickAdd,
  addPlaceholder = "નવું નામ ઉમેરો...",
  required = false,
}: SearchableSelectWithAddProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; openUp: boolean }>({
    top: 0,
    left: 0,
    width: 240,
    openUp: false,
  });

  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 220 && rect.top > 220;
    setCoords({
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 220),
      openUp,
    });
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setAdding(false);
      }
    };
    document.addEventListener("mousedown", handler);
    window.addEventListener("resize", updatePosition);
    return () => {
      document.removeEventListener("mousedown", handler);
      window.removeEventListener("resize", updatePosition);
    };
  }, []);

  const filtered = options.filter(
    (o) =>
      o.label.toLowerCase().includes(query.trim().toLowerCase()) ||
      (o.subLabel && o.subLabel.toLowerCase().includes(query.trim().toLowerCase()))
  );

  const selectedOption = options.find((o) => o.value === value);

  const handleAdd = async () => {
    if (!onQuickAdd || !newName.trim() || saving) return;
    setSaving(true);
    try {
      const createdVal = await onQuickAdd(newName.trim());
      if (createdVal) onChange(createdVal);
      else onChange(newName.trim());
      setNewName("");
      setAdding(false);
      setOpen(false);
      setQuery("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative" ref={ref}>
      {label && <label className="block text-xs font-bold text-slate-600 mb-1">{label}</label>}
      <div className="flex gap-1.5">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            updatePosition();
            setOpen((o) => !o);
          }}
          className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-left text-sm flex items-center justify-between gap-2 hover:border-emerald-500"
        >
          <span className={selectedOption || value ? "text-slate-900 font-semibold truncate" : "text-slate-400 truncate"}>
            {selectedOption ? selectedOption.label : value || placeholder}
          </span>
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {onQuickAdd && (
          <button
            type="button"
            onClick={() => {
              updatePosition();
              setOpen(true);
              setAdding(true);
            }}
            className="px-3 py-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-700 hover:bg-emerald-100 font-bold shrink-0 flex items-center justify-center"
            title="નવું ઉમેરો"
          >
            <Plus className="w-4 h-4" />
          </button>
        )}
      </div>

      {required && (
        <input tabIndex={-1} value={value} onChange={() => {}} required className="sr-only" aria-hidden="true" />
      )}

      {open && (
        <div
          style={{
            position: "fixed",
            top: coords.openUp ? undefined : coords.top,
            bottom: coords.openUp ? window.innerHeight - coords.top : undefined,
            left: Math.min(coords.left, window.innerWidth - coords.width - 12),
            width: Math.min(coords.width, window.innerWidth - 24),
          }}
          className="z-[120] bg-white rounded-xl border border-slate-200 shadow-2xl p-2 space-y-2"
        >
          {!adding ? (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="શોધો..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <div className="max-h-44 overflow-y-auto space-y-0.5">
                {filtered.length === 0 ? (
                  <div className="text-xs text-slate-500 p-2 text-center">
                    કોઈ પરિણામ નથી.
                    {onQuickAdd && (
                      <button
                        type="button"
                        onClick={() => {
                          setAdding(true);
                          setNewName(query);
                        }}
                        className="block mx-auto mt-1.5 text-emerald-700 font-bold hover:underline"
                      >
                        + &quot;{query || "નવું"}&quot; ઉમેરો
                      </button>
                    )}
                  </div>
                ) : (
                  filtered.map((o) => (
                    <button
                      type="button"
                      key={o.value}
                      onClick={() => {
                        onChange(o.value);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between hover:bg-emerald-50 ${
                        value === o.value ? "bg-emerald-50 text-emerald-800 font-bold" : "text-slate-700"
                      }`}
                    >
                      <div>
                        <div>{o.label}</div>
                        {o.subLabel && <div className="text-[11px] text-slate-400">{o.subLabel}</div>}
                      </div>
                      {value === o.value && <Check className="w-4 h-4 text-emerald-700" />}
                    </button>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="space-y-2 p-1">
              <div className="text-xs font-bold text-emerald-800">નવું ઉમેરો અને સિલેક્ટ કરો</div>
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAdd();
                  }
                }}
                placeholder={addPlaceholder}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:border-emerald-500"
              />
              <div className="flex gap-1.5">
                <button type="button" onClick={() => setAdding(false)} className="flex-1 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                  રદ
                </button>
                <button type="button" onClick={handleAdd} disabled={saving} className="flex-1 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold">
                  {saving ? "સેવ..." : "ઉમેરો"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

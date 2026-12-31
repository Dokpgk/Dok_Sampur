import { useState, type DragEvent } from 'react';
import { Pencil, Shield } from 'lucide-react';
import { getCategoryStyle } from '../lib/constants';
import { CategoryIcon } from './CategoryIcon';

interface SidebarProps {
  categories: string[];
  countsByCategory: Record<string, number>;
  currentCategory: string;
  isAdmin: boolean;
  onSelectCategory: (category: string) => void;
  onDropDocumentOnCategory: (docId: string, targetCategory: string) => void;
  onOpenManageCategories: () => void;
  onOpenLogin: () => void;
  draggedDocId: string | null;
}

export function Sidebar({
  categories,
  countsByCategory,
  currentCategory,
  isAdmin,
  onSelectCategory,
  onDropDocumentOnCategory,
  onOpenManageCategories,
  onOpenLogin,
  draggedDocId,
}: SidebarProps) {
  const [dragOverCat, setDragOverCat] = useState<string | null>(null);

  function handleDragOver(e: DragEvent<HTMLButtonElement>, cat: string) {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
    if (dragOverCat !== cat) setDragOverCat(cat);
  }

  function handleDragLeave(cat: string) {
    if (dragOverCat === cat) setDragOverCat(null);
  }

  function handleDrop(e: DragEvent<HTMLButtonElement>, targetCategory: string) {
    e.preventDefault();
    setDragOverCat(null);
    const id = e.dataTransfer?.getData('text/plain') || draggedDocId;
    if (!id) return;
    onDropDocumentOnCategory(id, targetCategory);
  }

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="bg-white border border-slate-200 rounded-2xl p-2 sm:p-3 lg:p-4 lg:sticky lg:top-20">
        <div className="hidden lg:flex items-center justify-between px-2 pb-3 mb-2 border-b border-slate-100">
          <h2 className="text-xs font-semibold text-slate-500">Kategori</h2>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenManageCategories}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 transition-colors cursor-pointer"
              title="Edit Jenis Dokumentasi (Admin)"
            >
              <Pencil className="w-3 h-3" />
              <span>Edit</span>
            </button>
          )}
        </div>

        <nav
          className="flex lg:flex-col items-center lg:items-stretch gap-1.5 overflow-x-auto lg:overflow-visible no-scrollbar"
          aria-label="Kategori Dokumentasi"
        >
          {categories.map((cat) => {
            const style = getCategoryStyle(cat);
            const count = countsByCategory[cat] ?? 0;
            const isActive = currentCategory === cat;
            const isDropTarget = dragOverCat === cat;

            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                onDragOver={(e) => handleDragOver(e, cat)}
                onDragLeave={() => handleDragLeave(cat)}
                onDrop={(e) => handleDrop(e, cat)}
                className={`shrink-0 lg:shrink lg:w-full flex items-center justify-between gap-2.5 h-10 lg:h-auto px-3 lg:py-2.5 rounded-xl text-[13px] sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isDropTarget
                    ? 'bg-sky-50 text-sky-900 outline-2 outline-dashed outline-sky-500 -outline-offset-2'
                    : isActive
                      ? 'bg-sky-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-6 h-6 lg:w-7 lg:h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-white/15 text-white'
                        : `${style.softBgClass} ${style.iconColorClass}`
                    }`}
                  >
                    <CategoryIcon category={cat} className="w-3.5 h-3.5" />
                  </span>
                  <span className="lg:truncate">{cat}</span>
                </span>
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    isActive ? 'text-sky-200' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenManageCategories}
              title="Edit Jenis Dokumentasi (Admin)"
              className="lg:hidden shrink-0 inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}
        </nav>

        <div className="hidden lg:flex mt-4 pt-3 border-t border-slate-100 px-2 items-center justify-between text-xs text-slate-500">
          <span className="truncate">Seret foto untuk pindah kategori</span>
          <button
            type="button"
            onClick={onOpenLogin}
            title={isAdmin ? 'Kelola Admin' : 'Login Admin'}
            className="text-slate-400 hover:text-sky-700 transition-colors shrink-0 ml-2 cursor-pointer"
          >
            <Shield className={`w-3.5 h-3.5 ${isAdmin ? 'text-emerald-600' : ''}`} />
          </button>
        </div>
      </div>
    </aside>
  );
}

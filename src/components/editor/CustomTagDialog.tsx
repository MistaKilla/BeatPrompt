import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { availableTags } from '@/lib/project';
import { TAG_COLOR_SWATCHES, nextTagColor } from '@/lib/tags';
import { useProjectStore } from '@/store/projectStore';
import { useUiStore } from '@/store/uiStore';

export function CustomTagDialog() {
  const project = useProjectStore((state) => state.project);
  const addCustomTag = useProjectStore((state) => state.addCustomTag);
  const activeModal = useUiStore((state) => state.activeModal);
  const closeModal = useUiStore((state) => state.closeModal);
  const isOpen = activeModal === 'custom-tag' && project !== null;

  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(TAG_COLOR_SWATCHES[0]);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setError(null);
    setColor(project ? nextTagColor(availableTags(project)) : TAG_COLOR_SWATCHES[0]);
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isOpen, project]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeModal]);

  if (!isOpen) return null;

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const trackId = addCustomTag(name, color);
    if (!trackId) {
      setError('Enter a name that is not used by another tag yet.');
      return;
    }
    closeModal();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-tag-title"
        className="panel w-full max-w-sm p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="custom-tag-title" className="text-sm font-semibold">
              New custom tag
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">
              The tag is saved with the project and gets its own lane.
            </p>
          </div>
          <button
            type="button"
            className="rounded-lg p-1 text-muted hover:bg-elevated hover:text-ink"
            onClick={closeModal}
            aria-label="Close dialog"
          >
            <X className="size-4" />
          </button>
        </div>

        <label className="mb-1 block text-[11px] font-medium text-muted" htmlFor="tag-name">
          Tag name
        </label>
        <input
          id="tag-name"
          ref={inputRef}
          className="input mb-3 w-full"
          value={name}
          maxLength={40}
          placeholder="e.g. Crowd reaction"
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
        />

        <p className="mb-1 text-[11px] font-medium text-muted">Color</p>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {TAG_COLOR_SWATCHES.map((swatch) => (
            <button
              key={swatch}
              type="button"
              className={`size-6 rounded-full border-2 transition-transform ${
                color === swatch ? 'scale-110 border-ink' : 'border-transparent hover:scale-105'
              }`}
              style={{ backgroundColor: swatch }}
              onClick={() => setColor(swatch)}
              aria-label={`Use color ${swatch}`}
              aria-pressed={color === swatch}
            />
          ))}
        </div>

        {error ? <p className="mb-3 text-[11px] text-danger">{error}</p> : null}

        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="btn" onClick={closeModal}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            <Plus className="size-4" />
            Create tag
          </button>
        </div>
      </form>
    </div>
  );
}

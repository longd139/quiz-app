import { useRef, useState, useId } from 'react';

const MODAL_TEXT_SIZES = [
  { label: 'Nhỏ', cls: 'text-sm leading-relaxed' },
  { label: 'Vừa', cls: 'text-base leading-relaxed' },
  { label: 'Lớn', cls: 'text-lg leading-loose' },
];

/**
 * Reusable reading passage container with a button to open an enlarged
 * native modal `<dialog>` for comfortable reading of long passages.
 */
export default function ReadingPassageBox({
  passage = '',
  htmlContent = '',
  title = 'Đoạn văn / Bài đọc',
  className = '',
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [sizeIdx, setSizeIdx] = useState(1);

  if (!passage && !htmlContent) return null;

  const openModal = () => {
    dialogRef.current?.showModal();
  };

  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current) {
      dialogRef.current?.close();
    }
  };

  const bodyNode = htmlContent ? (
    <div
      className="whitespace-pre-wrap [overflow-wrap:anywhere]"
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  ) : (
    <div className="whitespace-pre-wrap [overflow-wrap:anywhere]">{passage}</div>
  );

  return (
    <>
      <div
        className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-4 ${className}`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </span>
          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-3.5"
              aria-hidden="true"
            >
              <path d="M15 3h6v6" />
              <path d="m21 3-7 7" />
              <path d="M9 21H3v-6" />
              <path d="m3 21 7-7" />
            </svg>
            <span>Phóng to</span>
          </button>
        </div>

        <div className="max-h-64 overflow-y-auto pr-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {bodyNode}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        closedby="any"
        onClick={handleBackdropClick}
        className="m-auto w-[94vw] max-w-4xl max-h-[88dvh] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-0 shadow-2xl overscroll-contain backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-slate-950/65 backdrop:backdrop-blur-xs open:flex open:flex-col"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 shrink-0">
          <h1 id={titleId} className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {title}
          </h1>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
              <button
                type="button"
                aria-label="Thu nhỏ chữ"
                disabled={sizeIdx === 0}
                onClick={() => setSizeIdx((i) => Math.max(0, i - 1))}
                className="px-2 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                A-
              </button>
              <span className="px-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {MODAL_TEXT_SIZES[sizeIdx].label}
              </span>
              <button
                type="button"
                aria-label="Phóng to chữ"
                disabled={sizeIdx === MODAL_TEXT_SIZES.length - 1}
                onClick={() => setSizeIdx((i) => Math.min(MODAL_TEXT_SIZES.length - 1, i + 1))}
                className="px-2 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                A+
              </button>
            </div>

            <form method="dialog">
              <button
                type="submit"
                autoFocus
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Đóng
              </button>
            </form>
          </div>
        </div>

        <div
          className={`flex-1 overflow-y-auto p-5 sm:p-7 text-slate-700 dark:text-slate-200 ${MODAL_TEXT_SIZES[sizeIdx].cls}`}
        >
          {bodyNode}
        </div>
      </dialog>
    </>
  );
}

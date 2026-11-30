import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuiz } from '../App';
import { getCollectionName } from '../data/storage';

/**
 * Split a combined reading-passage + question prompt into separate parts
 * when the prompt starts with a long passage followed by `\n\n` and the question.
 */
function splitPassageAndQuestion(rawPrompt = '') {
  const normalized = String(rawPrompt).replace(/\r\n/g, '\n');
  const lastBreak = normalized.lastIndexOf('\n\n');
  if (lastBreak >= 300) {
    return {
      passage: normalized.slice(0, lastBreak).trim(),
      questionText: normalized.slice(lastBreak + 2).trim(),
    };
  }
  return {
    passage: '',
    questionText: normalized.trim(),
  };
}

/**
 * Document/Study view for browsing a quiz set's questions and suggested answers
 * without entering timed/scored practice mode.
 */
export default function StudyView() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { data } = useQuiz();

  const testIndex = useMemo(
    () => (data.tests || []).findIndex((t) => String(t.id) === String(testId)),
    [data.tests, testId]
  );
  const test = testIndex >= 0 ? data.tests[testIndex] : null;
  const questions = test?.questions || [];
  const total = questions.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const safeIndex = total > 0 ? Math.min(currentIndex, total - 1) : 0;
  const currentQuestion = total > 0 ? questions[safeIndex] : null;
  const { passage, questionText } = useMemo(
    () => splitPassageAndQuestion(currentQuestion?.prompt || ''),
    [currentQuestion?.prompt]
  );
  const collName = test ? getCollectionName(data.collections, test.collectionId) : '';

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => Math.min(Math.max(0, total - 1), prev + 1));
  }, [total]);

  const handleBackToCollection = useCallback(() => {
    navigate('/', {
      state: test?.collectionId ? { selectedCollectionId: test.collectionId } : undefined,
    });
  }, [navigate, test?.collectionId]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goPrev, goNext]);

  if (!test) {
    return (
      <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2">
          Không tìm thấy tài liệu đề thi
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Đề thi này có thể đã bị xóa hoặc đường dẫn không hợp lệ.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-4 py-2 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
        >
          &larr; Quay lại Kho đề thi
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm min-h-[calc(100dvh-11rem)]">
      {/* Top Header */}
      <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 px-3 sm:px-4 py-2.5">
        <button
          type="button"
          onClick={handleBackToCollection}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Đề của môn này</span>
        </button>

        <div className="min-w-0 flex-1 flex items-center gap-2">
          {collName && (
            <span className="hidden sm:inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
              {collName}
            </span>
          )}
          <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
            {test.name}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {total > 0 && (
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-expanded={mobileNavOpen}
              aria-controls="study-mobile-question-list"
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <span>Câu {safeIndex + 1}/{total}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/practice-setup', { state: { preSelectIdx: testIndex } })}
            className="rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-3 py-1.5 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Luyện tập
          </button>
        </div>
      </header>

      {/* Mobile collapsible question list */}
      {mobileNavOpen && total > 0 && (
        <nav
          id="study-mobile-question-list"
          aria-label="Danh sách câu hỏi"
          className="lg:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-3"
        >
          <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
            {questions.map((q, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={q.id || idx}
                  type="button"
                  aria-label={`Câu ${idx + 1}`}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setMobileNavOpen(false);
                  }}
                  className={`h-8 rounded-lg text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Main Split Body */}
      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Danh sách câu
            </h2>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {total > 0 ? `${safeIndex + 1}/${total}` : '0/0'}
            </span>
          </div>

          {total > 0 ? (
            <nav aria-label="Danh sách câu hỏi" className="grid grid-cols-5 gap-1.5">
              {questions.map((q, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={q.id || idx}
                    type="button"
                    aria-label={`Câu ${idx + 1}`}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-8 rounded-lg text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 dark:hover:text-indigo-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </nav>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">Chưa có câu hỏi.</p>
          )}
        </aside>

        {/* Question & Suggested Answers Panel */}
        <section
          aria-label="Nội dung câu hỏi và đáp án"
          className="flex-1 min-w-0 p-4 sm:p-6 overflow-y-auto"
        >
          {currentQuestion ? (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold tabular-nums">
                  Câu {safeIndex + 1} / {total}
                </span>
                {(currentQuestion.correctIndices?.length || 0) > 1 && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200">
                    Chọn nhiều đáp án
                  </span>
                )}
              </div>

              {/* Passage (scrollable when long, matching Ask4Help Study layout) */}
              {passage && (
                <div className="max-h-72 overflow-y-auto rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 p-4 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {passage}
                </div>
              )}

              {/* Question Prompt */}
              <div className="flex items-start gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-[13px] font-bold text-indigo-600 dark:text-indigo-300 tabular-nums">
                  {safeIndex + 1}
                </span>
                <p className="min-w-0 flex-1 whitespace-pre-wrap pt-1 text-[15px] font-medium leading-relaxed text-slate-900 dark:text-slate-100 [overflow-wrap:anywhere]">
                  {questionText}
                </p>
              </div>

              {/* Suggested Answers */}
              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                  Đáp án gợi ý
                </h2>
                <ul className="grid gap-2">
                  {(currentQuestion.options || []).map((opt, oi) => {
                    const isCorrect = (currentQuestion.correctIndices || []).includes(oi);
                    const label = opt.label || String.fromCharCode(65 + oi);
                    return (
                      <li
                        key={`${label}-${oi}`}
                        className={`flex min-h-11 items-start gap-3 rounded-xl px-3.5 py-2.5 text-sm border transition-colors ${
                          isCorrect
                            ? 'bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-500/70 text-slate-900 dark:text-slate-100 font-medium'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                            isCorrect
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {label}
                        </span>
                        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                          {opt.text}
                        </span>
                        {isCorrect && (
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                            <span aria-hidden="true">&#10003;</span> Gợi ý
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Explanation */}
              {currentQuestion.explanation && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 sm:p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-1">
                    Giải thích
                  </div>
                  <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-100 whitespace-pre-wrap leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Đề thi này chưa có câu hỏi nào.
            </div>
          )}
        </section>
      </div>

      {/* Bottom Navigation Footer */}
      {total > 0 && (
        <footer className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 px-4 py-2.5">
          <button
            type="button"
            onClick={goPrev}
            disabled={safeIndex === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <span aria-hidden="true">&larr;</span> Câu trước
          </button>

          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            {safeIndex + 1} / {total}
          </span>

          <button
            type="button"
            onClick={goNext}
            disabled={safeIndex >= total - 1}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            Câu tiếp <span aria-hidden="true">&rarr;</span>
          </button>
        </footer>
      )}
    </div>
  );
}

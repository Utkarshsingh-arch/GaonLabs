import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Download,
  ExternalLink,
  PanelLeft,
  Terminal,
  X,
} from 'lucide-react';
import { EngineeringLayout } from '../components/EngineeringLayout';
import { PracticeCompilerPanel } from '../components/PracticeCompilerPanel';
import {
  BUNDLED_COURSES,
  buildCourseViewerUrl,
  getBundledCourseById,
} from '../data/courseMaterialsRegistry';
import { getDemoSession } from '../../../services/demoAuth';

export const CourseMaterialViewerPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const profile = getDemoSession();
  const studentId = profile?.email || 'student@gaonlabs.demo';

  const courseId = searchParams.get('course') || 'embedded-c';
  const course = getBundledCourseById(courseId) || BUNDLED_COURSES[0];
  const requestedFile = searchParams.get('file') || course.entryFile;
  const downloadFileName = requestedFile.split('/').pop() || `${course.id}.html`;

  const currentChapterIndex = course.chapters.findIndex((c) => c.file === requestedFile);
  const prevChapter =
    currentChapterIndex > 0 ? course.chapters[currentChapterIndex - 1] : undefined;
  const nextChapter =
    currentChapterIndex >= 0 && currentChapterIndex + 1 < course.chapters.length
      ? course.chapters[currentChapterIndex + 1]
      : undefined;

  const isSourceCodeFile =
    requestedFile.endsWith('.c') ||
    requestedFile.endsWith('.h') ||
    requestedFile.endsWith('.md') ||
    requestedFile.endsWith('Makefile');

  const assetUrl = `${course.basePath}/${requestedFile}`;

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  // Collapsible Topics panel defaults closed so the Main Resource gets major space (~70–100%)
  const [showChapters, setShowChapters] = useState<boolean>(false);
  const [showCompiler, setShowCompiler] = useState<boolean>(true);
  const [sourceText, setSourceText] = useState<string>('');
  const [loadingSource, setLoadingSource] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!isSourceCodeFile) {
      setSourceText('');
      return;
    }
    let cancelled = false;
    setLoadingSource(true);
    fetch(assetUrl)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('Failed to load file'))))
      .then((txt) => {
        if (!cancelled) setSourceText(txt);
      })
      .catch(() => {
        if (!cancelled) setSourceText('// Unable to load source file preview.');
      })
      .finally(() => {
        if (!cancelled) setLoadingSource(false);
      });
    return () => {
      cancelled = true;
    };
  }, [assetUrl, isSourceCodeFile]);

  const handleIframeLoad = () => {
    try {
      const doc = iframeRef.current?.contentDocument;
      if (!doc || !doc.head) return;
      const existing = doc.getElementById('gaonlabs-iframe-alignment');
      if (existing) existing.remove();

      const style = doc.createElement('style');
      style.id = 'gaonlabs-iframe-alignment';
      style.textContent = `
        nav.sidebar, .sidebar, #sidebar, #sidebar-resize-handle, .sidebar-toggle, .menu-toggle {
          display: none !important;
        }
        html, body {
          display: block !important;
          height: auto !important;
          overflow-y: auto !important;
          overflow-x: hidden !important;
          width: 100% !important;
          margin: 0 !important;
        }
        .app-container {
          display: block !important;
          width: 100% !important;
        }
        main.main-content, .main-content, .book-container {
          margin-left: 0 !important;
          width: 100% !important;
          max-width: 100% !important;
          padding: 1.25rem 1.75rem !important;
        }
        .book-page, .content-card {
          max-width: 100% !important;
          width: 100% !important;
          margin: 0 auto !important;
        }
        pre {
          max-width: 100% !important;
          overflow-x: auto !important;
          white-space: pre-wrap !important;
          word-break: break-word !important;
        }
        table {
          display: block !important;
          max-width: 100% !important;
          overflow-x: auto !important;
        }
      `;
      doc.head.appendChild(style);
    } catch {
      // Safe fallback
    }
  };

  const handleCopy = async () => {
    if (sourceText && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(sourceText).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  return (
    <EngineeringLayout
      fullWidth
      defaultSidebarCollapsed
      breadcrumbs={[
        { label: 'Study Resources', to: '/engineering/resources' },
        { label: course.shortTitle },
      ]}
      backTo={{ label: 'Back to Study Resources', path: '/engineering/resources' }}
      title={course.title}
      subtitle={course.tagline}
      headerRight={
        <div className="flex items-center gap-2 flex-wrap">
          <a
            href={assetUrl}
            download={downloadFileName}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FA9C4D] hover:bg-[#e5893c] text-white text-xs font-extrabold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Resource</span>
          </a>
          <a
            href={assetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EFECE6] bg-[#FFFFFF] hover:bg-[#FAF5EF] text-xs font-bold text-[#352F2A]"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#FA9C4D]" />
            <span>Open Fullscreen</span>
          </a>
        </div>
      }
    >
      {/* Top Course Switcher + Collapsible Topics Drawer Trigger + Compiler Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] p-3">
        <div className="flex flex-wrap gap-1.5">
          {BUNDLED_COURSES.map((c) => {
            const active = c.id === course.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSearchParams({ course: c.id, file: c.entryFile })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  active
                    ? 'bg-[#FA9C4D] text-white border-[#FA9C4D]'
                    : 'bg-[#FBFAF9] text-[#636160] border-[#EFECE6] hover:border-[#FFD9B8]'
                }`}
              >
                {c.shortTitle}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setShowChapters((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
              showChapters
                ? 'bg-[#FFEEDD] text-[#D47220] border-[#FFD9B8]'
                : 'bg-[#FBFAF9] text-[#352F2A] border-[#EFECE6] hover:border-[#FFD9B8]'
            }`}
          >
            <PanelLeft className="w-3.5 h-3.5 text-[#FA9C4D]" />
            <span>
              Topics ({course.chapters.length}) {showChapters ? '▾' : '▸'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowCompiler((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
              showCompiler
                ? 'bg-[#CEECDA]/60 text-[#246A42] border-[#A7DFC0]'
                : 'bg-[#FBFAF9] text-[#352F2A] border-[#EFECE6] hover:border-[#FFD9B8]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>{showCompiler ? 'Hide Compiler' : 'Show Compiler'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Topics Drawer Overlay (never crushes main resource reader width) */}
      {showChapters && (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#FFD9B8] shadow-soft-md p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#D47220]">
              Select Topic / File ({course.shortTitle})
            </div>
            <button
              type="button"
              onClick={() => setShowChapters(false)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#636160] hover:text-[#352F2A]"
            >
              <X className="w-4 h-4" />
              <span>Collapse</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-72 overflow-y-auto pr-1">
            {course.chapters.map((ch) => {
              const selected = ch.file === requestedFile;
              return (
                <Link
                  key={ch.id}
                  to={buildCourseViewerUrl(course.id, ch.file)}
                  onClick={() => setShowChapters(false)}
                  className={`block px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    selected
                      ? 'bg-[#FFEEDD] text-[#D47220] font-bold border-[#FFD9B8]'
                      : 'bg-[#FBFAF9] text-[#636160] border-[#EFECE6] hover:border-[#FFD9B8] hover:text-[#352F2A]'
                  }`}
                >
                  <div className="text-[9px] uppercase tracking-wider opacity-70">
                    {ch.moduleGroup}
                  </div>
                  <div className="truncate">{ch.label}</div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Spacious Major Main Resource + Optional Right Compiler Column */}
      <div className="flex flex-col xl:flex-row gap-4 items-start">
        {/* Main Resource Reader (Occupies ~68–100% width) */}
        <div className="flex-1 min-w-0 w-full bg-[#FFFFFF] rounded-2xl border border-[#EFECE6] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#EFECE6] bg-[#FBFAF9] flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-[#352F2A] min-w-0">
              {isSourceCodeFile ? (
                <Code2 className="w-4 h-4 text-[#FA9C4D] shrink-0" />
              ) : (
                <BookOpen className="w-4 h-4 text-[#FA9C4D] shrink-0" />
              )}
              <span className="font-mono text-[11px] truncate">{requestedFile}</span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {prevChapter && (
                <Link
                  to={buildCourseViewerUrl(course.id, prevChapter.file)}
                  className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg border border-[#EFECE6] bg-[#FFFFFF] text-[11px] font-bold text-[#352F2A] hover:bg-[#FAF5EF]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </Link>
              )}
              {nextChapter && (
                <Link
                  to={buildCourseViewerUrl(course.id, nextChapter.file)}
                  className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg border border-[#EFECE6] bg-[#FFFFFF] text-[11px] font-bold text-[#352F2A] hover:bg-[#FAF5EF]"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              )}
              {isSourceCodeFile && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#EFECE6] bg-[#FFFFFF] text-[11px] font-bold text-[#352F2A]"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#246A42]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              )}
              <a
                href={assetUrl}
                download={downloadFileName}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFEEDD] hover:bg-[#FFD9B8] text-[#D47220] text-[11px] font-bold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            </div>
          </div>

          {isSourceCodeFile ? (
            <div className="p-5 bg-[#24201D] text-[#FAF5EF] h-[740px] overflow-auto">
              {loadingSource ? (
                <div className="text-xs text-[#9E9B97] font-mono">Loading source file...</div>
              ) : (
                <pre className="text-xs font-mono leading-relaxed whitespace-pre-wrap">
                  <code>{sourceText}</code>
                </pre>
              )}
            </div>
          ) : (
            <iframe
              ref={iframeRef}
              onLoad={handleIframeLoad}
              key={assetUrl}
              src={assetUrl}
              title={`${course.title} — ${requestedFile}`}
              className="w-full h-[740px] border-0 bg-[#FFFFFF] block"
            />
          )}
        </div>

        {/* Dynamic Practice & Compiler Column (~380px on xl, full width when stacked below) */}
        {showCompiler && (
          <div className="w-full xl:w-[390px] shrink-0">
            <PracticeCompilerPanel
              studentId={studentId}
              practiceKey={`course:${course.id}:${requestedFile}`}
              title="Dynamic Practice Compiler"
              initialCode={requestedFile.endsWith('.c') && sourceText ? sourceText : undefined}
              compact
            />
          </div>
        )}
      </div>
    </EngineeringLayout>
  );
};

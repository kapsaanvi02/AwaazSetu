import React from 'react';
import { AlertCircle, CheckCircle2, FileText, Lock } from 'lucide-react';
import type { FormFieldSchema, FormSchema, PageImagePreview } from '../types/forms';

interface OriginalDocumentOverlayPreviewProps {
  schema: FormSchema;
  formValues: Record<string, string>;
  pageImages: PageImagePreview[];
  currentFieldId?: string;
  lastEditedFieldId?: string | null;
  onSelectField?: (fieldId: string) => void;
}

export const OriginalDocumentOverlayPreview: React.FC<OriginalDocumentOverlayPreviewProps> = ({
  schema,
  formValues,
  pageImages,
  currentFieldId,
  lastEditedFieldId,
  onSelectField,
}) => {
  const fillableFields = schema.fields.filter(
    (f) => !f.officialOnly && f.type !== 'official_use' && f.type !== 'signature_area'
  );
  const completedCount = fillableFields.filter((f) => Boolean((formValues[f.id] || '').trim())).length;

  // DOCX Live Preview: render extracted DOCX headings, paragraphs, and tables with live filled cells
  if (schema.sourceKind === 'uploaded_docx' && schema.docxBlocks && schema.docxBlocks.length > 0) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <span className="font-medium text-orange-300">
            Document progress: {completedCount} of {fillableFields.length} fields completed
          </span>
          <span className="text-slate-400">Original Word Document Layout</span>
        </div>

        <div className="rounded-2xl bg-white text-slate-900 p-5 sm:p-6 space-y-4 max-h-[560px] overflow-y-auto shadow-inner">
          {schema.docxBlocks.map((block, bIdx) => {
            if (block.kind === 'heading') {
              return (
                <h3 key={bIdx} className="text-sm sm:text-base font-bold text-slate-900 border-b border-slate-200 pb-1">
                  {block.text}
                </h3>
              );
            }

            if (block.kind === 'paragraph') {
              const linkedField = block.fieldId
                ? schema.fields.find((f) => f.id === block.fieldId)
                : undefined;
              const val = linkedField ? (formValues[linkedField.id] || '').trim() : '';
              const isRecent = linkedField && lastEditedFieldId === linkedField.id;
              const isCurrent = linkedField && currentFieldId === linkedField.id;

              return (
                <div
                  key={bIdx}
                  onClick={() => linkedField && onSelectField?.(linkedField.id)}
                  className={`text-xs sm:text-sm leading-relaxed rounded-lg px-2 py-1 transition-all ${
                    linkedField ? 'cursor-pointer' : ''
                  } ${
                    isCurrent
                      ? 'bg-orange-100 ring-2 ring-orange-500'
                      : isRecent
                        ? 'bg-emerald-100 ring-2 ring-emerald-500'
                        : ''
                  }`}
                >
                  <span>{block.text}</span>
                  {linkedField && val && (
                    <span className="ml-2 inline-block px-2 py-0.5 rounded bg-blue-50 border border-blue-300 text-blue-900 font-semibold">
                      {val}
                    </span>
                  )}
                </div>
              );
            }

            if (block.kind === 'table' && block.rows) {
              return (
                <div key={bIdx} className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-300 text-xs">
                    <tbody>
                      {block.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => {
                            const linked = cell.fieldId
                              ? schema.fields.find((f) => f.id === cell.fieldId)
                              : undefined;
                            const val = linked ? (formValues[linked.id] || '').trim() : '';
                            const isRecent = linked && lastEditedFieldId === linked.id;
                            const isCurrent = linked && currentFieldId === linked.id;

                            return (
                              <td
                                key={cIdx}
                                onClick={() => linked && onSelectField?.(linked.id)}
                                className={`border border-slate-300 px-2.5 py-2 align-top ${
                                  linked ? 'cursor-pointer min-w-[130px]' : 'bg-slate-50 font-medium text-slate-700'
                                } ${
                                  isCurrent
                                    ? 'bg-orange-50 ring-2 ring-inset ring-orange-500'
                                    : isRecent
                                      ? 'bg-emerald-50 ring-2 ring-inset ring-emerald-500'
                                      : ''
                                }`}
                              >
                                {linked ? (
                                  val ? (
                                    <span className="text-blue-900 font-semibold break-words">{val}</span>
                                  ) : (
                                    <span className="text-slate-400 italic">
                                      {cell.text || 'Pending answer...'}
                                    </span>
                                  )
                                ) : (
                                  <span>{cell.text}</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }

            return null;
          })}
        </div>
      </div>
    );
  }

  // PDF / Image Live Overlay Preview
  const unmappedFilledFields = fillableFields.filter((f) => !f.bbox && (formValues[f.id] || '').trim());
  const reviewNeededFields = fillableFields.filter((f) => f.needsReview || !f.bbox);

  if (pageImages.length === 0) {
    return (
      <div className="py-10 text-center space-y-2 rounded-2xl bg-[#0D0D20] border border-white/10 p-4">
        <FileText className="w-8 h-8 text-slate-400 mx-auto" />
        <p className="text-sm font-medium text-white">{schema.title}</p>
        <p className="text-xs text-slate-400 max-w-xs mx-auto">
          {schema.sourceKind === 'demo_online'
            ? `Online demonstration form (${schema.issuerLabel}). Use Filled Preview to inspect and edit every field.`
            : 'Original page preview unavailable in this view. Answers are mapped and ready for export.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span className="font-medium text-orange-300 tabular-nums">
          Document progress: {completedCount} of {fillableFields.length} fields completed
        </span>
        <span className="text-slate-400">Click any highlighted box to edit</span>
      </div>

      <div className="space-y-4 max-h-[580px] overflow-y-auto pr-1">
        {pageImages.map((pageImg) => {
          const pageFields = schema.fields.filter((f) => (f.page || 1) === pageImg.page && Boolean(f.bbox));

          return (
            <div key={pageImg.page} className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  Original Page {pageImg.page} of {pageImages.length}
                </span>
                <span>{pageFields.length} positioned field(s)</span>
              </div>

              <div className="relative w-full rounded-xl overflow-hidden border border-white/15 bg-white shadow-lg">
                <img
                  src={pageImg.dataUrl}
                  alt={`Uploaded document page ${pageImg.page}`}
                  className="w-full h-auto block select-none"
                />

                {/* Live Interactive Field Overlays */}
                <div className="absolute inset-0">
                  {pageFields.map((field: FormFieldSchema) => {
                    if (!field.bbox) return null;
                    const val = (formValues[field.id] || '').trim();
                    const isCurrent = currentFieldId === field.id;
                    const isRecent = lastEditedFieldId === field.id && Boolean(val);
                    const isOfficial = Boolean(field.officialOnly || field.type === 'official_use');
                    const isSignature = field.type === 'signature_area';

                    const style: React.CSSProperties = {
                      left: `${Math.max(0, Math.min(94, field.bbox.nx * 100))}%`,
                      top: `${Math.max(0, Math.min(96, field.bbox.ny * 100))}%`,
                      width: `${Math.max(8, Math.min(98 - field.bbox.nx * 100, field.bbox.nWidth * 100))}%`,
                      minHeight: `${Math.max(2.6, field.bbox.nHeight * 100)}%`,
                    };

                    if (isOfficial) {
                      return (
                        <div
                          key={field.id}
                          style={style}
                          title="Official Use Only — Reserved"
                          className="absolute flex items-center gap-1 px-1 rounded bg-amber-500/15 border border-amber-500/40 text-[9px] font-semibold text-amber-800 pointer-events-none"
                        >
                          <Lock className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">Official Only</span>
                        </div>
                      );
                    }

                    if (isSignature) {
                      return (
                        <div
                          key={field.id}
                          style={style}
                          className="absolute flex items-center px-1 rounded border border-dashed border-slate-400/70 bg-slate-200/30 text-[9px] text-slate-600 pointer-events-none"
                        >
                          <span className="truncate">Manual Signature</span>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={field.id}
                        type="button"
                        onClick={() => onSelectField?.(field.id)}
                        style={style}
                        title={`${field.label}${val ? `: ${val}` : ' (Pending)'}`}
                        className={`absolute text-left px-1.5 py-0.5 rounded transition-all cursor-pointer flex items-center overflow-hidden ${
                          isCurrent
                            ? 'bg-orange-400/25 border-2 border-orange-500 ring-2 ring-orange-400/40'
                            : isRecent
                              ? 'bg-emerald-400/25 border-2 border-emerald-500 ring-2 ring-emerald-400/40'
                              : val
                                ? 'bg-blue-500/12 border border-blue-600/45 hover:bg-blue-500/20'
                                : 'bg-amber-300/10 border border-dashed border-slate-400/60 hover:border-orange-500'
                        }`}
                      >
                        {val ? (
                          <span className="text-[10px] sm:text-[11px] leading-tight font-bold text-blue-950 truncate">
                            {val}
                          </span>
                        ) : isCurrent ? (
                          <span className="text-[9px] font-semibold text-orange-800 truncate">
                            Answering...
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Honest display for fields without reliable coordinates */}
      {(unmappedFilledFields.length > 0 || reviewNeededFields.length > 0) && (
        <div className="rounded-xl bg-[#0D0D20] border border-amber-400/25 p-3 space-y-2 text-xs">
          <div className="flex items-center gap-1.5 text-amber-300 font-medium">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {reviewNeededFields.length} field(s) have uncertain coordinates and are shown in Filled Preview / Addendum
            </span>
          </div>
          {unmappedFilledFields.map((f) => (
            <div key={f.id} className="flex items-center justify-between gap-2 text-[11px] text-slate-200 bg-white/5 rounded-lg px-2.5 py-1.5">
              <span className="truncate text-slate-400">{f.label}</span>
              <span className="font-medium text-emerald-300 truncate max-w-[55%] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                {formValues[f.id]}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

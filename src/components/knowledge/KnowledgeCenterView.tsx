import React, { useMemo, useRef, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  FileType,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  DocumentFileType,
  KnowledgeCategory,
  KnowledgeDocument,
} from '../../types/aps';
import { PageHeader, SemanticStatusLabel } from '../ui/IndustrialPrimitives';
import { notifyServerDocumentUpload } from '../../services/apsStore';

const CATEGORIES: KnowledgeCategory[] = [
  'Customer Programs',
  'BOM',
  'Materials',
  'Production Procedures',
  'Company Rules',
  'Capacity',
  'Other',
];

const ACCEPTED_EXTENSIONS = '.pdf,.xlsx,.xls,.csv,.docx,.doc,.txt';

function detectFileType(fileName: string): DocumentFileType | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'PDF';
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) return 'Excel';
  if (lower.endsWith('.csv')) return 'CSV';
  if (lower.endsWith('.docx') || lower.endsWith('.doc')) return 'Word';
  if (lower.endsWith('.txt')) return 'TXT';
  return null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface KnowledgeCenterViewProps {
  documents: KnowledgeDocument[];
  onAddDocument: (doc: KnowledgeDocument) => void;
  onUpdateDocumentStatus: (id: string, status: KnowledgeDocument['status']) => void;
  onDeleteDocument: (id: string) => void;
}

export function KnowledgeCenterView({
  documents,
  onAddDocument,
  onUpdateDocumentStatus,
  onDeleteDocument,
}: KnowledgeCenterViewProps) {
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'All' | KnowledgeCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadCategory, setUploadCategory] = useState<KnowledgeCategory>('Customer Programs');
  const [uploadVersion, setUploadVersion] = useState('v1.0');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(documents[0]?.id ?? null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (selectedCategoryFilter !== 'All' && doc.category !== selectedCategoryFilter) return false;
      if (q) {
        const hay = `${doc.fileName} ${doc.category} ${doc.fileType} ${doc.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [documents, selectedCategoryFilter, searchQuery]);

  const selectedDoc = useMemo(
    () => documents.find((d) => d.id === selectedDocId) ?? filteredDocs[0] ?? null,
    [documents, selectedDocId, filteredDocs]
  );

  const processFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);

    const fileArray = Array.from(files);
    for (const file of fileArray) {
      const detected = detectFileType(file.name);
      if (!detected) {
        setUploadError(
          `Unsupported file format "${file.name}". Allowed formats: PDF, Excel (.xlsx/.xls), CSV, Word (.docx/.doc), TXT.`
        );
        continue;
      }

      const id = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const today = new Date().toISOString().slice(0, 10);

      const newDoc: KnowledgeDocument = {
        id,
        fileName: file.name,
        fileType: detected,
        category: uploadCategory,
        version: uploadVersion.trim() || 'v1.0',
        uploadDate: today,
        uploadedBy: 'APS Planner (Demo)',
        sizeLabel: formatFileSize(file.size),
        status: 'Uploaded',
        summary: `Uploaded ${detected} document categorized under ${uploadCategory}. Demo client-side ingestion preview ready for Supabase Storage and OpenAI GPT-6.3 Astra indexing.`,
        extractedPreview: [
          { field: 'Detected Format', value: detected },
          { field: 'Assigned Category', value: uploadCategory },
          { field: 'File Size', value: formatFileSize(file.size) },
          { field: 'Pipeline Mode', value: 'Demo Local Preview (Supabase Storage pending)' },
        ],
      };

      onAddDocument(newDoc);
      setSelectedDocId(id);

      void notifyServerDocumentUpload({
        name: file.name,
        category: uploadCategory,
        sizeBytes: file.size,
      });

      // Simulated demo ingestion sequence
      window.setTimeout(() => onUpdateDocumentStatus(id, 'Parsing'), 550);
      window.setTimeout(() => onUpdateDocumentStatus(id, 'Demo Indexed'), 1450);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    processFiles(e.dataTransfer.files);
  };

  const renderFileIcon = (type: DocumentFileType) => {
    if (type === 'Excel' || type === 'CSV') {
      return <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />;
    }
    if (type === 'PDF') {
      return <FileText className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />;
    }
    return <FileType className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />;
  };

  const statusTone = (status: KnowledgeDocument['status']) => {
    if (status === 'Demo Indexed') return 'good';
    if (status === 'Parsing' || status === 'Uploaded') return 'info';
    return 'warn';
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <PageHeader
        title="Knowledge Center"
        subtitle="Central repository for customer programs, BOM tables, material schedules, SOPs, and plant capacity rules · Demo storage mode"
        actions={
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Document</span>
          </button>
        }
      />

      {/* Upload Dropzone & Categorization Bar */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Upload &amp; Categorize Operational Files
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Supports PDF, Excel (.xlsx/.xls), CSV, Word (.docx/.doc), and TXT. Files uploaded here are stored locally in demo mode until Supabase Storage is connected.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="kc-category" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Document Category
                </label>
                <select
                  id="kc-category"
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as KnowledgeCategory)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="kc-version" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Version Tag
                </label>
                <input
                  id="kc-version"
                  type="text"
                  value={uploadVersion}
                  onChange={(e) => setUploadVersion(e.target.value)}
                  placeholder="v1.0"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`border-2 border-dashed rounded-lg px-6 py-7 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-slate-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPTED_EXTENSIONS}
                onChange={(e) => {
                  processFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <Upload className="w-6 h-6 text-blue-700 mx-auto" aria-hidden="true" />
              <div className="mt-2.5 text-sm font-medium text-slate-900">
                Drop manufacturing documents here, or click to browse
              </div>
              <div className="mt-1 text-xs text-slate-500">
                PDF · Excel (.xlsx, .xls) · CSV · Word (.docx, .doc) · TXT — Assigned to{' '}
                <strong className="text-slate-700">{uploadCategory}</strong> ({uploadVersion || 'v1.0'})
              </div>
            </div>

            {uploadError && (
              <div className="mt-2.5 px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md flex items-center justify-between gap-2">
                <span>{uploadError}</span>
                <button
                  type="button"
                  onClick={() => setUploadError(null)}
                  className="text-red-500 hover:text-red-800"
                  aria-label="Dismiss error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              selectedCategoryFilter === 'All'
                ? 'bg-[#0B172A] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({documents.length})
          </button>
          {CATEGORIES.map((cat) => {
            const count = documents.filter((d) => d.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  selectedCategoryFilter === cat
                    ? 'bg-[#0B172A] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-[260px] shrink-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter documents..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* Document Repository Table + Structured Inspection Pane */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11.5px] font-medium text-slate-600">
                  <th className="py-3 px-4">File Name</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Version</th>
                  <th className="py-3 px-3">Uploaded</th>
                  <th className="py-3 px-4">Processing Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredDocs.map((doc) => {
                  const isSelected = selectedDoc?.id === doc.id;
                  return (
                    <tr
                      key={doc.id}
                      onClick={() => setSelectedDocId(doc.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {renderFileIcon(doc.fileType)}
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 truncate max-w-[260px]">
                              {doc.fileName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {doc.fileType} · {doc.sizeLabel} · {doc.uploadedBy}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {doc.category}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {doc.version}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {doc.uploadDate}
                      </td>
                      <td className="py-3 px-4">
                        <SemanticStatusLabel label={doc.status} tone={statusTone(doc.status)} />
                      </td>
                    </tr>
                  );
                })}
                {filteredDocs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No documents found in this category.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Document Structured Inspector */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          {selectedDoc ? (
            <>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{selectedDoc.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{selectedDoc.version}</span>
                  </div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 mt-1 break-all">
                    {selectedDoc.fileName}
                  </h3>
                  <div className="mt-2">
                    <SemanticStatusLabel
                      label={selectedDoc.status}
                      tone={statusTone(selectedDoc.status)}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteDocument(selectedDoc.id);
                    setSelectedDocId(null);
                  }}
                  className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                  title="Remove document from demo repository"
                  aria-label="Remove document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-800 mb-1">Document Summary</div>
                <p className="text-xs text-slate-600 leading-relaxed">{selectedDoc.summary}</p>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-800 mb-2">
                  Structured Extraction Preview (Demo)
                </div>
                <div className="border border-slate-200 rounded-md divide-y divide-slate-100 text-xs">
                  {selectedDoc.extractedPreview.map((row) => (
                    <div key={row.field} className="px-3 py-2.5 flex items-start justify-between gap-3">
                      <span className="text-slate-500 shrink-0">{row.field}</span>
                      <span className="text-slate-900 font-medium text-right">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 text-[11.5px] text-slate-500 space-y-1">
                <div className="flex justify-between">
                  <span>Upload Date</span>
                  <span className="font-mono text-slate-700">{selectedDoc.uploadDate}</span>
                </div>
                <div className="flex justify-between">
                  <span>Uploaded By</span>
                  <span className="text-slate-700">{selectedDoc.uploadedBy}</span>
                </div>
                <div className="flex justify-between">
                  <span>Future Storage Target</span>
                  <span className="font-mono text-slate-700">Supabase Storage</span>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              Select a document from the repository to inspect metadata and extracted fields.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

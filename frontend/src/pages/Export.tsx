import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, FileText, FileJson, Printer, Eye, AlertTriangle, CheckSquare, Square } from 'lucide-react';
import { PageHeader, Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

interface TimetableSlot {
  id: string;
  day: string;
  timeSlot: string;
  subjectName: string;
  subjectCode: string;
  subjectType: string;
  facultyId: string;
  facultyName: string;
  roomNumber: string;
  batchName: string;
  department: string;
  isLocked: boolean;
  isLab: boolean;
}

type ColumnKey = keyof TimetableSlot;

const ALL_COLUMNS: { key: ColumnKey; label: string }[] = [
  { key: 'day', label: 'Day' },
  { key: 'timeSlot', label: 'Time Slot' },
  { key: 'subjectCode', label: 'Subject Code' },
  { key: 'subjectName', label: 'Subject Name' },
  { key: 'subjectType', label: 'Type' },
  { key: 'facultyName', label: 'Faculty' },
  { key: 'roomNumber', label: 'Room' },
  { key: 'batchName', label: 'Batch' },
  { key: 'department', label: 'Department' },
  { key: 'isLab', label: 'Is Lab' },
];

function ls<T>(key: string, def: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
}

function downloadFile(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function slotsToCSV(slots: TimetableSlot[], cols: ColumnKey[]): string {
  const header = cols.map(c => ALL_COLUMNS.find(x => x.key === c)?.label || c).join(',');
  const rows = slots.map(s => cols.map(c => {
    const v = String(s[c]);
    return v.includes(',') ? `"${v}"` : v;
  }).join(','));
  return [header, ...rows].join('\n');
}

export default function ExportPage() {
  const navigate = useNavigate();
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [batchFilter, setBatchFilter] = useState('All');
  const [selectedCols, setSelectedCols] = useState<Set<ColumnKey>>(
    new Set(['day', 'timeSlot', 'subjectCode', 'subjectName', 'subjectType', 'facultyName', 'roomNumber', 'batchName'])
  );
  const [previewCount, setPreviewCount] = useState(10);

  useEffect(() => {
    const data = ls<TimetableSlot[]>('phase3_timetable', []);
    setSlots(data);
  }, []);

  const batches = ['All', ...Array.from(new Set(slots.map(s => s.batchName)))];
  const filtered = batchFilter === 'All' ? slots : slots.filter(s => s.batchName === batchFilter);
  const colList = Array.from(selectedCols);
  const previewRows = filtered.slice(0, previewCount);

  function toggleCol(key: ColumnKey) {
    setSelectedCols(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }

  function exportCSV() {
    if (filtered.length === 0) { toast.error('No data to export'); return; }
    const csv = slotsToCSV(filtered, colList);
    downloadFile(`timetable_${batchFilter}_${Date.now()}.csv`, csv, 'text/csv');
    toast.success('CSV downloaded');
  }

  function exportJSON() {
    if (filtered.length === 0) { toast.error('No data to export'); return; }
    const jsonStr = JSON.stringify(filtered, null, 2);
    downloadFile(`timetable_${batchFilter}_${Date.now()}.json`, jsonStr, 'application/json');
    toast.success('JSON downloaded');
  }

  function exportPrint() {
    window.print();
  }

  const hasGenerated = localStorage.getItem('phase3_timetable') !== null;

  return (
    <div>
      <PageHeader
        title="Export Timetable"
        description="Download or print the generated timetable in various formats"
      />

      {!hasGenerated && (
        <div className="mb-5 flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          No timetable generated yet.{' '}
          <button onClick={() => navigate('/ai-generation')} className="underline font-medium">Generate timetable first →</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
        {/* Controls */}
        <div className="lg:col-span-1 space-y-5">
          {/* Batch filter */}
          <div className="card">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Filter by Batch</h3>
            <select
              value={batchFilter}
              onChange={e => setBatchFilter(e.target.value)}
              className="input-field w-full text-sm"
            >
              {batches.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
            <p className="text-xs text-gray-400 mt-2">{filtered.length} slots selected</p>
          </div>

          {/* Column selector */}
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Columns</h3>
              <div className="flex gap-1">
                <button className="text-[10px] text-primary-600 hover:underline" onClick={() => setSelectedCols(new Set(ALL_COLUMNS.map(c => c.key)))}>All</button>
                <span className="text-gray-300">|</span>
                <button className="text-[10px] text-primary-600 hover:underline" onClick={() => setSelectedCols(new Set())}>None</button>
              </div>
            </div>
            <div className="space-y-1.5">
              {ALL_COLUMNS.map(col => (
                <button key={col.key} onClick={() => toggleCol(col.key)}
                  className="flex items-center gap-2 text-xs text-gray-600 w-full hover:text-gray-900 py-0.5">
                  {selectedCols.has(col.key) ? <CheckSquare className="w-3.5 h-3.5 text-primary-600 flex-shrink-0" /> : <Square className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" />}
                  {col.label}
                </button>
              ))}
            </div>
          </div>

          {/* Export buttons */}
          <div className="card space-y-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Export Format</h3>
            <button onClick={exportCSV}
              className="w-full flex items-center gap-3 py-2.5 px-3 rounded-lg border border-green-200 bg-green-50 text-green-700 text-sm font-medium hover:bg-green-100 transition-colors">
              <FileText className="w-4 h-4" /> CSV File
            </button>
            <button onClick={exportJSON}
              className="w-full flex items-center gap-3 py-2.5 px-3 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100 transition-colors">
              <FileJson className="w-4 h-4" /> JSON File
            </button>
            <button onClick={exportPrint}
              className="w-full flex items-center gap-3 py-2.5 px-3 rounded-lg border border-gray-200 bg-gray-50 text-gray-700 text-sm font-medium hover:bg-gray-100 transition-colors">
              <Printer className="w-4 h-4" /> Print / PDF
            </button>
          </div>
        </div>

        {/* Preview */}
        <div className="lg:col-span-3 card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Eye className="w-4 h-4 text-gray-400" />
              Preview
              <Badge variant="gray">{filtered.length} rows total</Badge>
            </h3>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              Showing
              <select className="border border-gray-200 rounded px-1 py-0.5" value={previewCount} onChange={e => setPreviewCount(Number(e.target.value))}>
                {[5, 10, 20, 50].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
              rows
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <Download className="w-10 h-10 text-gray-300 mb-3" />
              <p className="text-gray-500 text-sm">No data to preview</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200">
                    {colList.map(key => {
                      const col = ALL_COLUMNS.find(c => c.key === key);
                      return <th key={key} className="py-2 px-3 text-left font-semibold text-gray-500 whitespace-nowrap">{col?.label}</th>;
                    })}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((slot, i) => (
                    <tr key={slot.id} className={cn('border-b border-gray-50', i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50')}>
                      {colList.map(key => (
                        <td key={key} className="py-2 px-3 text-gray-700 whitespace-nowrap">
                          {key === 'isLab' ? (slot.isLab ? '✓' : '') : String(slot[key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length > previewCount && (
                <p className="text-[10px] text-gray-400 text-center mt-3 pb-1">…and {filtered.length - previewCount} more rows in the download</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

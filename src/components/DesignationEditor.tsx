import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  Designation,
  DesignationPrefix,
  DESIGNATION_PREFIXES,
} from '../types/workspace';
import { formatDesignation, parseDesignationInput } from '../utils/designation';

interface DesignationEditorProps {
  designation: Designation | null;
  tags: string[];
  onChangeDesignation: (next: Designation | null) => void;
  onChangeTags: (next: string[]) => void;
}

const PREFIX_KEYS: DesignationPrefix[] = ['i', 'n', 'b', 'e', 'c', 'r'];

export const DesignationEditor: React.FC<DesignationEditorProps> = ({
  designation,
  tags,
  onChangeDesignation,
  onChangeTags,
}) => {
  const [quickInput, setQuickInput] = useState('');
  const [tagDraft, setTagDraft] = useState('');

  const activePrefix: DesignationPrefix = designation?.prefix ?? 'i';
  const activeTag = designation?.tag ?? '';
  const activeOrder =
    designation?.order !== null && designation?.order !== undefined
      ? String(designation.order)
      : '';

  const updateParts = (
    prefix: DesignationPrefix,
    tag: string,
    orderStr: string
  ) => {
    const trimmedOrder = orderStr.trim();
    const parsedNum = trimmedOrder === '' ? null : Number(trimmedOrder);
    if (!tag.trim() && (parsedNum === null || Number.isNaN(parsedNum)) && !designation) {
      return;
    }
    onChangeDesignation({
      prefix,
      tag: tag.replace(/\s+/g, '-'),
      order: parsedNum !== null && !Number.isNaN(parsedNum) ? parsedNum : null,
    });
  };

  const handleQuickApply = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseDesignationInput(quickInput);
    if (parsed) {
      onChangeDesignation(parsed);
      setQuickInput('');
    }
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tagDraft.trim();
    if (!clean) return;
    if (!tags.includes(clean)) {
      onChangeTags([...tags, clean]);
    }
    setTagDraft('');
  };

  const removeTag = (t: string) => {
    onChangeTags(tags.filter((item) => item !== t));
  };

  const formatted = formatDesignation(designation);

  return (
    <div className="flex flex-col gap-4">
      {/* Prefix Selector + Manual Tag + Manual Order */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#57544D]">
            Designation Code
          </span>
          <div className="flex items-center gap-2">
            {formatted ? (
              <span className="font-mono text-xs font-medium text-[#234B82] tabular-nums">
                {formatted}
              </span>
            ) : (
              <span className="text-xs text-[#8E8A80]">None set</span>
            )}
            {designation && (
              <button
                type="button"
                onClick={() => onChangeDesignation(null)}
                className="text-xs text-[#7D7970] hover:text-[#B53D3D] underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Prefix buttons */}
        <div
          role="group"
          aria-label="Designation prefix"
          className="grid grid-cols-6 gap-1 rounded-lg bg-[#EAE8E1] p-1"
        >
          {PREFIX_KEYS.map((key) => {
            const meta = DESIGNATION_PREFIXES[key];
            const isSelected = designation?.prefix === key;
            return (
              <button
                key={key}
                type="button"
                title={`${key} = ${meta.label}`}
                onClick={() => updateParts(key, activeTag, activeOrder)}
                className={`flex min-h-[38px] flex-col items-center justify-center rounded-md px-1 py-1 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#FCFBF8] text-[#234B82] shadow-sm'
                    : 'text-[#57544D] hover:text-[#1A1917]'
                }`}
              >
                <span className="font-mono text-xs font-semibold">{key}</span>
                <span className="text-[10px] leading-tight truncate max-w-full">
                  {meta.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom tag & manual order number inputs */}
        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-7 flex flex-col gap-1">
            <label className="text-[11px] font-medium text-[#6B675E]">
              Custom tag
            </label>
            <input
              type="text"
              value={activeTag}
              onChange={(e) =>
                updateParts(activePrefix, e.target.value, activeOrder)
              }
              placeholder="e.g. story, act2"
              className="min-h-[40px] w-full rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-3 py-1.5 font-mono text-xs text-[#1A1917] placeholder:text-[#A5A197] focus:border-[#234B82] focus:outline-none"
            />
          </div>
          <div className="col-span-5 flex flex-col gap-1">
            <label className="text-[11px] font-medium text-[#6B675E]">
              Order #
            </label>
            <input
              type="number"
              step="any"
              value={activeOrder}
              onChange={(e) =>
                updateParts(activePrefix, activeTag, e.target.value)
              }
              placeholder="50"
              className="min-h-[40px] w-full rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-3 py-1.5 font-mono text-xs tabular-nums text-[#1A1917] placeholder:text-[#A5A197] focus:border-[#234B82] focus:outline-none"
            />
          </div>
        </div>

        {/* Quick string entry */}
        <form onSubmit={handleQuickApply} className="flex items-center gap-2">
          <input
            type="text"
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            placeholder="Quick type: i.story.50"
            aria-label="Quick type designation"
            className="min-h-[38px] flex-1 rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-3 py-1.5 font-mono text-xs text-[#1A1917] placeholder:text-[#A5A197] focus:border-[#234B82] focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[38px] rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-3 py-1.5 text-xs font-medium text-[#1A1917] hover:bg-[#EAE8E1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Parse
          </button>
        </form>
      </div>

      {/* Additional Freeform Tags */}
      <div className="flex flex-col gap-2 border-t border-[#E6E3DC] pt-3">
        <span className="text-xs font-medium text-[#57544D]">
          Additional Tags
        </span>
        <form onSubmit={handleAddTag} className="flex items-center gap-2">
          <input
            type="text"
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            placeholder="Add tag (e.g. scene, tension)"
            aria-label="Add tag"
            className="min-h-[38px] flex-1 rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-3 py-1.5 text-xs text-[#1A1917] placeholder:text-[#A5A197] focus:border-[#234B82] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-2.5 text-[#1A1917] hover:bg-[#EAE8E1] transition-colors cursor-pointer"
            aria-label="Add tag"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>

        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#57544D]">
            {tags.map((t, idx) => (
              <span key={t} className="inline-flex items-center gap-1">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-[#C2BEB5] mr-2">
                    ·
                  </span>
                )}
                <span>#{t}</span>
                <button
                  type="button"
                  onClick={() => removeTag(t)}
                  aria-label={`Remove tag ${t}`}
                  className="inline-flex h-5 w-5 items-center justify-center rounded text-[#8E8A80] hover:text-[#B53D3D] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

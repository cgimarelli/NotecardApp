import { Designation, DesignationPrefix, DESIGNATION_PREFIXES } from '../types/workspace';

export function formatDesignation(d: Designation | null | undefined): string {
  if (!d) return '';
  const cleanTag = d.tag.trim();
  const hasOrder = d.order !== null && d.order !== undefined && !Number.isNaN(d.order);
  if (cleanTag && hasOrder) {
    return `${d.prefix}.${cleanTag}.${d.order}`;
  }
  if (cleanTag) {
    return `${d.prefix}.${cleanTag}`;
  }
  if (hasOrder) {
    return `${d.prefix}..${d.order}`;
  }
  return d.prefix;
}

export function isValidPrefix(val: string): val is DesignationPrefix {
  return val in DESIGNATION_PREFIXES;
}

/**
 * Parses a manual string such as "i.story.50" or "c.elena.12.5" into a Designation object.
 * Supports arbitrary custom tag segments (dots inside tags are preserved if >3 segments).
 */
export function parseDesignationInput(input: string): Designation | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const parts = trimmed.split('.');
  const prefixCandidate = parts[0]?.toLowerCase() ?? '';
  if (!isValidPrefix(prefixCandidate)) {
    return null;
  }

  if (parts.length === 1) {
    return { prefix: prefixCandidate, tag: '', order: null };
  }

  if (parts.length === 2) {
    const maybeNum = Number(parts[1]);
    if (parts[1] !== '' && !Number.isNaN(maybeNum)) {
      return { prefix: prefixCandidate, tag: '', order: maybeNum };
    }
    return { prefix: prefixCandidate, tag: parts[1].trim(), order: null };
  }

  const lastPart = parts[parts.length - 1];
  const lastNum = Number(lastPart);
  if (lastPart !== '' && !Number.isNaN(lastNum)) {
    return {
      prefix: prefixCandidate,
      tag: parts.slice(1, -1).join('.').trim(),
      order: lastNum,
    };
  }

  return {
    prefix: prefixCandidate,
    tag: parts.slice(1).join('.').trim(),
    order: null,
  };
}

/**
 * Natural comparison for sorting items by custom designation:
 * 1. Prefix order (or alphabetical)
 * 2. Tag name (alphabetical)
 * 3. Numeric order (ascending, items without numbers come last)
 */
export function compareDesignations(a: Designation | null, b: Designation | null): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;

  if (a.prefix !== b.prefix) {
    return a.prefix.localeCompare(b.prefix);
  }

  const tagCompare = a.tag.localeCompare(b.tag, undefined, { sensitivity: 'base' });
  if (tagCompare !== 0) {
    return tagCompare;
  }

  const aOrder = a.order ?? Number.POSITIVE_INFINITY;
  const bOrder = b.order ?? Number.POSITIVE_INFINITY;
  if (aOrder !== bOrder) {
    return aOrder - bOrder;
  }

  return 0;
}

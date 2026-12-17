import { describe, expect, it } from 'vitest';
import { upsertPrefixedNote } from '../src/components/Profile/utils/profileUtils';

describe('upsertPrefixedNote', () => {
  it('adds a prefixed note', () => {
    expect(upsertPrefixedNote([], 'a1', '  İlk not  ')).toEqual(['a1::İlk not']);
  });

  it('replaces the existing note of the same report in one entry', () => {
    const notes = ['a1::Eski not', 'b2::Başka not'];
    expect(upsertPrefixedNote(notes, 'a1', 'Yeni not')).toEqual(['b2::Başka not', 'a1::Yeni not']);
  });

  it('removes the note when the value is empty or null', () => {
    const notes = ['a1::Eski not', 'b2::Başka not'];
    expect(upsertPrefixedNote(notes, 'a1', null)).toEqual(['b2::Başka not']);
    expect(upsertPrefixedNote(notes, 'a1', '   ')).toEqual(['b2::Başka not']);
  });

  it('keeps plain notes untouched', () => {
    const notes = ['Genel not', 'a1::Rapor notu'];
    expect(upsertPrefixedNote(notes, 'a1', 'Güncel')).toEqual(['Genel not', 'a1::Güncel']);
  });
});

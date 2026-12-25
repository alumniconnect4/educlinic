export interface SchoolStatItem {
  name: string;
  schoolKey?: string;
  value: number;
}

// Soft, minimal muted palette — subtle visual variety without harsh or overly dark tones
export const SOFT_SCHOOL_PALETTE: string[] = [
  '#84749f', // Muted plum (theme primary)
  '#6ea2e6', // Soft steel blue (theme secondary)
  '#5bb3a2', // Soft mint teal
  '#e3a857', // Warm muted amber
  '#89b984', // Soft sage green
  '#df8380', // Soft coral
  '#9e8ec7', // Soft lavender
  '#6ab8d9', // Soft sky blue
  '#7d8fd9', // Soft periwinkle
  '#e2986d', // Soft peach
  '#73b6b0', // Soft seafoam
  '#cdb062', // Soft ochre
];

export const getSchoolColor = (
  _item: SchoolStatItem,
  index: number
): string => {
  return SOFT_SCHOOL_PALETTE[index % SOFT_SCHOOL_PALETTE.length];
};

export const formatShortSchoolLabel = (name: string): string => {
  if (name === 'Baba Farid Senior Secondary School')
    return 'Baba Farid Sr. Sec.';
  if (name === 'School of Computer Applications') return 'Computer App.';
  if (name === 'School of Business Studies') return 'Business Studies';
  if (name.startsWith('School of ')) {
    return name.replace('School of ', '');
  }
  return name;
};

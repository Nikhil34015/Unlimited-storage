import type { StorageItem } from '../types/storage';
import { generateId, makeShareUrl } from '../utils/format';

export interface SeedResult {
  items: StorageItem[];
  blobs: Array<{ id: string; blob: Blob }>;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function makeTextBlob(content: string, mimeType: string): Blob {
  return new Blob([content], { type: mimeType });
}

function defaultShare(id: string, linkEnabled = false, collaborators = [] as StorageItem['share']['collaborators']): StorageItem['share'] {
  return {
    linkEnabled,
    linkAccess: 'view',
    shareUrl: makeShareUrl(id),
    collaborators,
  };
}

export function buildSeedWorkspace(): SeedResult {
  const now = Date.now();

  const folders: StorageItem[] = [
    {
      id: 'fld_design_assets',
      name: 'Design Assets',
      kind: 'folder',
      parentId: null,
      mimeType: 'inode/directory',
      extension: '',
      category: 'other',
      size: 0,
      createdAt: now - 24 * DAY,
      updatedAt: now - 3 * HOUR,
      lastOpenedAt: now - 2 * HOUR,
      starred: true,
      trashed: false,
      trashedAt: null,
      description: 'Campaign photography, moodboards, and approved design tokens.',
      tags: ['brand', 'q4'],
      owner: 'You',
      hasBlob: false,
      share: defaultShare('fld_design_assets', true, [
        { id: 'c1', name: 'Hannah Lind', email: 'hannah@northstudio.co', access: 'edit' },
        { id: 'c2', name: 'David Patel', email: 'david@northstudio.co', access: 'view' },
      ]),
      activity: [
        { id: generateId('act'), action: 'Shared folder with Hannah Lind', timestamp: now - 6 * DAY },
        { id: generateId('act'), action: 'Created folder', timestamp: now - 24 * DAY },
      ],
    },
    {
      id: 'fld_campaign_q4',
      name: 'Campaign Q4',
      kind: 'folder',
      parentId: 'fld_design_assets',
      mimeType: 'inode/directory',
      extension: '',
      category: 'other',
      size: 0,
      createdAt: now - 14 * DAY,
      updatedAt: now - 5 * HOUR,
      lastOpenedAt: now - 4 * HOUR,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: 'Final retouched stills for the seasonal catalog launch.',
      tags: ['campaign', 'print'],
      owner: 'You',
      hasBlob: false,
      share: defaultShare('fld_campaign_q4'),
      activity: [
        { id: generateId('act'), action: 'Created subfolder in Design Assets', timestamp: now - 14 * DAY },
      ],
    },
    {
      id: 'fld_project_docs',
      name: 'Project Docs',
      kind: 'folder',
      parentId: null,
      mimeType: 'inode/directory',
      extension: '',
      category: 'other',
      size: 0,
      createdAt: now - 30 * DAY,
      updatedAt: now - 1 * DAY,
      lastOpenedAt: now - 6 * HOUR,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: 'Roadmaps, operational checklists, and quarterly meeting notes.',
      tags: ['planning'],
      owner: 'You',
      hasBlob: false,
      share: defaultShare('fld_project_docs', false, [
        { id: 'c3', name: 'Maya Chen', email: 'maya@northstudio.co', access: 'view' },
      ]),
      activity: [
        { id: generateId('act'), action: 'Created folder', timestamp: now - 30 * DAY },
      ],
    },
    {
      id: 'fld_field_photos',
      name: 'Field Photos',
      kind: 'folder',
      parentId: null,
      mimeType: 'inode/directory',
      extension: '',
      category: 'other',
      size: 0,
      createdAt: now - 18 * DAY,
      updatedAt: now - 2 * DAY,
      lastOpenedAt: now - 1 * DAY,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: 'Location scouting references and natural lighting tests.',
      tags: ['locations'],
      owner: 'You',
      hasBlob: false,
      share: defaultShare('fld_field_photos'),
      activity: [
        { id: generateId('act'), action: 'Created folder', timestamp: now - 18 * DAY },
      ],
    },
  ];

  const roadmapContent = `# Q4 Product & Studio Roadmap

Updated December 2026

## Key Milestones

1. **Archive Migration** — Move legacy shoot plates into structured Q4 folders and tag final selects.
2. **Design System Refresh** — Finalize neutral surface tokens and typography scale in \`Brand_Tokens.json\`.
3. **Client Review Cycle** — Share read-only Campaign Q4 gallery links with external partners.

## Open Questions

- Confirm print bleed dimensions for the winter lookbook.
- Decide retention window for raw camera exports inside Field Photos.
- Finalize January rollout calendar after Friday review.
`;

  const metricsCsv = `Month,Storage Added (MB),Active Shares,Uploads,Avg Review Hours
Jul 2026,42.6,8,34,6.2
Aug 2026,58.1,11,49,5.4
Sep 2026,64.8,14,61,4.8
Oct 2026,71.3,19,78,3.9
Nov 2026,88.4,24,92,3.1
Dec 2026,94.2,27,108,2.6
`;

  const tokensJson = `{
  "surface": {
    "canvas": "#FAFAFA",
    "elevated": "#FFFFFF",
    "border": "#E5E7EB"
  },
  "text": {
    "primary": "#111827",
    "secondary": "#4B5563",
    "muted": "#6B7280"
  },
  "accent": {
    "primary": "#2563EB",
    "hover": "#1D4ED8"
  },
  "typography": {
    "display": "Plus Jakarta Sans",
    "body": "DM Sans",
    "mono": "JetBrains Mono"
  }
}
`;

  const meetingNotes = `Client Review Notes — North Studio
Date: December 19, 2026
Attendees: Hannah Lind, David Patel, Maya Chen

Summary
- Approved the concrete gallery interior shot for the homepage hero crop.
- Ceramic vessel series needs slightly cooler shadow warmth on final web export.
- Nordic coastline frame is selected for the editorial print spread.

Next Steps
- Upload updated studio metrics CSV before Tuesday standup.
- Share Campaign Q4 folder link with printing vendor (view only).
- Archive unused rough drafts into Trash after sign-off.
`;

  const checklistMd = `# Release Deployment Checklist

- [x] Verify image dimensions and aspect ratios across Campaign Q4
- [x] Export neutral surface tokens to JSON
- [x] Audit shared links and remove expired external access
- [ ] Confirm final copy approval from Maya Chen
- [ ] Download manifest backup from Storage tab
`;

  const floorplanSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" width="800" height="520">
  <rect width="800" height="520" fill="#F8FAFC"/>
  <rect x="48" y="48" width="704" height="424" fill="#FFFFFF" stroke="#0F172A" stroke-width="3"/>
  <line x1="360" y1="48" x2="360" y2="310" stroke="#0F172A" stroke-width="2.5"/>
  <line x1="360" y1="310" x2="752" y2="310" stroke="#0F172A" stroke-width="2.5"/>
  <line x1="48" y1="260" x2="210" y2="260" stroke="#0F172A" stroke-width="2"/>
  <line x1="270" y1="260" x2="360" y2="260" stroke="#0F172A" stroke-width="2"/>
  <line x1="560" y1="48" x2="560" y2="200" stroke="#CBD5E1" stroke-width="1.5" stroke-dasharray="6 4"/>
  <rect x="92" y="96" width="220" height="110" fill="#F1F5F9" stroke="#64748B" stroke-width="1.2"/>
  <rect x="415" y="100" width="280" height="150" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.2"/>
  <rect x="92" y="316" width="180" height="110" fill="#F1F5F9" stroke="#64748B" stroke-width="1.2"/>
  <circle cx="560" cy="392" r="42" fill="#F8FAFC" stroke="#475569" stroke-width="1.2"/>
  <text x="202" y="156" font-family="system-ui, sans-serif" font-size="14" fill="#334155" text-anchor="middle">Archive Vault</text>
  <text x="555" y="180" font-family="system-ui, sans-serif" font-size="14" fill="#1D4ED8" text-anchor="middle">Main Gallery Studio</text>
  <text x="182" y="376" font-family="system-ui, sans-serif" font-size="14" fill="#334155" text-anchor="middle">Print Lab</text>
  <text x="560" y="397" font-family="system-ui, sans-serif" font-size="12" fill="#475569" text-anchor="middle">Review Table</text>
  <text x="64" y="34" font-family="monospace" font-size="11" fill="#64748B">STUDIO FLOORPLAN — SCALE 1:100</text>
</svg>`;

  const draftNotes = `Early Draft Copy (Superseded)
Replaced by Q4_Roadmap.md after the December planning workshop.
`;

  const blobs: Array<{ id: string; blob: Blob }> = [
    { id: 'file_q4_roadmap', blob: makeTextBlob(roadmapContent, 'text/markdown') },
    { id: 'file_metrics_csv', blob: makeTextBlob(metricsCsv, 'text/csv') },
    { id: 'file_brand_tokens', blob: makeTextBlob(tokensJson, 'application/json') },
    { id: 'file_meeting_notes', blob: makeTextBlob(meetingNotes, 'text/plain') },
    { id: 'file_checklist', blob: makeTextBlob(checklistMd, 'text/markdown') },
    { id: 'file_floorplan_svg', blob: makeTextBlob(floorplanSvg, 'image/svg+xml') },
    { id: 'file_old_draft', blob: makeTextBlob(draftNotes, 'text/plain') },
  ];

  const blobSize = (id: string) => blobs.find((b) => b.id === id)?.blob.size ?? 0;

  const files: StorageItem[] = [
    {
      id: 'file_arch_studio',
      name: 'Studio_Interior_Hero.jpg',
      kind: 'file',
      parentId: null,
      mimeType: 'image/jpeg',
      extension: 'jpg',
      category: 'image',
      size: 2841200,
      createdAt: now - 4 * DAY,
      updatedAt: now - 2 * HOUR,
      lastOpenedAt: now - 1 * HOUR,
      starred: true,
      trashed: false,
      trashedAt: null,
      description: 'Natural light concrete and oak gallery corridor photographed on 35mm.',
      tags: ['hero', 'architecture'],
      owner: 'You',
      assetUrl: '/src/assets/images/sample_architecture_studio_1797923408862.jpg',
      hasBlob: false,
      width: 1200,
      height: 900,
      share: defaultShare('file_arch_studio', true, [
        { id: 'c4', name: 'Hannah Lind', email: 'hannah@northstudio.co', access: 'view' },
      ]),
      activity: [
        { id: generateId('act'), action: 'Starred file', timestamp: now - 2 * HOUR },
        { id: generateId('act'), action: 'Uploaded file', timestamp: now - 4 * DAY },
      ],
    },
    {
      id: 'file_ceramic_hero',
      name: 'Product_Campaign_Hero.jpg',
      kind: 'file',
      parentId: 'fld_campaign_q4',
      mimeType: 'image/jpeg',
      extension: 'jpg',
      category: 'image',
      size: 2184900,
      createdAt: now - 6 * DAY,
      updatedAt: now - 5 * HOUR,
      lastOpenedAt: now - 3 * HOUR,
      starred: true,
      trashed: false,
      trashedAt: null,
      description: 'Matte stoneware vessels on travertine plinth for seasonal campaign.',
      tags: ['product', 'q4'],
      owner: 'You',
      assetUrl: '/src/assets/images/sample_ceramic_objects_1797923409160.jpg',
      hasBlob: false,
      width: 1200,
      height: 900,
      share: defaultShare('file_ceramic_hero', true),
      activity: [
        { id: generateId('act'), action: 'Enabled share link', timestamp: now - 5 * HOUR },
        { id: generateId('act'), action: 'Uploaded to Campaign Q4', timestamp: now - 6 * DAY },
      ],
    },
    {
      id: 'file_moodboard',
      name: 'Brand_Moodboard_Q4.jpg',
      kind: 'file',
      parentId: 'fld_design_assets',
      mimeType: 'image/jpeg',
      extension: 'jpg',
      category: 'image',
      size: 1962400,
      createdAt: now - 9 * DAY,
      updatedAt: now - 1 * DAY,
      lastOpenedAt: now - 8 * HOUR,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: 'Flat-lay study of linen notebook, steel ruler, and textile swatches.',
      tags: ['moodboard', 'materials'],
      owner: 'You',
      assetUrl: '/src/assets/images/sample_desk_editorial_1797923408891.jpg',
      hasBlob: false,
      width: 1200,
      height: 900,
      share: defaultShare('file_moodboard'),
      activity: [
        { id: generateId('act'), action: 'Uploaded to Design Assets', timestamp: now - 9 * DAY },
      ],
    },
    {
      id: 'file_nordic_coast',
      name: 'Nordic_Coast_Shot04.jpg',
      kind: 'file',
      parentId: 'fld_field_photos',
      mimeType: 'image/jpeg',
      extension: 'jpg',
      category: 'image',
      size: 3120500,
      createdAt: now - 11 * DAY,
      updatedAt: now - 2 * DAY,
      lastOpenedAt: now - 1 * DAY,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: 'Blue-hour coastal scouting frame with natural mist.',
      tags: ['scouting', 'print'],
      owner: 'You',
      assetUrl: '/src/assets/images/sample_coastal_horizon_1797923408306.jpg',
      hasBlob: false,
      width: 1200,
      height: 900,
      share: defaultShare('file_nordic_coast'),
      activity: [
        { id: generateId('act'), action: 'Uploaded to Field Photos', timestamp: now - 11 * DAY },
      ],
    },
    {
      id: 'file_floorplan_svg',
      name: 'Floorplan_Concept.svg',
      kind: 'file',
      parentId: null,
      mimeType: 'image/svg+xml',
      extension: 'svg',
      category: 'image',
      size: blobSize('file_floorplan_svg'),
      createdAt: now - 5 * DAY,
      updatedAt: now - 14 * HOUR,
      lastOpenedAt: now - 12 * HOUR,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: 'Schematic floorplan showing Archive Vault, Gallery Studio, and Print Lab.',
      tags: ['diagram', 'studio'],
      owner: 'You',
      hasBlob: true,
      width: 800,
      height: 520,
      share: defaultShare('file_floorplan_svg'),
      activity: [
        { id: generateId('act'), action: 'Created vector diagram', timestamp: now - 5 * DAY },
      ],
    },
    {
      id: 'file_q4_roadmap',
      name: 'Q4_Roadmap.md',
      kind: 'file',
      parentId: null,
      mimeType: 'text/markdown',
      extension: 'md',
      category: 'document',
      size: blobSize('file_q4_roadmap'),
      createdAt: now - 3 * DAY,
      updatedAt: now - 4 * HOUR,
      lastOpenedAt: now - 3 * HOUR,
      starred: true,
      trashed: false,
      trashedAt: null,
      description: 'Milestones and open questions for the Q4 launch cycle.',
      tags: ['roadmap', 'q4'],
      owner: 'You',
      hasBlob: true,
      share: defaultShare('file_q4_roadmap', true),
      activity: [
        { id: generateId('act'), action: 'Edited content', timestamp: now - 4 * HOUR },
        { id: generateId('act'), action: 'Created document', timestamp: now - 3 * DAY },
      ],
    },
    {
      id: 'file_metrics_csv',
      name: 'Studio_Metrics_2026.csv',
      kind: 'file',
      parentId: 'fld_project_docs',
      mimeType: 'text/csv',
      extension: 'csv',
      category: 'document',
      size: blobSize('file_metrics_csv'),
      createdAt: now - 12 * DAY,
      updatedAt: now - 1 * DAY,
      lastOpenedAt: now - 18 * HOUR,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: 'Monthly storage growth, active shares, and review turnaround.',
      tags: ['metrics', 'report'],
      owner: 'You',
      hasBlob: true,
      share: defaultShare('file_metrics_csv'),
      activity: [
        { id: generateId('act'), action: 'Updated December figures', timestamp: now - 1 * DAY },
      ],
    },
    {
      id: 'file_brand_tokens',
      name: 'Brand_Tokens.json',
      kind: 'file',
      parentId: 'fld_design_assets',
      mimeType: 'application/json',
      extension: 'json',
      category: 'code',
      size: blobSize('file_brand_tokens'),
      createdAt: now - 16 * DAY,
      updatedAt: now - 3 * DAY,
      lastOpenedAt: now - 2 * DAY,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: 'Color surfaces, accents, and font definitions in JSON format.',
      tags: ['tokens', 'code'],
      owner: 'You',
      hasBlob: true,
      share: defaultShare('file_brand_tokens'),
      activity: [
        { id: generateId('act'), action: 'Updated accent palette', timestamp: now - 3 * DAY },
      ],
    },
    {
      id: 'file_meeting_notes',
      name: 'Client_Meeting_Notes.txt',
      kind: 'file',
      parentId: 'fld_project_docs',
      mimeType: 'text/plain',
      extension: 'txt',
      category: 'document',
      size: blobSize('file_meeting_notes'),
      createdAt: now - 2 * DAY,
      updatedAt: now - 2 * DAY,
      lastOpenedAt: now - 1 * DAY,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: 'Summary and action items from the North Studio review.',
      tags: ['notes', 'client'],
      owner: 'You',
      hasBlob: true,
      share: defaultShare('file_meeting_notes'),
      activity: [
        { id: generateId('act'), action: 'Created note', timestamp: now - 2 * DAY },
      ],
    },
    {
      id: 'file_checklist',
      name: 'Deployment_Checklist.md',
      kind: 'file',
      parentId: 'fld_project_docs',
      mimeType: 'text/markdown',
      extension: 'md',
      category: 'document',
      size: blobSize('file_checklist'),
      createdAt: now - 8 * DAY,
      updatedAt: now - 20 * HOUR,
      lastOpenedAt: null,
      starred: false,
      trashed: false,
      trashedAt: null,
      description: 'Pre-launch verification list for asset delivery.',
      tags: ['ops'],
      owner: 'You',
      hasBlob: true,
      share: defaultShare('file_checklist'),
      activity: [
        { id: generateId('act'), action: 'Marked audit complete', timestamp: now - 20 * HOUR },
      ],
    },
    {
      id: 'file_old_draft',
      name: 'Draft_Notes_Old.txt',
      kind: 'file',
      parentId: null,
      mimeType: 'text/plain',
      extension: 'txt',
      category: 'document',
      size: blobSize('file_old_draft'),
      createdAt: now - 22 * DAY,
      updatedAt: now - 18 * DAY,
      lastOpenedAt: null,
      starred: false,
      trashed: true,
      trashedAt: now - 2 * DAY,
      description: 'Superseded draft kept in trash until cleanup.',
      tags: [],
      owner: 'You',
      hasBlob: true,
      share: defaultShare('file_old_draft'),
      activity: [
        { id: generateId('act'), action: 'Moved to trash', timestamp: now - 2 * DAY },
      ],
    },
  ];

  return { items: [...folders, ...files], blobs };
}

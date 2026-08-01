/**
 * The shared Handover component kit. Frozen — read, import, never modify.
 *
 * Everything here is a Server Component unless the file carries `'use client'`
 * (Tabs, Dialog, ConfirmDialog, Drawer). Every component takes `className`
 * and forwards its remaining props to the underlying element.
 *
 * Import from the barrel:
 *   import { Card, CardBody, Stat, EvidenceBadge } from '@/components/ui';
 */

// Utilities
export { cx, type ClassValue } from './cx';
export {
  TONES,
  TONE_FILL,
  TONE_SOFT,
  TONE_SOLID,
  TONE_TEXT,
  TONE_VAR,
  VIZ_SERIES_VARS,
  EVIDENCE_GRADE_DESCRIPTION,
  EVIDENCE_GRADE_LABEL,
  EVIDENCE_GRADE_ORDER,
  scoreGrade,
  scoreLabel,
  scoreTone,
  vizColor,
  type ScoreGrade,
  type Tone,
} from './tone';

// Actions
export {
  Button,
  LinkButton,
  TextButton,
  buttonClasses,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
  type LinkButtonProps,
} from './button';

// Surfaces
export {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  SourceNote,
  type CardBodyProps,
  type CardHeaderProps,
  type CardProps,
  type SourceNoteProps,
} from './card';

// Status
export { Badge, CountBadge, type BadgeProps } from './badge';

// Figures
export {
  Stat,
  StatCell,
  StatGroup,
  type StatProps,
  type StatTrend,
  type TrendDirection,
} from './stat';
export {
  ProgressBar,
  ProgressRing,
  type ProgressBarProps,
  type ProgressRingProps,
} from './progress';
export {
  PillarBar,
  ScoreDial,
  type PillarBarProps,
  type ScoreDialProps,
} from './score';

// Data
export {
  TBody,
  TFoot,
  THead,
  Table,
  TableEmptyRow,
  Td,
  Th,
  ThRow,
  Tr,
  type CellAlign,
  type TableProps,
  type TdProps,
  type ThProps,
  type TrProps,
} from './table';

// Disclosure
export { Tabs, type TabItem, type TabsProps } from './tabs';
export {
  Accordion,
  AccordionItem,
  type AccordionItemProps,
} from './accordion';
export {
  ConfirmDialog,
  Dialog,
  type ConfirmDialogProps,
  type DialogProps,
} from './dialog';
export { Drawer, type DrawerProps } from './drawer';
export { InfoHint, Tooltip, type TooltipProps } from './tooltip';

// Evidence and provenance
export {
  EvidenceBadge,
  EvidenceLegend,
  ProvenanceQuote,
  TracedValue,
  type EvidenceBadgeProps,
  type EvidenceState,
  type ProvenanceQuoteProps,
} from './evidence';

// Feedback
export {
  Alert,
  EmptyState,
  LoadingBlock,
  Skeleton,
  SkeletonText,
  type AlertProps,
  type EmptyStateProps,
  type SkeletonProps,
} from './feedback';

// Forms
export {
  Checkbox,
  Field,
  FieldRow,
  Input,
  Label,
  RadioGroup,
  Select,
  Textarea,
  type CheckboxProps,
  type ControlSize,
  type FieldProps,
  type InputProps,
  type RadioGroupProps,
  type RadioOption,
  type SelectOption,
  type SelectProps,
  type TextareaProps,
} from './form';

// Page structure
export {
  Avatar,
  AvatarStack,
  Divider,
  KeyValueList,
  PageContainer,
  PageHeader,
  SectionHeader,
  Stack,
  Timeline,
  Toolbar,
  ToolbarDivider,
  type AvatarProps,
  type Breadcrumb,
  type KeyValueItem,
  type KeyValueListProps,
  type PageHeaderProps,
  type SectionHeaderProps,
  type TimelineEntry,
  type ToolbarProps,
} from './layout';

// Charts
export {
  BarChart,
  DonutChart,
  HeatGrid,
  HeatLegend,
  Sparkline,
  type BarChartProps,
  type BarDatum,
  type DonutChartProps,
  type DonutSlice,
  type HeatCell,
  type HeatGridProps,
  type SparklineProps,
} from './charts';

// Print
export {
  PageBreak,
  PrintOnly,
  PrintOnlyInline,
  ScreenOnly,
  ScreenOnlyInline,
} from './visibility';

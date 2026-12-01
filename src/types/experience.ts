import { TitaniumFinishId } from '../data/titaniumFinishes';
import { BrandThemeId } from '../data/themes';

export type ChapterAlignment = 'left' | 'right' | 'center-bottom';

export interface StoryChapter {
  id: string;
  index: string;
  label: string;
  headline: string;
  subtitle: string;
  /** Quiet unboxed single-line craft specification below subtitle */
  detail: string;
  /** Scroll range [start, end] inside 0..1 */
  range: [number, number];
  /** Target scroll position when jumping directly from Menu or Rail */
  anchorProgress: number;
  alignment: ChapterAlignment;
  isFinalHero?: boolean;
}

export interface ScrollExperienceState {
  /** Raw target scroll progress from 0 to 1 */
  targetProgress: number;
  /** Smoothly damped scroll progress from 0 to 1 */
  currentProgress: number;
  /** Intro emergence timeline progress from 0 to 1 */
  introProgress: number;
  /** Normalized cursor pointer X (-1..1) */
  pointerX: number;
  /** Normalized cursor pointer Y (-1..1) */
  pointerY: number;
  /** Viewport classification for camera framing */
  viewportMode: 'desktop' | 'tablet' | 'mobile';
  /** Active Titanium finish color filter selected by the visitor */
  selectedFinish: TitaniumFinishId;
  /** Active website primary colour theme */
  brandTheme: BrandThemeId;
}

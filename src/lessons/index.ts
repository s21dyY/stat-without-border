import type { ComponentType } from 'react';
import DifferentialEquations from './DifferentialEquations';
import EulerMethod from './EulerMethod';
import SVD from './SVD';
import PageRank from './PageRank';
import Fourier from './Fourier';

export interface LessonMeta {
  slug: string;
  title: string;
  /** Short label for the nav bar. */
  short: string;
  area: string;
  /** The real-world question the lesson opens with. */
  question: string;
  applications: string[];
  Component: ComponentType;
}

/** Order here = order in the nav and on the home page. Add new lessons here. */
export const lessons: LessonMeta[] = [
  {
    slug: 'differential-equations',
    title: 'Differential equations as models',
    short: 'Diff. Equations',
    area: 'Differential equations',
    question: 'When can I drink my coffee — and how do we stop an epidemic?',
    applications: ['Epidemiology', 'Forensics', 'Pharmacology'],
    Component: DifferentialEquations,
  },
  {
    slug: 'euler-method',
    title: "Euler's method & numerical simulation",
    short: "Euler's Method",
    area: 'Numerical methods',
    question: 'Why do planets in video games fly away?',
    applications: ['Game physics', 'Spaceflight', 'Machine learning'],
    Component: EulerMethod,
  },
  {
    slug: 'svd',
    title: 'Singular value decomposition',
    short: 'SVD',
    area: 'Linear algebra',
    question: 'How can you store a photo with 80% fewer numbers?',
    applications: ['Image compression', 'Recommenders', 'PCA'],
    Component: SVD,
  },
  {
    slug: 'pagerank',
    title: 'Eigenvectors & PageRank',
    short: 'PageRank',
    area: 'Linear algebra · Markov chains',
    question: 'How did Google decide which page is most important?',
    applications: ['Web search', 'Social networks', 'Sports ranking'],
    Component: PageRank,
  },
  {
    slug: 'fourier',
    title: 'Fourier series & signals',
    short: 'Fourier',
    area: 'Analysis · signal processing',
    question: 'How does your phone squeeze a song into a small file?',
    applications: ['Audio & JPEG', 'MRI', 'Noise filtering'],
    Component: Fourier,
  },
];

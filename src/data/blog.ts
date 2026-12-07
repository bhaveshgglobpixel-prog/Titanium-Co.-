import grade5HeroImg from '../assets/images/blog_grade5_titanium_1796271960161.jpg';
import metalsComparisonImg from '../assets/images/blog_metals_comparison_1796271959909.jpg';
import forgingBenchImg from '../assets/images/blog_forging_bench_1796271962633.jpg';
import architecturalStylingImg from '../assets/images/blog_architectural_styling_1796271961723.jpg';
import bespokeStoneImg from '../assets/images/bespoke_solitaire_stone_1795583074389.jpg';
import careHandsImg from '../assets/images/titanium_care_hands_1795583075088.jpg';
import sohoStudioImg from '../assets/images/soho_atelier_studio_1795583075884.jpg';

export type BlogCategory =
  | 'Titanium Knowledge'
  | 'Titanium vs Other Metals'
  | 'Ring Craftsmanship'
  | 'Jewellery Design'
  | 'Style & Inspiration'
  | 'Jewellery Care';

export const BLOG_CATEGORIES: BlogCategory[] = [
  'Titanium Knowledge',
  'Titanium vs Other Metals',
  'Ring Craftsmanship',
  'Jewellery Design',
  'Style & Inspiration',
  'Jewellery Care',
];

export interface BlogArticleSection {
  heading?: string;
  paragraphs: string[];
  pullQuote?: string;
  inlineImage?: {
    src: string;
    caption: string;
    alt: string;
  };
  comparisonTable?: {
    headers: string[];
    rows: string[][];
  };
}

export interface BlogArticle {
  slug: string;
  title: string;
  subtitle: string;
  category: BlogCategory;
  publishedDate: string;
  readTime: string;
  author: string;
  authorRole: string;
  coverImage: string;
  coverAlt: string;
  featured?: boolean;
  sections: BlogArticleSection[];
  relatedSlugs: string[];
}

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'grade-5-titanium-aerospace-metallurgy-fine-jewellery',
    title: 'Grade-5 Titanium: Why Aerospace Metallurgy Is Redefining Fine Jewellery',
    subtitle:
      'Born at 1,668 °C and weighing 45% less than platinum, Ti-6Al-4V brings structural permanence and impossible lightness to heirloom silhouettes.',
    category: 'Titanium Knowledge',
    publishedDate: 'November 18, 2026',
    readTime: '6 min read',
    author: 'Henrik Solberg',
    authorRole: 'Lead Metallurgist, SoHo Atelier',
    coverImage: grade5HeroImg,
    coverAlt:
      'Sculpted Grade-5 titanium rings resting beside a raw brushed aerospace titanium bar on dark basalt stone',
    featured: true,
    sections: [
      {
        paragraphs: [
          'For centuries, fine jewellery operated inside a narrow metallurgical vocabulary: gold for warmth and malleability, platinum for density and white luster. Yet both precious metals share an unspoken compromise—softness. Prongs wear thin over decades, shanks oval under daily grip, and bold sculptural forms quickly become heavy on the hand.',
          'Grade-5 titanium (Ti-6Al-4V)—an alloy of 90% pure titanium, 6% aluminum, and 4% vanadium—quietly dismantles that compromise. Originally engineered for turbine blades and medical implants, it combines the highest strength-to-weight ratio of any structural metal with natural biocompatibility.',
        ],
      },
      {
        heading: 'Not All Titanium Is Created Equal',
        paragraphs: [
          'Commercial Grade-1 and Grade-2 titanium are relatively soft and straightforward to machine, which is why mass-market bands often rely on them. Grade-5 titanium sits in a completely different mechanical class. Its tensile strength exceeds 950 MPa—more than three times that of 950 platinum—allowing our jewellers to sculpt slender cathedral arches and micro-tapered prongs that hold their geometry for generations.',
          'Crucially, Grade-5 also accepts an optical mirror polish. Whereas lower grades often appear dull or chalky grey, properly lapped Ti-6Al-4V reveals a deep, luminous silver-graphite luster that catches studio light with crisp architectural clarity.',
        ],
        pullQuote:
          'True luxury is felt five hours into wearing a piece: the moment a bold architectural silhouette disappears weightlessly against the skin.',
      },
      {
        heading: 'Hypoallergenic by Atomic Design',
        paragraphs: [
          'The instant titanium meets air, it forms a transparent, self-healing titanium dioxide layer roughly two nanometers thick. That invisible barrier seals the alloy completely against skin chemistry, ocean salt, and everyday cosmetics—making Grade-5 titanium 100% nickel-free and naturally hypoallergenic.',
        ],
        inlineImage: {
          src: sohoStudioImg,
          alt: 'Titanium & Co. SoHo New York studio interior with travertine pedestals and walnut bench',
          caption: 'Natural north light at our 48 Mercer Street bench reveals the warm undertone of lapped Grade-5 titanium.',
        },
      },
      {
        heading: 'Reclaimed Aerospace Offcuts, Zero Compromise',
        paragraphs: [
          'Every gram cast and milled at Titanium & Co. begins as certified Grade-5 offcuts recovered from precision aerospace manufacturing. Vacuum-remelted at 1,668 °C in an inert argon chamber, the reclaimed alloy retains identical crystalline purity without requiring fresh rutile mining.',
        ],
      },
    ],
    relatedSlugs: [
      'titanium-vs-platinum-and-18k-gold-compared',
      'inside-our-five-stage-ring-manufacturing-process',
      'caring-for-brushed-mirror-and-pvd-titanium',
    ],
  },
  {
    slug: 'titanium-vs-platinum-and-18k-gold-compared',
    title: 'Titanium vs. Platinum & 18K Gold: Weight, Hardness, and Lifetime Wear Compared',
    subtitle:
      'An honest bench-level comparison of density, scratch resistance, colour longevity, and comfort across the metals most chosen for daily rings.',
    category: 'Titanium vs Other Metals',
    publishedDate: 'November 10, 2026',
    readTime: '5 min read',
    author: 'Claire Laurent',
    authorRole: 'Creative Director',
    coverImage: metalsComparisonImg,
    coverAlt:
      'Natural titanium, 18K yellow gold, rose gold, and black DLC titanium rings arranged beside a jeweller caliper on travertine',
    featured: true,
    sections: [
      {
        paragraphs: [
          'Choosing a daily ring is as much a physical decision as an aesthetic one. A ring that looks effortless in a tray behaves very differently after three thousand mornings of typing, travelling, and holding luggage.',
          'At our SoHo bench, clients routinely place a Grade-5 titanium solitaire in one palm and a 950 platinum ring of identical dimensions in the other. The immediate reaction is always surprise at the weight difference.',
        ],
      },
      {
        heading: 'Side-by-Side Bench Specifications',
        paragraphs: [
          'Below are measured studio values comparing Grade-5 Ti-6Al-4V against traditional 950 Platinum and 18K Gold alloys used in luxury fine jewellery.',
        ],
        comparisonTable: {
          headers: ['Property', 'Grade-5 Titanium', '950 Platinum', '18K Gold'],
          rows: [
            ['Density', '4.43 g/cm³ (Featherlight)', '21.45 g/cm³ (Heavy)', '15.58 g/cm³ (Medium-Heavy)'],
            ['Vickers Hardness', '349 HV (High)', '130 HV (Moderate)', '155 HV (Moderate)'],
            ['Melting Point', '1,668 °C', '1,768 °C', '930 °C'],
            ['Hypoallergenic', '100% Biocompatible', 'Hypoallergenic', 'Depends on alloy mix'],
            ['PVD Finish Options', 'Rose, Yellow, White, Black, Bronze', 'Natural white only', 'Gold tones only'],
          ],
        },
      },
      {
        heading: 'When Gold or Platinum PVD Meets a Titanium Core',
        paragraphs: [
          'Many collectors love the unmistakable warmth of 18K yellow or rose gold, yet want titanium’s featherlight ergonomics and structural rigidity. Through vacuum Physical Vapour Deposition (PVD), we bond micro-layers of precious tone or DLC carbon directly onto Grade-5 titanium at the molecular level—preserving metallic reflections, subtle brush grain, and daily durability without bulk.',
        ],
      },
    ],
    relatedSlugs: [
      'grade-5-titanium-aerospace-metallurgy-fine-jewellery',
      'architectural-proportions-cathedral-prongs-in-titanium',
      'quiet-luxury-styling-monochromatic-titanium-daily',
    ],
  },
  {
    slug: 'inside-our-five-stage-ring-manufacturing-process',
    title: 'Liquidus to Loupe: Inside Our Five-Stage Titanium Ring Process',
    subtitle:
      'From 1,668 °C molten alloy and micron-accurate 3D printing to precision casting and hand-set diamonds under 20× binocular optics.',
    category: 'Ring Craftsmanship',
    publishedDate: 'October 29, 2026',
    readTime: '7 min read',
    author: 'Mateo Alvarez',
    authorRole: 'Master Bench Jeweller',
    coverImage: forgingBenchImg,
    coverAlt:
      'Master jeweller pouring molten glowing titanium from a graphite crucible into a precision casting mould on a walnut bench',
    featured: true,
    sections: [
      {
        paragraphs: [
          'Working titanium demands a synthesis of aerospace manufacturing and old-world bench craft. Unlike gold—which melts cleanly under an open torch—titanium reacts aggressively with oxygen at elevated temperatures, requiring vacuum-controlled heating and exact thermal choreography.',
          'Every Titanium & Co. solitaire moves sequentially through five deliberate stages before it ever rests in a collector’s suede box.',
        ],
      },
      {
        heading: 'Stage 01–03: Liquid Titanium, 3D Printing, and Precision Casting',
        paragraphs: [
          'The sequence begins at 1,668 °C liquidus, homogenising reclaimed Grade-5 titanium into a pure, inclusion-free molten charge. In parallel, each bespoke silhouette is grown via ultra-high-resolution 3D printing at 15-micron layer precision, capturing court-fit inner curves and exact prong geometry impossible to carve uniformly by hand.',
          'Once invested in refractory ceramic, vacuum centrifugal casting draws molten titanium into every gallery channel, producing a dense, zero-porosity ring blank ready for bench finishing.',
        ],
      },
      {
        heading: 'Stage 04–05: Hand Diamond Setting and Final Mirror Reveal',
        paragraphs: [
          'Titanium possesses remarkable spring-back memory. Under a 20× binocular microscope, our setter cuts bespoke seats into all four cathedral prongs, lowers the 58-facet brilliant solitaire with brushed-steel gem tweezers, and burnishes each claw tip flush against the crown.',
          'Six progressive lapping passes—finishing with sub-micron diamond compound—reveal the completed ring: sharp where architecture demands it, silk-soft wherever it touches the finger.',
        ],
        inlineImage: {
          src: bespokeStoneImg,
          alt: 'Close-up macro photograph of a solitaire diamond set in precision titanium prongs',
          caption: 'Every prong seat is optically verified at 20× magnification before six-stage diamond lapping.',
        },
      },
    ],
    relatedSlugs: [
      'grade-5-titanium-aerospace-metallurgy-fine-jewellery',
      'architectural-proportions-cathedral-prongs-in-titanium',
      'caring-for-brushed-mirror-and-pvd-titanium',
    ],
  },
  {
    slug: 'architectural-proportions-cathedral-prongs-in-titanium',
    title: 'Architectural Proportions: Designing Cathedral Prongs for High-Tension Titanium',
    subtitle:
      'How structural engineering principles allow lighter galleries, cleaner light return into the diamond pavilion, and effortless daily comfort.',
    category: 'Jewellery Design',
    publishedDate: 'October 14, 2026',
    readTime: '5 min read',
    author: 'Claire Laurent',
    authorRole: 'Creative Director',
    coverImage: bespokeStoneImg,
    coverAlt:
      'Macro view of a cathedral solitaire titanium setting framing a brilliant cut stone',
    sections: [
      {
        paragraphs: [
          'A solitaire setting exists to serve light. Every tenth of a millimeter of excess metal beneath a diamond pavilion steals brightness from the stone; yet stripping away metal in softer alloys risks bent claws and loose stones.',
          'Because Grade-5 titanium delivers extraordinary stiffness at slender cross-sections, our studio approaches ring galleries like miniature suspension bridges.',
        ],
      },
      {
        heading: 'Opening the Gallery to 360° Illumination',
        paragraphs: [
          'By rising smoothly from the upper shoulders into twin tapered cathedral arches, the shank channels structural load away from the stone seat while opening wide light apertures around the culet. The result is an airy, floating silhouette from the profile view and maximum scintillation from above.',
        ],
        pullQuote:
          'We remove metal until only the essential structural lines remain—nothing ornamental, nothing superfluous.',
      },
      {
        heading: 'The Court-Fit Interior Curve',
        paragraphs: [
          'True comfort is invisible in photographs. Every Titanium & Co. band features a subtle parabolic interior profile that minimises skin contact area while allowing the ring to glide smoothly over the knuckle without pinching.',
        ],
      },
    ],
    relatedSlugs: [
      'inside-our-five-stage-ring-manufacturing-process',
      'titanium-vs-platinum-and-18k-gold-compared',
      'quiet-luxury-styling-monochromatic-titanium-daily',
    ],
  },
  {
    slug: 'quiet-luxury-styling-monochromatic-titanium-daily',
    title: 'The Quiet Luxury of Sculpted Metal: Styling Monochromatic Titanium Daily',
    subtitle:
      'Pairing satin brushed titanium bands with fine solitaires, sculptural cuffs, and tonal knitwear for understated architectural poise.',
    category: 'Style & Inspiration',
    publishedDate: 'October 02, 2026',
    readTime: '4 min read',
    author: 'Sora Takahashi',
    authorRole: 'Editorial Stylist',
    coverImage: architecturalStylingImg,
    coverAlt:
      'Hands wearing brushed titanium band and diamond solitaire ring against a deep burgundy cashmere sleeve',
    sections: [
      {
        paragraphs: [
          'Contemporary fine jewellery is moving decisively away from ostentation toward tactile architecture. Rather than stacking five competing pieces on a single hand, collectors are returning to deliberate pairings where surface texture does the speaking.',
          'A wide satin-brushed titanium band on the index finger creates a calm, matte counterpoint beside a mirror-polished solitaire or the crimson depth of the Orbis Signet.',
        ],
      },
      {
        heading: 'Mixing Finishes Within One Material Family',
        paragraphs: [
          'Because titanium’s natural grey-silver tone sits delicately between cool platinum and warm pewter, it harmonises effortlessly with both 18K yellow gold and rose gold finishes. Try anchoring one wrist with the Vera Cuff in warm yellow gold while keeping rings crisp in natural or graphite titanium.',
        ],
      },
      {
        heading: 'Dressing Against Rich Tonal Textures',
        paragraphs: [
          'Fine titanium catches directional light differently from softer metals—producing razor-clean specular ribbons along bevelled edges. Against matte cashmere, heavy wool suiting, or crisp white poplin, that contrast feels quietly unmistakable.',
        ],
      },
    ],
    relatedSlugs: [
      'titanium-vs-platinum-and-18k-gold-compared',
      'caring-for-brushed-mirror-and-pvd-titanium',
      'grade-5-titanium-aerospace-metallurgy-fine-jewellery',
    ],
  },
  {
    slug: 'caring-for-brushed-mirror-and-pvd-titanium',
    title: 'Caring for Brushed, Mirror, and PVD-Finished Titanium Across Decades',
    subtitle:
      'Simple at-home rituals to preserve optical diamond fire, satin grain direction, and deep DLC & gold PVD tones for a lifetime.',
    category: 'Jewellery Care',
    publishedDate: 'September 21, 2026',
    readTime: '4 min read',
    author: 'Mateo Alvarez',
    authorRole: 'Master Bench Jeweller',
    coverImage: careHandsImg,
    coverAlt: 'Hands carefully inspecting and polishing a fine titanium ring on a soft atelier cloth',
    sections: [
      {
        paragraphs: [
          'One of titanium’s quietest virtues is how little fuss it requires. It will never tarnish in humid climates, never corrode in sea water, and never need rhodium re-dipping to stay bright.',
          'Even so, everyday oils, lotions, and dust settle beneath stone galleries and soften a diamond’s optical fire. Five minutes of gentle monthly care restores studio-day brilliance.',
        ],
      },
      {
        heading: 'The 5-Minute Warm Water Ritual',
        paragraphs: [
          'Submerge your piece in lukewarm water with two drops of mild, fragrance-free dish soap for three minutes. Gently sweep beneath the prongs and along the court interior with an ultra-soft baby toothbrush, rinse thoroughly under clean water, and pat dry with a lint-free microfibre cloth.',
          'For brushed titanium or PVD finishes (Black DLC, Graphite, Rose, Yellow, and Bronze), avoid abrasive polishing cloths or harsh chemical dips—soft soap and water preserve the directional grain and PVD bond indefinitely.',
        ],
      },
      {
        heading: 'Annual SoHo Bench Refresh',
        paragraphs: [
          'Every Titanium & Co. piece includes complimentary lifetime prong tension inspections and ultrasonic cleaning at our SoHo studio. Whenever you wish to refresh a brushed grain or restore a mirror polish after years of travel, our bench returns your piece to Day-One tolerances.',
        ],
      },
    ],
    relatedSlugs: [
      'inside-our-five-stage-ring-manufacturing-process',
      'grade-5-titanium-aerospace-metallurgy-fine-jewellery',
      'quiet-luxury-styling-monochromatic-titanium-daily',
    ],
  },
];

export function getArticleBySlug(slug: string): BlogArticle | undefined {
  return BLOG_ARTICLES.find((a) => a.slug === slug);
}

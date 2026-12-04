import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowUpRight } from 'lucide-react';
import selfPortraitImg from '../assets/images/about_self_portrait.jpeg';
import topKitchenImg from '../assets/images/about_top_kitchen.png';
import realityImg from '../assets/images/about_01_reality.png';
import memoriesImg from '../assets/images/about_02_memories.png';
import continuityImg from '../assets/images/about_03_continuity.png';
import bottomStoveImg from '../assets/images/about_bottom_stove.png';
import logo2312Img from '../assets/images/logo_2312.jpg';

interface AboutSection {
  id: string;
  title: string;
  subtitle?: string;
  image: string;
  alt: string;
  paragraphs: string[];
  hasLinks?: boolean;
}

const SOCIAL_LINKS = [
  { label: 'Email', href: 'mailto:ichinchen1112@gmail.com' },
  { label: 'Behance', href: 'https://www.behance.net/1Chin' },
  { label: 'Instagram', href: 'https://www.instagram.com/simmer.n__________/' },
];

const ABOUT_SECTIONS: AboutSection[] = [
  {
    id: 'who-cooks',
    title: '→ Who cooks!',
    subtitle: ': 1# (Everyone call)',
    image: selfPortraitImg,
    alt: 'Portrait of the author',
    paragraphs: [
      '目前以 XR 設計研究謀生，現在狂寫論文中 ⋯⋯',
      '比起每天螢幕上改 Code，戴頭盔當開發怪人，煮飯實在是太好玩了 ＞＜',
      '甚至在思考還是畢業後去賣茶葉蛋？做個自己的吃吃品牌～',
    ],
  },
  {
    id: 'why-i-cook',
    title: '→ Why I cook?',
    subtitle: "I don't know... :)",
    image: topKitchenImg,
    alt: 'Sunlit kitchen counter with fresh tomatoes, chopped onions, knife, and green skillet',
    paragraphs: ['但硬要說的話，可能就是研究生衍生的特殊技能了吧 XD'],
  },
  {
    id: 'why-i-record',
    title: '→ Why I record?',
    subtitle: 'It started with a question',
    image: bottomStoveImg,
    alt: 'Steaming pots of clams and broth simmering on the stove',
    paragraphs: [
      '最初，只是因為吃過我做的飯的人，「都想知道我是怎麼做的」？',
      '於是，我開始思考「紀錄料理」的可能。',
      '我想，料理對我可能有 3 種意義：Reality, Memories, Continuity。',
    ],
  },
  {
    id: 'reality',
    title: '→ Reality',
    subtitle: 'Beyond the virtual, there is the everyday.',
    image: realityImg,
    alt: 'Fresh root vegetables, carrots, and peppers on a kitchen counter',
    paragraphs: [
      '料理與享受美食，是我與現實生活保持連結的方式。',
      '切菜、等待水滾、試味道，以及坐下來吃飯，這些看似平凡的行為，',
      '讓時間透過身體被感知，也讓生活有了具體的形狀。',
    ],
  },
  {
    id: 'memories',
    title: '→ Memories',
    subtitle: 'A dish is a point in time. A place is a way back.',
    image: memoriesImg,
    alt: 'Electric mixer beating batter inside a glass bowl',
    paragraphs: [
      '一道料理或許能成為一個線索，讓我重新想起某段時間、某個地方，',
      '以及當時的自己，正處於什麼樣的生活狀態。',
    ],
  },
  {
    id: 'continuity',
    title: '→ Continuity',
    subtitle: 'An unfinished map of a life.',
    image: continuityImg,
    alt: 'Eggs and dishes simmering in frying pans on the stove',
    paragraphs: [
      '「這是一項持續進行的個人紀錄」。',
      '數位媒介讓逐漸模糊的感官記憶，得以轉化為可觀看、可回望的軌跡。',
      '盼未來某個時空裡，再次看見這些紀錄的我們，能夠會心一笑 :)',
    ],
  },
  {
    id: 'interested-in-me',
    title: '→ Interested in ME?!',
    image: logo2312Img,
    alt: 'Minimalist graphic typography showing 23 and 12 on a black background',
    paragraphs: [],
    hasLinks: true,
  },
];

const COPYRIGHT_TEXT = 'Copyright © 2026 23:12.          All Rights Reserved.';

// Preserved H1 typography for Still taking shape closing statement
const TYPE_H1 =
  'text-[22.5px] sm:text-[30px] lg:text-[37.5px] font-semibold tracking-[-0.03em] leading-[1.08] text-white';
const TYPE_H2 =
  'text-xl sm:text-2xl font-semibold tracking-[-0.02em] leading-[1.2] text-white';
const TYPE_H3 = 'text-[15px] md:text-[17px] font-semibold leading-[1.4] text-white';
const TYPE_NORMAL =
  'text-[10px] md:text-xs font-normal tracking-normal leading-[1.65] text-white text-justify [text-justify:inter-character] [text-align-last:left] break-words';

export const AboutView: React.FC = () => {
  const [colonVisible, setColonVisible] = useState(true);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  const checkIsMobilePortrait = () => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth < 768 &&
      window.matchMedia('(orientation: portrait)').matches
    );
  };

  const [isMobilePortrait, setIsMobilePortrait] = useState<boolean>(checkIsMobilePortrait);

  useEffect(() => {
    const updateOrientation = () => setIsMobilePortrait(checkIsMobilePortrait());
    updateOrientation();
    const orientationMq = window.matchMedia('(orientation: portrait)');
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    orientationMq.addEventListener('change', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
      orientationMq.removeEventListener('change', updateOrientation);
    };
  }, []);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const primaryTrackRef = useRef<HTMLDivElement>(null);
  const isHoveringRef = useRef(false);
  const isPointerActiveRef = useRef(false);
  const manualPauseUntilRef = useRef(0);
  const virtualScrollPosRef = useRef(0);
  const hasSelectionRef = useRef(false);

  hasSelectionRef.current = activeSectionId !== null;

  // Colon blinking frequency identical to Home (1000ms toggle)
  useEffect(() => {
    const timer = setInterval(() => {
      setColonVisible((v) => !v);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Reset active selection on Escape key
  useEffect(() => {
    if (activeSectionId === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveSectionId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSectionId]);

  // Seamless auto-scroll + independent manual scrolling loop (horizontal in mobile portrait, vertical otherwise; stops on photo click)
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTime = performance.now();
    virtualScrollPosRef.current = isMobilePortrait ? container.scrollLeft : container.scrollTop;

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const primarySize = isMobilePortrait
        ? primaryTrackRef.current?.offsetWidth ?? 0
        : primaryTrackRef.current?.offsetHeight ?? 0;

      if (
        !prefersReducedMotion &&
        primarySize > 0 &&
        !hasSelectionRef.current &&
        !isHoveringRef.current &&
        !isPointerActiveRef.current &&
        now >= manualPauseUntilRef.current
      ) {
        const speedPxPerSec = 28;
        virtualScrollPosRef.current += speedPxPerSec * dt;
        if (virtualScrollPosRef.current >= primarySize) {
          virtualScrollPosRef.current -= primarySize;
        }
        if (isMobilePortrait) {
          container.scrollLeft = virtualScrollPosRef.current;
        } else {
          container.scrollTop = virtualScrollPosRef.current;
        }
      } else {
        virtualScrollPosRef.current = isMobilePortrait
          ? container.scrollLeft
          : container.scrollTop;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isMobilePortrait]);

  const handlePhotoStreamScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    const primarySize = isMobilePortrait
      ? primaryTrackRef.current?.offsetWidth ?? 0
      : primaryTrackRef.current?.offsetHeight ?? 0;
    if (!container || primarySize <= 0) return;

    const currentScroll = isMobilePortrait ? container.scrollLeft : container.scrollTop;

    // Seamless infinite wrap when scrolling past the primary set
    if (currentScroll >= primarySize) {
      const wrapped = currentScroll - primarySize;
      if (isMobilePortrait) {
        container.scrollLeft = wrapped;
      } else {
        container.scrollTop = wrapped;
      }
      virtualScrollPosRef.current = wrapped;
      return;
    }

    if (
      hasSelectionRef.current ||
      isHoveringRef.current ||
      isPointerActiveRef.current ||
      performance.now() < manualPauseUntilRef.current
    ) {
      virtualScrollPosRef.current = currentScroll;
    }
  }, [isMobilePortrait]);

  const handleManualScrollIntent = useCallback(() => {
    manualPauseUntilRef.current = performance.now() + 1200;
  }, []);

  const activeSection =
    activeSectionId !== null
      ? ABOUT_SECTIONS.find((section) => section.id === activeSectionId) ?? null
      : null;

  const hasSelection = activeSection !== null;

  const handlePhotoClick = (sectionId: string) => {
    setActiveSectionId((prev) => (prev === sectionId ? null : sectionId));
  };

  const renderSectionTextContent = (section: AboutSection) => {
    const hasArrowPrefix = section.title.startsWith('→ ');
    const titleLabel = hasArrowPrefix ? section.title.slice(2) : section.title;

    return (
      <div onClick={(e) => e.stopPropagation()} className="text-left animate-fadeIn">
        <div className="space-y-1">
          <h2 className={TYPE_H2}>
            {hasArrowPrefix ? (
              <>
                <span
                  className="block text-[50px] font-bold leading-none mb-2"
                  style={{ fontFamily: "'Noto Sans TC', sans-serif" }}
                  aria-hidden="true"
                >
                  →
                </span>
                <span className="block">{titleLabel}</span>
              </>
            ) : (
              section.title
            )}
          </h2>

          {section.subtitle && (
            <h3 className={TYPE_H3}>{section.subtitle}</h3>
          )}
        </div>

        {section.paragraphs.length > 0 && (
          <div className={`${TYPE_NORMAL} mt-5 sm:mt-6`}>
            {section.paragraphs.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </div>
        )}

        {section.hasLinks && (
          <nav
            aria-label="External links"
            className={`mt-2 flex flex-wrap items-center gap-x-6 gap-y-2.5 ${TYPE_H3}`}
          >
            {SOCIAL_LINKS.map((link) => {
              const isExternal = link.href.startsWith('http');
              return (
                <a
                  key={link.label}
                  href={link.href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  className="group inline-flex items-center gap-1 text-white hover:opacity-70 transition-opacity"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="w-4 h-4 text-white shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
                </a>
              );
            })}
          </nav>
        )}
      </div>
    );
  };

  const renderPhotoTrackSet = (
    copyKey: string,
    isDuplicate = false,
    horizontal = false
  ) => (
    <div
      ref={isDuplicate ? undefined : primaryTrackRef}
      className={
        horizontal
          ? 'flex flex-row items-center gap-4 pr-4 shrink-0'
          : 'flex flex-col gap-5 sm:gap-6 pb-5 sm:pb-6'
      }
      aria-hidden={isDuplicate || undefined}
    >
      {ABOUT_SECTIONS.map((section) => {
        const isSelected = activeSectionId === section.id;
        const isDimmed = hasSelection && !isSelected;

        return (
          <button
            key={`${copyKey}-${section.id}`}
            type="button"
            tabIndex={isDuplicate ? -1 : 0}
            onClick={(e) => {
              e.stopPropagation();
              handlePhotoClick(section.id);
            }}
            aria-pressed={!isDuplicate ? isSelected : undefined}
            aria-label={section.title}
            className={`group relative block text-left cursor-pointer focus-visible:outline-none overflow-hidden ${
              horizontal ? 'h-[136px] w-auto shrink-0' : 'w-full'
            }`}
          >
            <img
              src={section.image}
              alt={isDuplicate ? '' : section.alt}
              referrerPolicy="no-referrer"
              className={`block transition-transform duration-500 ease-out group-hover:scale-[1.015] ${
                horizontal ? 'h-full w-auto' : 'w-full h-auto'
              }`}
            />
            {/* Dark opacity mask applied ONLY to non-selected photos after a click */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-[#080808]/70 transition-opacity duration-300 ${
                isDimmed ? 'opacity-100 group-hover:opacity-45' : 'opacity-0'
              }`}
            />
          </button>
        );
      })}
    </div>
  );

  const renderStillTakingShape = () => (
    <p className={`${TYPE_H1} text-left`}>
      Still taking shape{' '}
      <span className="inline-flex items-baseline gap-2" aria-hidden="true">
        <span className="animate-dot-loop" style={{ animationDelay: '0s' }}>
          ...
        </span>
        <span className="animate-dot-loop" style={{ animationDelay: '0.45s' }}>
          ...
        </span>
        <span className="animate-dot-loop" style={{ animationDelay: '0.9s' }}>
          ...
        </span>
      </span>
    </p>
  );

  return (
    <div
      onClick={() => {
        if (activeSectionId !== null) {
          setActiveSectionId(null);
        }
      }}
      className="w-full min-h-[calc(100vh-3.5rem)] flex flex-col text-white font-sans bg-[#080808] pt-8 sm:pt-16"
    >
      {/* Sticky Page Header: 23:12 with breathing colon */}
      <header className="sticky top-14 z-40 w-full bg-[#080808]/95 backdrop-blur-md">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-row items-end justify-between gap-4 transition-all">
          <div className="space-y-1.5 min-w-0">
            <h1 className="text-5xl sm:text-7xl font-bold tracking-tighter text-[#ffffff] leading-none flex items-baseline select-none">
              <span>23</span>
              <span
                className={`mx-[1px] select-none transition-opacity duration-200 ${
                  colonVisible ? 'opacity-100' : 'opacity-20'
                }`}
              >
                :
              </span>
              <span>12</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#888888] font-normal leading-relaxed truncate">
              On cooking, and the act of remembering.
            </p>
          </div>
        </div>
      </header>

      <article className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-2 flex-1 flex flex-col">
        {isMobilePortrait ? (
          /* OPTION A (Mobile Portrait): Top horizontal auto-looping photo strip + inline text area directly below */
          <div className="flex-1 flex flex-col justify-between gap-6">
            <section aria-label="About photographs" className="w-full">
              <div
                ref={scrollContainerRef}
                onScroll={handlePhotoStreamScroll}
                onWheel={handleManualScrollIntent}
                onTouchStart={() => {
                  isPointerActiveRef.current = true;
                  handleManualScrollIntent();
                }}
                onTouchEnd={() => {
                  isPointerActiveRef.current = false;
                  handleManualScrollIntent();
                }}
                className="w-full flex flex-row overflow-x-auto overscroll-contain no-scrollbar"
              >
                {renderPhotoTrackSet('primary-h', false, true)}
                {renderPhotoTrackSet('loop-h', true, true)}
              </div>
            </section>

            <section aria-live="polite" className="w-full min-h-[150px] flex-1">
              {activeSection && renderSectionTextContent(activeSection)}
            </section>

            <div className="pt-4">{renderStillTakingShape()}</div>
          </div>
        ) : (
          /* Desktop / Tablet / Landscape: Left 1/2 Text + Right Vertical Auto-Looping Half-Size Photos */
          <div className="flex-1 flex flex-row items-stretch justify-between gap-8 sm:gap-10">
            <section
              aria-live="polite"
              className="w-1/2 shrink-0 flex flex-col justify-between landscape:h-[max(260px,calc(100vh-15.5rem))] sm:h-[max(280px,calc(100vh-15.5rem))] md:h-[calc(100vh-15.5rem)] md:min-h-[440px] text-left"
            >
              <div className="min-h-0">
                {activeSection && renderSectionTextContent(activeSection)}
              </div>

              <div className="pt-6 sm:pt-8 mt-auto">{renderStillTakingShape()}</div>
            </section>

            <section aria-label="About photographs" className="w-1/2 flex justify-end">
              <div
                ref={scrollContainerRef}
                onScroll={handlePhotoStreamScroll}
                onWheel={handleManualScrollIntent}
                onMouseEnter={() => {
                  isHoveringRef.current = true;
                }}
                onMouseLeave={() => {
                  isHoveringRef.current = false;
                }}
                onTouchStart={() => {
                  isPointerActiveRef.current = true;
                  handleManualScrollIntent();
                }}
                onTouchEnd={() => {
                  isPointerActiveRef.current = false;
                  handleManualScrollIntent();
                }}
                className="w-[180px] sm:w-[210px] lg:w-[230px] landscape:h-[max(260px,calc(100vh-15.5rem))] sm:h-[max(280px,calc(100vh-15.5rem))] md:h-[calc(100vh-15.5rem)] md:min-h-[440px] overflow-y-auto overscroll-contain no-scrollbar"
              >
                {renderPhotoTrackSet('primary-v', false, false)}
                {renderPhotoTrackSet('loop-v', true, false)}
              </div>
            </section>
          </div>
        )}
      </article>

      {/* Bottom Single-Pass RTL Looping Copyright Marquee */}
      <footer className="mt-auto w-full overflow-hidden pt-1 pb-4 sm:pt-1.5 sm:pb-4 select-none">
        <div className="animate-marquee-rtl-single text-[11px] sm:text-xs font-normal tracking-[0.03em] text-[#888888]">
          {COPYRIGHT_TEXT}
        </div>
      </footer>
    </div>
  );
};

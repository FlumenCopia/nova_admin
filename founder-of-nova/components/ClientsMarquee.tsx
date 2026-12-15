'use client';

import { useEffect, useRef } from 'react';
import { ClientItem } from '../types';

interface ClientsMarqueeProps {
  title?: string;
  clients?: ClientItem[];
}

const MAIN_LOGOS_LIMIT = 12;

export default function ClientsMarquee({
  title = 'OUR ESTEEMED CLIENTS & BRAND PARTNERS',
  clients = [],
}: ClientsMarqueeProps) {
  const swiperRef = useRef<HTMLDivElement | null>(null);
  const isDownRef = useRef(false);
  const isHoverRef = useRef(false);
  const manualPauseUntilRef = useRef(0);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const posRef = useRef(0);

  const activeClients = (clients || []).filter((c) => c.isActive !== false);
  const markedLogos = activeClients.filter((c) => c.isFeatured);
  const mainLogos = markedLogos.length > 0 ? markedLogos : activeClients.slice(0, MAIN_LOGOS_LIMIT);
  const moreLogos = markedLogos.length > 0 ? activeClients.filter((c) => !c.isFeatured) : activeClients.slice(MAIN_LOGOS_LIMIT);

  let singleSet = moreLogos;
  while (singleSet.length > 0 && singleSet.length < 8) {
    singleSet = [...singleSet, ...moreLogos];
  }
  const loopLogos = singleSet.length > 0 ? [...singleSet, ...singleSet] : [];

  useEffect(() => {
    if (loopLogos.length === 0) return;
    let rafId = 0;
    let lastTime = performance.now();
    const speed = 46;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const el = swiperRef.current;

      if (el && !isHoverRef.current && !isDownRef.current && Date.now() > manualPauseUntilRef.current) {
        const half = el.scrollWidth / 2;
        if (half > 0) {
          posRef.current += speed * dt;
          if (posRef.current >= half) {
            posRef.current -= half;
          }
          el.scrollLeft = posRef.current;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [loopLogos.length]);

  if (activeClients.length === 0) {
    return null;
  }

  const scrollSwiper = (direction: 'prev' | 'next') => {
    const el = swiperRef.current;
    if (!el) return;
    const half = el.scrollWidth / 2;
    const step = 242;
    manualPauseUntilRef.current = Date.now() + 1800;

    if (direction === 'prev') {
      if (el.scrollLeft < step && half > 0) {
        el.scrollLeft += half;
      }
      el.scrollBy({ left: -step, behavior: 'smooth' });
    } else {
      if (half > 0 && el.scrollLeft >= half) {
        el.scrollLeft -= half;
      }
      el.scrollBy({ left: step, behavior: 'smooth' });
    }

    setTimeout(() => {
      if (swiperRef.current) {
        const h = swiperRef.current.scrollWidth / 2;
        if (h > 0 && swiperRef.current.scrollLeft >= h) {
          swiperRef.current.scrollLeft -= h;
        }
        posRef.current = swiperRef.current.scrollLeft;
      }
    }, 400);
  };

  const resolveLogoSrc = (logo: ClientItem) => {
    if (logo.logoUrl) {
      if (logo.logoUrl.startsWith('http://') || logo.logoUrl.startsWith('https://') || logo.logoUrl.startsWith('//')) {
        return logo.logoUrl;
      }
      if (logo.logoUrl.startsWith('/uploads/')) {
        const host =
          typeof window !== 'undefined' &&
          (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
            ? 'http://localhost:5000'
            : 'https://api.novainnovations.in';
        return `${host}${logo.logoUrl}`;
      }
      if (logo.logoUrl.startsWith('/client-logos/')) {
        return logo.logoUrl;
      }
      return `/client-logos/${logo.logoUrl.replace(/^\//, '')}`;
    }
    if (logo.file) {
      const clean = logo.file.replace(/^client_/, '');
      return `/client-logos/${clean}`;
    }
    return '';
  };

  const hideOnError = (selector: string) => (e: React.SyntheticEvent<HTMLImageElement>) => {
    const item = e.currentTarget.closest(selector) as HTMLElement | null;
    if (item) item.style.display = 'none';
  };

  return (
    <section className="partners-section" id="partners">
      <div className="partners-title-wrap">
        <span className="partners-title">{title}</span>
      </div>

      {/* Fixed 6-column grid for main client logos */}
      <div className="partners-logo-grid" role="list" aria-label={title}>
        {mainLogos.map((logo, lIdx) => (
          <div className="partner-logo-item" title={logo.name} key={logo.id || `logo-${lIdx}`} role="listitem">
            <img
              src={resolveLogoSrc(logo)}
              alt={logo.name}
              className="partner-logo-img"
              loading="lazy"
              onError={hideOnError('.partner-logo-item')}
            />
          </div>
        ))}
      </div>

      {/* Bottom infinite loop swiper for additional brand partners */}
      {loopLogos.length > 0 && (
        <div className="partners-swiper-section">
          <div className="partners-swiper-header">
            <span className="partners-swiper-label">More Brand Partners</span>
            <div className="partners-swiper-nav">
              <button
                type="button"
                className="partners-swiper-btn"
                aria-label="Previous brand partners"
                onClick={() => scrollSwiper('prev')}
              >
                <i className="fa-solid fa-chevron-left"></i>
              </button>
              <button
                type="button"
                className="partners-swiper-btn"
                aria-label="Next brand partners"
                onClick={() => scrollSwiper('next')}
              >
                <i className="fa-solid fa-chevron-right"></i>
              </button>
            </div>
          </div>

          <div
            ref={swiperRef}
            className="partners-swiper-track"
            role="list"
            aria-label="More Brand Partners"
            onMouseEnter={() => { isHoverRef.current = true; }}
            onMouseLeave={() => {
              isHoverRef.current = false;
              isDownRef.current = false;
              if (swiperRef.current) posRef.current = swiperRef.current.scrollLeft;
            }}
            onMouseDown={(e) => {
              if (!swiperRef.current) return;
              isDownRef.current = true;
              startXRef.current = e.pageX - swiperRef.current.offsetLeft;
              scrollLeftRef.current = swiperRef.current.scrollLeft;
            }}
            onMouseUp={() => {
              isDownRef.current = false;
              if (swiperRef.current) posRef.current = swiperRef.current.scrollLeft;
            }}
            onMouseMove={(e) => {
              if (!isDownRef.current || !swiperRef.current) return;
              e.preventDefault();
              const el = swiperRef.current;
              const x = e.pageX - el.offsetLeft;
              let next = scrollLeftRef.current - (x - startXRef.current);
              const half = el.scrollWidth / 2;
              if (half > 0) {
                if (next < 0) {
                  next += half;
                  scrollLeftRef.current += half;
                } else if (next >= half) {
                  next -= half;
                  scrollLeftRef.current -= half;
                }
              }
              el.scrollLeft = next;
              posRef.current = next;
            }}
          >
            {loopLogos.map((logo, lIdx) => (
              <div
                className="partners-swiper-item"
                title={logo.name}
                key={`${logo.id || 'more'}-${lIdx}`}
                role="listitem"
                aria-hidden={lIdx >= singleSet.length ? 'true' : undefined}
              >
                <img
                  src={resolveLogoSrc(logo)}
                  alt={logo.name}
                  className="partner-logo-img"
                  loading="lazy"
                  draggable={false}
                  onError={hideOnError('.partners-swiper-item')}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

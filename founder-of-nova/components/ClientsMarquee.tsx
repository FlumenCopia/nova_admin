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
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

  const activeClients = (clients || []).filter((c) => c.isActive !== false);
  const markedLogos = activeClients.filter((c) => c.isFeatured);
  const mainLogos = markedLogos.length > 0 ? markedLogos : activeClients.slice(0, MAIN_LOGOS_LIMIT);
  const moreLogos = markedLogos.length > 0 ? activeClients.filter((c) => !c.isFeatured) : activeClients.slice(MAIN_LOGOS_LIMIT);

  useEffect(() => {
    if (moreLogos.length === 0) return;
    const timer = setInterval(() => {
      const el = swiperRef.current;
      if (!el || isDownRef.current) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;
      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: 220, behavior: 'smooth' });
      }
    }, 3200);
    return () => clearInterval(timer);
  }, [moreLogos.length]);

  if (activeClients.length === 0) {
    return null;
  }

  const scrollSwiper = (direction: 'prev' | 'next') => {
    const el = swiperRef.current;
    if (!el) return;
    const step = Math.max(220, Math.round(el.clientWidth * 0.6));
    if (direction === 'prev') {
      if (el.scrollLeft <= 8) {
        el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: -step, behavior: 'smooth' });
      }
    } else {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }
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

      {/* Fixed 4-column grid for main client logos */}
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

      {/* Bottom horizontal swiper for additional brand partners */}
      {moreLogos.length > 0 && (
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
            onMouseDown={(e) => {
              if (!swiperRef.current) return;
              isDownRef.current = true;
              startXRef.current = e.pageX - swiperRef.current.offsetLeft;
              scrollLeftRef.current = swiperRef.current.scrollLeft;
            }}
            onMouseLeave={() => { isDownRef.current = false; }}
            onMouseUp={() => { isDownRef.current = false; }}
            onMouseMove={(e) => {
              if (!isDownRef.current || !swiperRef.current) return;
              e.preventDefault();
              const x = e.pageX - swiperRef.current.offsetLeft;
              swiperRef.current.scrollLeft = scrollLeftRef.current - (x - startXRef.current);
            }}
          >
            {moreLogos.map((logo, lIdx) => (
              <div className="partners-swiper-item" title={logo.name} key={logo.id || `more-${lIdx}`} role="listitem">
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

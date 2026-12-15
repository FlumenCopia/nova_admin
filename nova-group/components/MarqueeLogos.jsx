'use client';

import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchApi, getMediaUrl } from '../lib/api';

const MAIN_LOGOS_LIMIT = 12;

export default function MarqueeLogos() {
  const [logos, setLogos] = useState([]);
  const [loading, setLoading] = useState(true);
  const swiperRef = useRef(null);
  const isDownRef = useRef(false);
  const isHoverRef = useRef(false);
  const manualPauseUntilRef = useRef(0);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const posRef = useRef(0);

  useEffect(() => {
    async function fetchDynamicLogos() {
      try {
        const json = await fetchApi('/public/clients');
        if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
          const mapped = json.data.map((item) => ({
            id: item._id || item.id || item.name,
            name: item.name,
            src: getMediaUrl(item.logoUrl, '/logo.png'),
            isFeatured: Boolean(item.isFeatured),
          }));
          setLogos(mapped);
        } else {
          setLogos([]);
        }
      } catch (err) {
        console.error('Failed to load dynamic client logos:', err);
        setLogos([]);
      } finally {
        setLoading(false);
      }
    }
    fetchDynamicLogos();
  }, []);

  const markedLogos = logos.filter((logo) => logo.isFeatured);
  const mainLogos = markedLogos.length > 0 ? markedLogos : logos.slice(0, MAIN_LOGOS_LIMIT);
  const moreLogos = markedLogos.length > 0 ? logos.filter((logo) => !logo.isFeatured) : logos.slice(MAIN_LOGOS_LIMIT);

  // Ensure one full cycle is wider than the viewport, then duplicate for a seamless infinite loop
  let singleSet = moreLogos;
  while (singleSet.length > 0 && singleSet.length < 8) {
    singleSet = [...singleSet, ...moreLogos];
  }
  const loopLogos = singleSet.length > 0 ? [...singleSet, ...singleSet] : [];

  useEffect(() => {
    if (loopLogos.length === 0) return;
    let rafId = 0;
    let lastTime = performance.now();
    const speed = 46; // px per second

    const tick = (now) => {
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

  const scrollSwiper = (direction) => {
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

  if (loading || !logos || logos.length === 0) {
    return null;
  }

  return (
    <section className="partners-section" id="partners">
      <div className="container">
        <div className="partners-header">
          <span className="partners-eyebrow">
            Our Esteemed Clients &amp; Brand Partners
          </span>
        </div>

        {/* Fixed 6-column grid for main client logos */}
        <div className="partners-logo-grid" role="list" aria-label="Main Clients and Brand Partners">
          {mainLogos.map((logo, index) => (
            <div key={logo.id || index} className="partner-logo-item" title={logo.name} role="listitem">
              <img
                src={logo.src}
                alt={logo.name}
                className="partner-logo-img"
                loading="lazy"
                onError={(e) => {
                  const item = e.currentTarget.closest('.partner-logo-item');
                  if (item) item.style.display = 'none';
                }}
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
                  <ChevronLeft size={16} strokeWidth={2.4} />
                </button>
                <button
                  type="button"
                  className="partners-swiper-btn"
                  aria-label="Next brand partners"
                  onClick={() => scrollSwiper('next')}
                >
                  <ChevronRight size={16} strokeWidth={2.4} />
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
              onScroll={() => {
                if (!swiperRef.current || !isDownRef.current) return;
                posRef.current = swiperRef.current.scrollLeft;
              }}
            >
              {loopLogos.map((logo, index) => (
                <div
                  key={`${logo.id || 'more'}-${index}`}
                  className="partners-swiper-item"
                  title={logo.name}
                  role="listitem"
                  aria-hidden={index >= singleSet.length ? 'true' : undefined}
                >
                  <img
                    src={logo.src}
                    alt={logo.name}
                    className="partner-logo-img"
                    loading="lazy"
                    draggable={false}
                    onError={(e) => {
                      const item = e.currentTarget.closest('.partners-swiper-item');
                      if (item) item.style.display = 'none';
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

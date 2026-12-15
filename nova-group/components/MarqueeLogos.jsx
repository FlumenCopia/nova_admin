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
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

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

  const scrollSwiper = (direction) => {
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

        {/* Fixed 4-column grid for main client logos */}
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
              {moreLogos.map((logo, index) => (
                <div key={logo.id || `more-${index}`} className="partners-swiper-item" title={logo.name} role="listitem">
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

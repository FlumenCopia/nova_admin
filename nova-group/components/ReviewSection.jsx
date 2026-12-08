'use client';

import { useState, useEffect, useRef } from 'react';
import { Star, Quote, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchApi } from '../lib/api';

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'NV'
  );
}

export default function ReviewSection() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [slidesPerView, setSlidesPerView] = useState(3);
  const touchStartX = useRef(null);

  useEffect(() => {
    async function loadTestimonials() {
      try {
        const res = await fetchApi('/public/testimonials');
        if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
          setReviews(res.data);
        } else {
          setReviews([]);
        }
      } catch (err) {
        setReviews([]);
      } finally {
        setLoading(false);
      }
    }
    loadTestimonials();
  }, []);

  useEffect(() => {
    const updateSlidesPerView = () => {
      if (window.innerWidth < 768) {
        setSlidesPerView(1);
      } else if (window.innerWidth < 1024) {
        setSlidesPerView(2);
      } else {
        setSlidesPerView(3);
      }
    };
    updateSlidesPerView();
    window.addEventListener('resize', updateSlidesPerView);
    return () => window.removeEventListener('resize', updateSlidesPerView);
  }, []);

  const visibleCount = Math.min(slidesPerView, Math.max(reviews.length, 1));
  const maxIndex = Math.max(0, reviews.length - visibleCount);

  useEffect(() => {
    if (currentIndex > maxIndex) {
      setCurrentIndex(maxIndex);
    }
  }, [currentIndex, maxIndex]);

  if (loading || !reviews || reviews.length === 0) {
    return null;
  }

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  };

  const showControls = reviews.length > visibleCount;

  return (
    <section
      id="reviews"
      style={{
        padding: 'clamp(48px, 8vw, 88px) 0',
        background: 'var(--bg-secondary, #f8fafc)',
        borderTop: '1px solid var(--border-color, #e2e8f0)',
        borderBottom: '1px solid var(--border-color, #e2e8f0)',
      }}
    >
      <div className="container">
        <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto clamp(32px, 5vw, 52px)' }}>
          <span
            style={{
              color: 'var(--brand-red, #e02b20)',
              fontWeight: 700,
              textTransform: 'uppercase',
              fontSize: '0.85rem',
              letterSpacing: '0.08em',
              display: 'inline-block',
              marginBottom: '8px',
            }}
          >
            Client Testimonials
          </span>
          <h2 className="heading-lg" style={{ marginBottom: '14px' }}>
            Trusted by Kerala&apos;s Leading Brands
          </h2>
          <p className="subheading" style={{ margin: '0 auto' }}>
            Hear what our corporate partners and retail clients say about our outdoor hoardings, transit branding, and overnight campaign execution.
          </p>
        </div>

        {/* Swiper Container */}
        <div
          style={{ position: 'relative' }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div style={{ overflow: 'hidden', width: '100%' }}>
            <div
              style={{
                display: 'flex',
                transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
                transform: `translateX(-${(currentIndex * 100) / visibleCount}%)`,
              }}
            >
              {reviews.map((review, index) => (
                <div
                  key={review._id || review.id || index}
                  style={{
                    flex: `0 0 ${100 / visibleCount}%`,
                    maxWidth: `${100 / visibleCount}%`,
                    padding: '0 10px',
                    boxSizing: 'border-box',
                  }}
                >
                  <div
                    style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      padding: 'clamp(20px, 4vw, 28px)',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '20px',
                      height: '100%',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '16px',
                        }}
                      >
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {Array.from({ length: review.rating || 5 }).map((_, idx) => (
                            <Star key={idx} size={16} fill="#f59e0b" color="#f59e0b" />
                          ))}
                        </div>
                        <Quote size={22} color="rgba(224, 43, 32, 0.25)" />
                      </div>

                      <p
                        style={{
                          fontSize: '0.96rem',
                          lineHeight: 1.65,
                          color: '#334155',
                          margin: 0,
                        }}
                      >
                        &ldquo;{review.text}&rdquo;
                      </p>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        paddingTop: '16px',
                        borderTop: '1px solid #f1f5f9',
                      }}
                    >
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '50%',
                          background: 'rgba(224, 43, 32, 0.1)',
                          color: 'var(--brand-red, #e02b20)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(review.name)}
                      </div>
                      <div>
                        <h4
                          style={{
                            margin: 0,
                            fontSize: '0.95rem',
                            fontWeight: 700,
                            color: '#0f172a',
                          }}
                        >
                          {review.name}
                        </h4>
                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.82rem',
                            color: '#64748b',
                          }}
                        >
                          {review.role}
                          {review.location ? ` • ${review.location}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Swiper Navigation Controls */}
          {showControls && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '16px',
                marginTop: '28px',
              }}
            >
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous review"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  color: '#0f172a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
                }}
              >
                <ChevronLeft size={18} />
              </button>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to slide ${idx + 1}`}
                    onClick={() => setCurrentIndex(idx)}
                    style={{
                      width: currentIndex === idx ? '22px' : '8px',
                      height: '8px',
                      borderRadius: '9999px',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      background: currentIndex === idx ? 'var(--brand-red, #e02b20)' : '#cbd5e1',
                      transition: 'all 0.25s ease',
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next review"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  color: '#0f172a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
                }}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

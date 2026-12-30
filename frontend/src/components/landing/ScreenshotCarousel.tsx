import React, { useEffect, useState } from 'react';

interface Slide {
  src: string;
  alt: string;
  title: string;
  caption: string;
  pathLabel: string;
}

const SLIDES: Slide[] = [
  {
    src: `${process.env.PUBLIC_URL}/screenshots/dashboard.png`,
    alt: 'AI Stock Assistant Dashboard showing inventory metrics and category charts',
    title: 'Real-Time Inventory Dashboard',
    caption: 'Track total products, low-stock alerts, out-of-stock items, and stock distribution by category at a glance.',
    pathLabel: 'Dashboard',
  },
  {
    src: `${process.env.PUBLIC_URL}/screenshots/inventory.png`,
    alt: 'Inventory table with SKU, location, status badges, and stock adjustment actions',
    title: 'Inventory Table & Stock Adjustments',
    caption: 'Search, filter, inspect adjustment history, and update stock levels with role-based controls.',
    pathLabel: 'Inventory',
  },
  {
    src: `${process.env.PUBLIC_URL}/screenshots/image-search.png`,
    alt: 'AI Image Search powered by browser-based TensorFlow.js MobileNet',
    title: 'AI-Powered Image Search',
    caption: 'Upload a photo of any part or tool to match it against warehouse stock using on-device MobileNet classification.',
    pathLabel: 'Image Search',
  },
  {
    src: `${process.env.PUBLIC_URL}/screenshots/warehouse.png`,
    alt: 'Warehouse Query tool searching by Isle-Row-Shelf location, SKU, or item name',
    title: 'Instant Warehouse Location Lookup',
    caption: 'Find any item by Isle-Row-Shelf coordinates, SKU, or name so warehouse staff locate stock in seconds.',
    pathLabel: 'Warehouse Query',
  },
];

const AUTO_ADVANCE_MS = 4500;

const ScreenshotCarousel: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % SLIDES.length);
  };

  const activeSlide = SLIDES[activeIndex];

  return (
    <section
      aria-label="Application preview screenshots"
      className="mt-10 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center space-x-2">
          <span className="w-3 h-3 rounded-full bg-red-400 inline-block" />
          <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
          <span className="w-3 h-3 rounded-full bg-green-400 inline-block" />
          <span className="ml-3 text-xs font-medium text-gray-500">
            AI Stock Assistant — {activeSlide.pathLabel}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous screenshot"
            className="px-2.5 py-1 text-sm rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next screenshot"
            className="px-2.5 py-1 text-sm rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
          >
            Next
          </button>
        </div>
      </div>

      <div className="relative bg-gray-100">
        <img
          src={activeSlide.src}
          alt={activeSlide.alt}
          className="w-full h-auto block object-cover max-h-[540px]"
        />
      </div>

      <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-gray-200">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {activeSlide.title}
          </h2>
          <p className="text-sm text-gray-600 mt-1">{activeSlide.caption}</p>
        </div>

        <div className="flex items-center space-x-2 shrink-0" role="tablist" aria-label="Select screenshot">
          {SLIDES.map((slide, index) => (
            <button
              key={slide.title}
              type="button"
              role="tab"
              aria-selected={index === activeIndex}
              aria-label={`View ${slide.title}`}
              onClick={() => setActiveIndex(index)}
              className={`h-2.5 rounded-full transition-all ${
                index === activeIndex
                  ? 'w-8 bg-blue-600'
                  : 'w-2.5 bg-gray-300 hover:bg-gray-400'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ScreenshotCarousel;

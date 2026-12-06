import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Carousel = ({ items, renderItem, slideWidth = 'w-64', showArrows = true, autoSlide = false, interval = 5000 }) => {
  const [currentSlide, setCurrentSlide] = React.useState(0);
  const [_isAutoSliding, setIsAutoSliding] = React.useState(false);

  React.useEffect(() => {
    if (autoSlide && items.length > 1) {
      setIsAutoSliding(true);
      const timer = setInterval(() => {
        setCurrentSlide(prev => (prev + 1) % items.length);
      }, interval);
      return () => {
        clearInterval(timer);
        setIsAutoSliding(false);
      };
    }
  }, [autoSlide, items.length, interval]);

  const prevSlide = () => setCurrentSlide(prev => (prev - 1 + items.length) % items.length);
  const nextSlide = () => setCurrentSlide(prev => (prev + 1) % items.length);

  return (
    <div className="relative">
      {/* Slides */}
      <div className="overflow-hidden">
        <div 
          className="flex transition-transform duration-300"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {items.map((item, i) => (
            <div key={i} className={`flex-shrink-0 ${slideWidth}`}>
              {renderItem(item, i)}
            </div>
          ))}
        </div>
      </div>

      {/* Navigation arrows */}
      {showArrows && items.length > 1 && (
        <>
          <button
            onClick={prevSlide}
            className="absolute left-0 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 rounded-full p-2 transition-all z-10"
            aria-label="Previous slide"
          >
            <ChevronLeft size={20} className="text-white" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-0 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 rounded-full p-2 transition-all z-10"
            aria-label="Next slide"
          >
            <ChevronRight size={20} className="text-white" />
          </button>
        </>
      )}

      {/* Dots */}
      {items.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSlide(i)}
              className={`w-2 h-2 rounded-full transition-all ${
                i === currentSlide ? 'bg-kz-primary w-4' : 'bg-white/40 hover:bg-white/60'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
'use client';
import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Calendar } from 'lucide-react';

export type TimeFilterValue = '24h' | '48h' | '7d' | '30d';

interface TimeFilterOption {
  value: TimeFilterValue;
  label: string;
  labelBn?: string;
}

const filterOptions: TimeFilterOption[] = [
  { value: '24h', label: 'Last 24 Hours', labelBn: 'গত ২৪ ঘণ্টা' },
  { value: '48h', label: 'Last 48 Hours', labelBn: 'গত ৪৮ ঘণ্টা' },
  { value: '7d', label: 'Last 7 Days', labelBn: 'গত ৭ দিন' },
  { value: '30d', label: 'Last 30 Days', labelBn: 'গত ৩০ দিন' },
];

interface TimeFilterProps {
  value: TimeFilterValue;
  onChange: (value: TimeFilterValue) => void;
  className?: string;
}

export function getFilterDate(filter: TimeFilterValue): Date {
  const now = new Date();
  switch (filter) {
    case '24h':
      return new Date(now.getTime() - 24 * 60 * 60 * 1000);
    case '48h':
      return new Date(now.getTime() - 48 * 60 * 60 * 1000);
    case '7d':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case '30d':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    default:
      return new Date(now.getTime() - 24 * 60 * 60 * 1000);
  }
}

export function filterByDate<T extends { createdAt: string }>(
  items: T[],
  filter: TimeFilterValue
): T[] {
  const filterDate = getFilterDate(filter);
  return items.filter(item => new Date(item.createdAt) >= filterDate);
}

export default function TimeFilter({ value, onChange, className = '' }: TimeFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = filterOptions.find(opt => opt.value === value) || filterOptions[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[#1a1f2e] border border-[#2c3e50] rounded-lg text-gray-300 hover:border-[#00d084] hover:text-[#00d084] transition-all text-xs sm:text-sm min-w-[100px] sm:min-w-[140px]"
      >
        <Calendar className="w-3 h-3 sm:w-4 sm:h-4 text-gray-500 flex-shrink-0" />
        <span className="truncate">{selectedOption.label}</span>
        <ChevronDown className={`w-3 h-3 sm:w-4 sm:h-4 text-gray-500 transition-transform flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 top-full left-0 mt-1 w-full min-w-[160px] bg-[#1a1f2e] border border-[#2c3e50] rounded-lg shadow-xl overflow-hidden">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`w-full text-left px-3 py-2.5 text-xs sm:text-sm flex items-center justify-between transition-colors ${
                value === option.value
                  ? 'bg-[#00d084] text-gray-900 font-semibold'
                  : 'text-gray-300 hover:bg-[#2c3e50] hover:text-white'
              }`}
            >
              <span>{option.label}</span>
              {value === option.value && (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}


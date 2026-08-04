import React from 'react';
import { Calendar, Filter } from 'lucide-react';
import './DateFilterBar.css';

const FILTER_OPTIONS = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Daily (Today)' },
  { key: 'week', label: 'Weekly' },
  { key: 'month', label: 'Monthly' },
  { key: 'year', label: 'Yearly' },
  { key: 'custom', label: 'Custom Range' },
];

const DateFilterBar = ({
  dateFilter,
  startDate,
  endDate,
  onFilterChange,
  onStartDateChange,
  onEndDateChange,
  className = '',
}) => {
  return (
    <div className={`date-filter-bar ${className}`}>
      <div className="date-filter-bar__header">
        <Filter size={16} className="date-filter-bar__icon" />
        <span className="date-filter-bar__title">Period Filter:</span>
      </div>

      <div className="date-filter-bar__pills">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            className={`date-filter-pill ${dateFilter === opt.key ? 'date-filter-pill--active' : ''}`}
            onClick={() => onFilterChange(opt.key)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {dateFilter === 'custom' && (
        <div className="date-filter-bar__custom-range animate-fade-in">
          <div className="date-filter-input-group">
            <Calendar size={14} className="date-filter-input-icon" />
            <label htmlFor="startDate">From:</label>
            <input
              id="startDate"
              type="date"
              className="date-filter-input"
              value={startDate || ''}
              onChange={(e) => onStartDateChange(e.target.value)}
            />
          </div>
          <div className="date-filter-input-group">
            <Calendar size={14} className="date-filter-input-icon" />
            <label htmlFor="endDate">To:</label>
            <input
              id="endDate"
              type="date"
              className="date-filter-input"
              value={endDate || ''}
              onChange={(e) => onEndDateChange(e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default DateFilterBar;

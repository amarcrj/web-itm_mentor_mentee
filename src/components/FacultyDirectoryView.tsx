import React, { useState } from 'react';
import { Building2, Clock, MapPin, Search } from 'lucide-react';
import { ITM_SCHOOLS, MentorProfile } from '../types/mentoring';

interface FacultyDirectoryViewProps {
  mentors: MentorProfile[];
}

export const FacultyDirectoryView: React.FC<FacultyDirectoryViewProps> = ({ mentors }) => {
  const [query, setQuery] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('All');

  const filtered = mentors.filter((m) => {
    if (schoolFilter !== 'All' && m.school !== schoolFilter) return false;
    const q = query.trim().toLowerCase();
    if (
      q &&
      !m.name.toLowerCase().includes(q) &&
      !m.designation.toLowerCase().includes(q) &&
      !m.employeeId.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search faculty mentor, designation, ID..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>

        <select
          value={schoolFilter}
          onChange={(e) => setSchoolFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="All">All ITM University Schools</option>
          {ITM_SCHOOLS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-600">
          No faculty mentors registered in this directory filter yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <div key={m.uid} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                  <span className="font-mono">{m.employeeId}</span>
                  <span className="font-mono tabular-nums">Max {m.maxCapacity} mentees</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{m.name}</h3>
                <div className="text-xs text-[#8b1e24] font-medium mt-0.5">{m.designation}</div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{m.school}</span>
                  </div>
                  {m.cabinNo && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{m.cabinNo}</span>
                    </div>
                  )}
                  {m.officeHours && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{m.officeHours}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

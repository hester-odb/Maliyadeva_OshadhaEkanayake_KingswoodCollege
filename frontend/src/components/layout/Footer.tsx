import React from "react";
import { Sprout } from "lucide-react";

export const Footer: React.FC = () => (
  <footer className="mt-16 border-t border-slate-200 bg-white">
    <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
      <div className="flex items-center gap-2">
        <Sprout className="h-4 w-4 text-paddy-600" />
        <span className="font-semibold text-slate-700">GoviLink Sri Lanka</span>
        <span>— Reducing Post-Harvest Waste & Connecting DECs Locally</span>
      </div>
      <p className="text-xs">
        Mocked Sri Lankan agricultural data for competition demonstration. Local SQLite + Flask + React.
      </p>
    </div>
  </footer>
);

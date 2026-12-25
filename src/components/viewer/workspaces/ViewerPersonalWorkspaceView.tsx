'use client';

import React from 'react';
import { useViewer } from '@/contexts/ViewerContext';
import { Bookmark, Trash2 } from 'lucide-react';

export default function ViewerPersonalWorkspaceView() {
  const { bookmarks, toggleBookmark, selectEntity } = useViewer();

  return (
    <div className="rounded-lg border border-slate-400/15 bg-[#0a111f] p-4">
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
        <Bookmark className="h-4 w-4 text-amber-300" />
        Bookmarked Items ({bookmarks.length})
      </div>
      {bookmarks.length === 0 ? (
        <div className="text-xs text-slate-500">No bookmarks yet. Bookmark any item from the Inspector.</div>
      ) : (
        <div className="space-y-2 text-xs">
          {bookmarks.map((id) => (
            <div key={id} className="flex items-center justify-between rounded border border-slate-400/10 bg-[#070c16] px-3 py-2.5">
              <button
                type="button"
                onClick={() => selectEntity({ type: 'incident', id, label: id })}
                className="font-mono font-semibold text-emerald-300 hover:underline"
              >
                {id}
              </button>
              <button
                type="button"
                onClick={() => toggleBookmark(id)}
                className="text-slate-400 hover:text-red-400"
                title="Remove bookmark"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

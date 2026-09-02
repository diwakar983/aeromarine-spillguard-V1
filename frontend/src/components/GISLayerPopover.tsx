/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { Layers, X, Eye, EyeOff, Check } from 'lucide-react';

export interface GISLayerPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  layersVisible: {
    sarImage?: boolean;
    sarSwath: boolean;
    oilSlick: boolean;
    hindcast: boolean;
    forecast: boolean;
    aisTracks: boolean;
    liveAis: boolean;
    metoceanVectors?: boolean;
    mpas: boolean;
    eez?: boolean;
  };
  onToggleLayer: (layerKey: keyof GISLayerPopoverProps['layersVisible']) => void;
  opacity: number;
  onOpacityChange: (value: number) => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

export const GISLayerPopover: React.FC<GISLayerPopoverProps> = ({
  isOpen,
  onClose,
  layersVisible,
  onToggleLayer,
  opacity,
  onOpacityChange,
  triggerRef,
}) => {
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close on Outside Click or Escape Key
  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        (!triggerRef?.current || !triggerRef.current.contains(target))
      ) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;

  const layerItems: Array<{
    key: keyof GISLayerPopoverProps['layersVisible'];
    label: string;
    indicatorColor: string;
    indicatorType: 'bar' | 'dot' | 'ring';
  }> = [
    {
      key: 'sarImage',
      label: 'SAR Image (Sentinel-1)',
      indicatorColor: '#06b6d4',
      indicatorType: 'bar',
    },
    {
      key: 'oilSlick',
      label: 'Oil Slick Polygon',
      indicatorColor: '#f43f5e',
      indicatorType: 'bar',
    },
    {
      key: 'hindcast',
      label: 'Hindcast Origin',
      indicatorColor: '#fb923c',
      indicatorType: 'dot',
    },
    {
      key: 'forecast',
      label: 'Forecast Plume',
      indicatorColor: '#38bdf8',
      indicatorType: 'dot',
    },
    {
      key: 'aisTracks',
      label: 'AIS Suspect Tracks',
      indicatorColor: '#f87171',
      indicatorType: 'bar',
    },
    {
      key: 'liveAis',
      label: 'Live AIS Fleet',
      indicatorColor: '#34d399',
      indicatorType: 'dot',
    },
    {
      key: 'eez',
      label: 'India EEZ & Special Areas',
      indicatorColor: '#f59e0b',
      indicatorType: 'bar',
    },
    {
      key: 'mpas',
      label: 'Protected Marine Areas',
      indicatorColor: '#10b981',
      indicatorType: 'ring',
    },
    {
      key: 'sarSwath',
      label: 'SAR Swath Footprint',
      indicatorColor: '#22d3ee',
      indicatorType: 'bar',
    },
  ];

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="GIS Layer Stack"
      style={{
        position: 'absolute',
        right: 'calc(100% + 14px)',
        top: '50%',
        transform: 'translateY(-50%)',
        width: '320px',
        minHeight: '230px',
        maxHeight: '320px',
        height: 'auto',
        borderRadius: '16px',
        backgroundColor: '#121A23',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)',
        zIndex: 10000,
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        userSelect: 'none',
      }}
      className="map-floating-popover font-sans text-xs"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-white/[0.08] shrink-0">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span className="font-heading font-bold text-white text-xs tracking-wider uppercase">
            GIS Layer Stack
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-md transition"
          title="Close Layer Stack (Esc)"
          aria-label="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable Body: Layer Checklist */}
      <div className="flex flex-col gap-1 overflow-y-auto max-h-[160px] pr-1 flex-1">
        {layerItems.map((item) => {
          const isChecked = !!layersVisible[item.key];
          return (
            <div
              key={item.key}
              onClick={() => onToggleLayer(item.key)}
              className="flex items-center justify-between py-1.5 px-2 rounded-[8px] hover:bg-[#1B2530] cursor-pointer transition select-none group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {/* Styled Checkbox */}
                <div
                  className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 transition ${
                    isChecked
                      ? 'bg-cyan-500 border-cyan-400 text-slate-950'
                      : 'border-white/[0.2] bg-black/20 group-hover:border-white/[0.4]'
                  }`}
                >
                  {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>

                {/* Layer Indicator */}
                <div className="w-3 flex items-center justify-center shrink-0">
                  {item.indicatorType === 'bar' && (
                    <span
                      className="w-3 h-1 rounded-sm inline-block"
                      style={{ backgroundColor: item.indicatorColor }}
                    />
                  )}
                  {item.indicatorType === 'dot' && (
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{ backgroundColor: item.indicatorColor }}
                    />
                  )}
                  {item.indicatorType === 'ring' && (
                    <span
                      className="w-2 h-2 rounded-full inline-block border"
                      style={{ borderColor: item.indicatorColor }}
                    />
                  )}
                </div>

                {/* Layer Title */}
                <span
                  className={`text-xs truncate ${
                    isChecked ? 'text-slate-200 font-medium' : 'text-slate-500'
                  }`}
                >
                  {item.label}
                </span>
              </div>

              {/* Eye Status Icon */}
              <div className="p-0.5 shrink-0">
                {isChecked ? (
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer: Layer Opacity */}
      <div className="pt-2.5 border-t border-white/[0.08] flex flex-col gap-1.5 shrink-0">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span>Layer Opacity</span>
          <span className="text-cyan-300 font-bold">{opacity}%</span>
        </div>
        <div className="relative flex items-center">
          <input
            type="range"
            min="20"
            max="100"
            value={opacity}
            onChange={(e) => onOpacityChange(Number(e.target.value))}
            className="w-full h-1.5 bg-[#1B2530] rounded-full appearance-none cursor-pointer accent-cyan-400 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};


import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin, Loader2, SignalHigh, AlertCircle } from 'lucide-react';

interface MapPickerProps {
  center: { lat: number; lng: number };
  accuracy?: number | null;
  onLocationSelect: (lat: number, lng: number) => void;
  isGettingLocation: boolean;
}

const MapPicker: React.FC<MapPickerProps> = ({ center, accuracy, onLocationSelect, isGettingLocation }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const isDraggingRef = useRef(false);

  // Custom Icon
  const customIcon = L.divIcon({
    html: `<div class="relative w-12 h-12 flex items-center justify-center">
             <div class="absolute inset-0 bg-blue-500/20 rounded-full animate-ping"></div>
             <div class="w-10 h-10 bg-blue-600 rounded-full border-4 border-white shadow-2xl flex items-center justify-center text-white relative z-10">
               <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
             </div>
           </div>`,
    className: '',
    iconSize: [48, 48],
    iconAnchor: [24, 48]
  });

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Initialize map
    mapRef.current = L.map(mapContainerRef.current, {
      zoomControl: false,
      scrollWheelZoom: true
    }).setView([center.lat, center.lng], 13);

    L.tileLayer('https://{s}.tile.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CARTO'
    }).addTo(mapRef.current);

    // Initial marker
    markerRef.current = L.marker([center.lat, center.lng], {
      draggable: true,
      icon: customIcon
    }).addTo(mapRef.current);

    markerRef.current.on('dragstart', () => {
      isDraggingRef.current = true;
    });

    markerRef.current.on('drag', () => {
      const pos = markerRef.current?.getLatLng();
      if (pos) {
        // Immediate state update in parent for visual feedback
        onLocationSelect(pos.lat, pos.lng);
      }
    });

    markerRef.current.on('dragend', () => {
      isDraggingRef.current = false;
      const pos = markerRef.current?.getLatLng();
      if (pos) {
        onLocationSelect(pos.lat, pos.lng);
      }
    });

    mapRef.current.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      markerRef.current?.setLatLng([lat, lng]);
      onLocationSelect(lat, lng);
    });

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync Map when center or accuracy changes from parent
  useEffect(() => {
    // If the user is dragging, don't interrupt with flyTo or setLatLng
    if (mapRef.current && markerRef.current && !isDraggingRef.current) {
      const zoomLevel = accuracy && accuracy < 50 ? 18 : 16;
      
      // Check if distance is significant enough to justify a flyTo (preventing tiny jumps)
      const currentMapCenter = mapRef.current.getCenter();
      const dist = currentMapCenter.distanceTo([center.lat, center.lng]);
      
      if (dist > 1) { // 1 meter threshold
        mapRef.current.flyTo([center.lat, center.lng], zoomLevel, { 
          duration: 1.5,
          easeLinearity: 0.25
        });
        markerRef.current.setLatLng([center.lat, center.lng]);
      }

      // Accuracy circle
      if (circleRef.current) {
        mapRef.current.removeLayer(circleRef.current);
      }

      if (accuracy) {
        circleRef.current = L.circle([center.lat, center.lng], {
          radius: accuracy,
          color: '#3b82f6',
          fillColor: '#3b82f6',
          fillOpacity: 0.1,
          weight: 1,
          dashArray: '5, 5'
        }).addTo(mapRef.current);
      } else {
        circleRef.current = null;
      }
    }
  }, [center, accuracy]);

  return (
    <div className="relative w-full h-[400px] rounded-[3.5rem] overflow-hidden border-2 border-slate-100 shadow-2xl group transition-all">
      <div ref={mapContainerRef} className="w-full h-full grayscale-[0.2] contrast-[1.05]" />
      
      {/* HUD Layer - Informational only, non-blocking */}
      <div className="absolute top-6 left-6 right-6 z-20 pointer-events-none flex flex-col items-start gap-3">
        {isGettingLocation ? (
          <div className="bg-blue-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-reveal border border-blue-400/30">
            <Loader2 size={18} className="animate-spin" />
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-widest leading-none">Scanning Satellites</span>
              <span className="text-[9px] font-bold opacity-80 mt-1 uppercase">Stabilizing Lat/Lng Lock</span>
            </div>
          </div>
        ) : (
          <div className="bg-slate-900/90 backdrop-blur-xl px-5 py-3 rounded-2xl border border-white/10 shadow-2xl flex items-center gap-3 animate-reveal">
            <div className={`w-2.5 h-2.5 rounded-full ${accuracy ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]' : 'bg-slate-500'}`} />
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-widest leading-none text-white">
                {accuracy ? 'Precision Lock' : 'Manual Coordinates'}
              </span>
              <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase">
                {accuracy ? `Accuracy Radius: ${Math.round(accuracy)}m` : 'Click map or drag pin to update'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Control Layer - Interactive */}
      <div className="absolute bottom-6 right-6 z-20 flex flex-col gap-3">
         <button 
           type="button"
           onClick={(e) => {
             e.stopPropagation();
             if (mapRef.current) mapRef.current.setView([center.lat, center.lng], 18, { animate: true });
           }}
           className="w-14 h-14 bg-white text-slate-900 rounded-2xl shadow-2xl hover:bg-blue-600 hover:text-white transition-all active:scale-90 border border-slate-100 flex items-center justify-center group/btn"
           title="Focus Marker"
         >
           <Crosshair size={24} className="group-hover/btn:rotate-90 transition-transform" />
         </button>
      </div>

      <div className="absolute bottom-6 left-6 z-20 bg-white/95 backdrop-blur-sm px-6 py-3 rounded-2xl border border-slate-100 shadow-2xl text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 pointer-events-none flex items-center gap-2">
        <MapPin size={12} className="text-blue-500" />
        Interactive Command Map
      </div>

      {/* Grid Overlay for aesthetic */}
      <div className="absolute inset-0 pointer-events-none border-[1px] border-slate-900/5 z-10 bg-[linear-gradient(rgba(0,0,0,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.03)_1px,transparent_1px)] bg-[size:40px_40px]"></div>
    </div>
  );
};

export default MapPicker;

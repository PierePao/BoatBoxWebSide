import './Dashboard.css';
import Sidebar from './Sidebar';
import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const boatIcon = new L.Icon({
  iconUrl: '/boat.png',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

interface BoatLocation {
  registration_number: string;
  last_updated: string;
  latitude: number;
  longitude: number;
  update_status: boolean;
}

export default function Dashboard() {
  const [boatLocations, setBoatLocations] = useState<BoatLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Helper to get day name
  function getDayName(date: Date) {
    return date.toLocaleDateString(undefined, { weekday: 'long' });
  }

  useEffect(() => {
    async function fetchBoatLocations() {
      setLoading(true);
      const { data, error } = await supabase
        .from('boat_current_location')
        .select('last_updated, latitude, longitude, update_status, boats_info(registration_number)')
        .order('last_updated', { ascending: false });
      if (error) {
        console.error('Error fetching boat locations:', error);
        setBoatLocations([]);
      } else {
        // Map registration_number from nested boats_info
        const mapped = (data || []).map((row: any) => ({
          registration_number: row.boats_info?.registration_number || '',
          last_updated: row.last_updated,
          latitude: row.latitude,
          longitude: row.longitude,
          update_status: row.update_status,
        }));
        setBoatLocations(mapped);
      }
      setLoading(false);
    }
    fetchBoatLocations();

    // Supabase realtime subscription
    const channel = supabase
      .channel('boat_current_location_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'boat_current_location',
      }, () => {
        fetchBoatLocations();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Helper component to fit map to markers
  function FitBounds({ locations }: { locations: BoatLocation[] }) {
    const map = useMap();
    useEffect(() => {
      if (locations.length === 0) return;
      const bounds = locations.map(loc => [loc.latitude, loc.longitude]);
      // Only fit bounds if there are valid coordinates
      if (bounds.length > 0) {
        map.fitBounds(bounds as [number, number][]);
      }
    }, [locations, map]);
    return null;
  }

  return (
    <div className="dashboard-layout" style={{ background: 'linear-gradient(135deg, #0a2342 0%, #19376d 100%)', minHeight: '100vh', width: '100vw', maxHeight: '100vh', display: 'flex', flexDirection: 'row', overflow: 'hidden' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'row', minWidth: 0, minHeight: '100vh', maxHeight: '100vh', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: '2vw' }}>
        <main className="main-content" style={{ background: '#fff', borderRadius: '1.5rem', margin: '0 0 0 1vw', padding: '1.5vw', boxShadow: '0 2px 16px #0001', flex: '1 1 700px', maxWidth: '900px', minWidth: '300px', alignSelf: 'center', width: '100%', minHeight: '350px', maxHeight: 'calc(90vh - 3vw)', height: 'calc(90vh - 3vw)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', overflow: 'hidden' }}>

          {/* ...existing dashboard content... */}
          <header className="main-header" style={{ display: 'flex', alignItems: 'center', background: 'rgba(25,55,109,0.95)', color: '#fff', borderRadius: '1rem', padding: '0.7rem 1.2rem', margin: '0 0 1.1rem 0', boxShadow: '0 2px 8px #0002', minHeight: '48px', height: '48px' }}>
            <h1 style={{ margin: 0, color: '#fff' }}>Boat Box </h1>
          </header>
          <section className="stats-grid" style={{ display: 'flex', gap: '0.7rem', marginBottom: '0.5rem' }}>
            <div className="stat-card" style={{ background: '#25406d', color: '#fff', borderRadius: '0.8rem', padding: '0.7rem 0.8rem', flex: 1, boxShadow: '0 2px 8px #0002', minHeight: '60px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start' }}>
              <div className="stat-title" style={{ fontWeight: 'bold', fontSize: '0.95rem', marginBottom: '0.15rem' }}>Boats Registered</div>
              <div className="stat-value" style={{ color: '#3fa7ff', fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '0.1rem' }}>{boatLocations.length}</div>
              <div className="stat-desc" style={{ fontSize: '0.85rem', color: '#e0e7ef' }}>Total boats in system</div>
            </div>
            <div className="stat-card" style={{ background: '#25406d', color: '#fff', borderRadius: '0.8rem', padding: '0.7rem 0.8rem', flex: 1, boxShadow: '0 2px 8px #0002', minHeight: '60px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start' }}>
              <div className="stat-title" style={{ fontWeight: 'bold', fontSize: '0.95rem', marginBottom: '0.15rem' }}>Date & Time</div>
              <div className="stat-value" style={{ fontWeight: 'bold', fontSize: '1rem', color: '#3fa7ff', marginBottom: '0.1rem' }}>{currentTime.toLocaleString()}</div>
              <div className="stat-desc" style={{ fontSize: '0.85rem', color: '#e0e7ef' }}>{getDayName(currentTime)}</div>
            </div>
            <div className="stat-card" style={{ background: '#25406d', color: '#fff', borderRadius: '0.8rem', padding: '0.7rem 0.8rem', flex: 1, boxShadow: '0 2px 8px #0002', minHeight: '60px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start' }}>
              <div className="stat-title" style={{ fontWeight: 'bold', fontSize: '0.95rem', marginBottom: '0.15rem' }}>Weather</div>
              <div className="stat-value" style={{ fontWeight: 'bold', fontSize: '1rem', color: '#3fa7ff', marginBottom: '0.1rem' }}>Sunny</div>
              <div className="stat-desc" style={{ fontSize: '0.85rem', color: '#e0e7ef' }}>Clear skies</div>
            </div>
          </section>
          <section className="messages-section" style={{ background: 'rgba(255,255,255,0.97)', borderRadius: '1rem', padding: '1.5rem', boxShadow: '0 2px 8px #0002', minHeight: '300px', height: 'auto' }}>
            <h2 style={{ color: '#19376d' }}>Recent Messages</h2>
            {/* Fixed header table */}
            <table className="messages-table" style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', position: 'sticky', top: 0, zIndex: 2 }}>
              <thead>
                <tr style={{ background: '#25406d' }}>
                  <th style={{ color: '#fff', textAlign: 'center', padding: '0.5rem 0.5rem', fontWeight: 'bold', width: '22%' }}>Registration Number</th>
                  <th style={{ color: '#fff', textAlign: 'center', padding: '0.5rem 0.5rem', fontWeight: 'bold', width: '28%' }}>Last Updated</th>
                  <th style={{ color: '#fff', textAlign: 'center', padding: '0.5rem 0.5rem', fontWeight: 'bold', width: '35%' }}>Location</th>
                  <th style={{ color: '#fff', textAlign: 'center', padding: '0.5rem 0.5rem', fontWeight: 'bold', width: '15%' }}>Status</th>
                </tr>
              </thead>
            </table>
            {/* Scrollable body table */}
            <div style={{ maxHeight: '180px', overflowY: 'auto', borderRadius: '0.7rem', marginTop: '-0.5rem' }}>
              <table className="messages-table" style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={4} style={{ textAlign: 'center', color: '#19376d', padding: '1rem' }}>Loading...</td></tr>
                  ) : boatLocations.length === 0 ? (
                    <tr><td colSpan={4} style={{ textAlign: 'center', color: '#19376d', padding: '1rem' }}>No data found.</td></tr>
                  ) : (
                    boatLocations.map((loc, idx) => (
                      <tr key={idx}>
                        <td style={{ padding: '0.5rem 0.5rem', color: '#19376d', width: '22%', textAlign: 'center' }}>{loc.registration_number}</td>
                        <td style={{ padding: '0.5rem 0.5rem', color: '#19376d', width: '28%', textAlign: 'center' }}>{new Date(loc.last_updated).toLocaleString()}</td>
                        <td style={{ padding: '0.5rem 0.5rem', color: '#19376d', width: '35%', textAlign: 'center' }}>{`${loc.latitude}, ${loc.longitude}`}</td>
                        <td style={{ padding: '0.5rem 0.5rem', color: loc.update_status ? '#27ae60' : '#e74c3c', fontWeight: 'bold', width: '15%', textAlign: 'center' }}>{loc.update_status ? 'Normal' : 'Emergency'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              {/* Hide scrollbar for Chrome, Edge, Safari */}
              <style>{`
                .messages-section div::-webkit-scrollbar {
                  display: none;
                }
                .messages-section div {
                  -ms-overflow-style: none; /* IE and Edge */
                  scrollbar-width: none; /* Firefox */
                }
              `}</style>
            </div>
          </section>
        </main>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 0, height: '100%', maxHeight: '100%' }}>
          <div className="map-container" style={{ height: 'calc(90vh - 3vw)', width: '100%', maxWidth: '400px', background: '#b3b8e0', borderRadius: '1.5rem', boxShadow: '0 2px 16px #0001', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', color: '#25406d', margin: '0 2vw 0 1vw' }}>
            <MapContainer center={[14.6, 120.98]} zoom={13} style={{ width: '100%', height: '100%', borderRadius: '1.5rem' }} scrollWheelZoom={true as any}>
              <FitBounds locations={boatLocations} />
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                // @ts-ignore
                attribution="&copy; OpenStreetMap contributors"
              />
              {boatLocations.map((loc, idx) => (
                <Marker key={idx} position={[loc.latitude, loc.longitude]} icon={boatIcon}>
                  <Popup>
                    <div>
                      <strong>{loc.registration_number}</strong><br />
                      {`Lat: ${loc.latitude}, Lng: ${loc.longitude}`}<br />
                      Status: {loc.update_status ? 'Normal' : 'Emergency'}
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>
      </div>
    </div>
  );
}


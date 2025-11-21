import React, { useEffect, useState, useRef } from "react";

// Simple single-file React component for a hackathon frontend prototype
// - Uses Tailwind classes for styling
// - Two modes: Driver (simulates sending GPS) and Customer (view tracking link)
// - Demo uses localStorage for "real-time" updates so it works without a backend.
// Replace localStorage with WebSocket / SSE / REST calls for a real implementation.

export default function BusTrackerApp() {
  const [mode, setMode] = useState(() => new URLSearchParams(window.location.search).get("mode") || "home");
  const [trackingId, setTrackingId] = useState(() => new URLSearchParams(window.location.search).get("id") || "bus-123");
  const [coords, setCoords] = useState({ lat: 28.6139, lng: 77.2090 }); // default New Delhi
  const [speed, setSpeed] = useState(0);
  const [etaMinutes, setEtaMinutes] = useState(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (mode === "customer") {
      // Poll localStorage for updates every 1.5s (demo). Replace with WebSocket/SSE.
      const id = setInterval(() => {
        const raw = localStorage.getItem(`track:${trackingId}`);
        if (raw) {
          try {
            const data = JSON.parse(raw);
            setCoords({ lat: data.lat, lng: data.lng });
            setSpeed(data.speed);
            setEtaMinutes(data.etaMinutes ?? null);
          } catch (e) {
            // ignore
          }
        }
      }, 1500);
      return () => clearInterval(id);
    }
  }, [mode, trackingId]);

  useEffect(() => {
    // clear any demo simulation when leaving driver mode
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  function startDriverSimulation(id) {
    // start a simple demo simulator that writes to localStorage
    if (intervalRef.current) clearInterval(intervalRef.current);
    let lat = 28.6139;
    let lng = 77.2090;
    let s = 30; // km/h
    let remaining = 18; // minutes to destination

    const push = () => {
      // simulate movement (move a little bit east each tick)
      lat += 0.0004;
      lng += 0.0006;
      s = Math.max(0, s + (Math.random() - 0.5) * 4);
      remaining = Math.max(0, remaining - 0.25);
      const payload = {
        lat: parseFloat(lat.toFixed(6)),
        lng: parseFloat(lng.toFixed(6)),
        speed: Math.round(s),
        etaMinutes: Math.round(remaining),
        timestamp: Date.now()
      };
      localStorage.setItem(`track:${id}`, JSON.stringify(payload));
    };

    // push immediately and then every 3s
    push();
    intervalRef.current = setInterval(push, 3000);
  }

  function stopDriverSimulation() {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }

  function renderHome() {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <h1 className="text-3xl font-semibold mb-4">Realtime Bus Tracking — Frontend Prototype</h1>
        <p className="mb-6 text-gray-700">Choose a role to try the demo:</p>
        <div className="flex gap-4">
          <button
            onClick={() => setMode("driver")}
            className="px-4 py-3 bg-blue-600 text-white rounded shadow-md hover:bg-blue-700"
          >
            I'm the Driver (send location)
          </button>
          <button
            onClick={() => setMode("customer")}
            className="px-4 py-3 bg-green-600 text-white rounded shadow-md hover:bg-green-700"
          >
            I'm the Passenger (track bus)
          </button>
        </div>

        <div className="mt-8 p-4 border rounded bg-gray-50">
          <h3 className="font-medium mb-2">How the prototype works</h3>
          <ul className="list-disc list-inside text-sm text-gray-700">
            <li>Driver mode simulates a mobile app sending GPS, speed, and ETA. It generates a shareable tracking ID.</li>
            <li>Passenger mode reads that data and shows the bus on a Google Maps embed and the current speed + ETA.</li>
            <li>Replace the localStorage simulator with a real WebSocket, SSE, or REST + push backend for production.</li>
          </ul>
        </div>
      </div>
    );
  }

  function renderDriver() {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">Driver — Send bus location</h2>
          <div>
            <button onClick={() => { stopDriverSimulation(); setMode('home'); }} className="text-sm text-red-600">Exit</button>
          </div>
        </div>

        <label className="block mb-2 text-sm">Tracking ID (share this with passengers)</label>
        <div className="flex gap-2 mb-4">
          <input value={trackingId} onChange={e => setTrackingId(e.target.value)} className="flex-1 px-3 py-2 border rounded" />
          <button
            onClick={() => startDriverSimulation(trackingId)}
            className="px-4 py-2 bg-blue-600 text-white rounded"
          >
            Start Sending
          </button>
          <button onClick={stopDriverSimulation} className="px-3 py-2 bg-gray-200 rounded">Stop</button>
        </div>

        <div className="p-4 border rounded">
          <p className="text-sm text-gray-600 mb-2">Share this link with customers to allow them to track:</p>
          <div className="bg-gray-100 p-3 rounded">
            <code className="block text-xs break-all">{window.location.origin + window.location.pathname + `?mode=customer&id=${encodeURIComponent(trackingId)}`}</code>
          </div>
          <p className="mt-3 text-xs text-gray-500">(In production you'd send a short link like https://yourapp.com/track/{trackingId})</p>
        </div>

        <div className="mt-6 p-4 border rounded">
          <h4 className="font-medium mb-2">Driver debug (what's being sent)</h4>
          <pre className="text-sm bg-black text-white p-3 rounded text-xs">{localStorage.getItem(`track:${trackingId}`) ?? 'No data yet'}</pre>
        </div>
      </div>
    );
  }

  function renderCustomer() {
    const googleMapsUrl = `https://www.google.com/maps?q=${coords.lat},${coords.lng}&z=16&output=embed`;
    const openInGoogleMaps = `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold">Passenger — Tracking: {trackingId}</h2>
          <div className="flex gap-2">
            <button onClick={() => setMode('home')} className="text-sm text-gray-600">Back</button>
            <button onClick={() => navigator.share?.({ title: 'Bus location', url: window.location.href })} className="px-3 py-1 bg-gray-100 rounded text-sm">Share</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <div className="w-full h-80 rounded overflow-hidden border">
              {/* Google Maps embed — we update src when coords change. For full-featured control replace with Maps JS API. */}
              <iframe title="map" className="w-full h-full" src={googleMapsUrl} />
            </div>

            <div className="mt-3 flex gap-3">
              <a href={openInGoogleMaps} target="_blank" rel="noreferrer" className="px-4 py-2 bg-blue-600 text-white rounded">Open in Google Maps</a>
              <button onClick={() => { window.location.href = `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}` }} className="px-4 py-2 bg-indigo-600 text-white rounded">Get Directions</button>
            </div>
          </div>

          <div className="p-4 border rounded bg-gray-50">
            <h4 className="font-medium mb-2">Bus status</h4>
            <p><span className="font-semibold">Latitude:</span> {coords.lat}</p>
            <p><span className="font-semibold">Longitude:</span> {coords.lng}</p>
            <p><span className="font-semibold">Speed:</span> {speed} km/h</p>
            <p><span className="font-semibold">ETA:</span> {etaMinutes === null ? 'Calculating…' : `${etaMinutes} min`}</p>

            <div className="mt-4">
              <label className="text-sm block mb-1">Enter tracking ID</label>
              <input value={trackingId} onChange={e => setTrackingId(e.target.value)} className="w-full px-3 py-2 border rounded" />
            </div>

            <div className="mt-4 text-xs text-gray-500">
              <p>Demo note: this prototype polls localStorage for updates generated by the Driver simulator. For real-time you should use WebSocket or Server-Sent Events to push updates from the driver mobile to clients.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 shadow">
        <div className="max-w-5xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded flex items-center justify-center">🚍</div>
            <div>
              <div className="font-semibold">Realtime Bus Tracker</div>
              <div className="text-xs opacity-80">Frontend prototype for hackathon</div>
            </div>
          </div>
          <nav>
            <button onClick={() => setMode('home')} className="text-sm opacity-90 mr-3">Home</button>
            <button onClick={() => setMode('driver')} className="text-sm mr-3">Driver</button>
            <button onClick={() => setMode('customer')} className="text-sm">Passenger</button>
          </nav>
        </div>
      </header>

      <main>
        {mode === 'home' && renderHome()}
        {mode === 'driver' && renderDriver()}
        {mode === 'customer' && renderCustomer()}
      </main>

      <footer className="border-t mt-8 py-4 text-center text-sm text-gray-500">Prototype — replace localStorage with a real-time backend (WebSocket / SSE / REST).</footer>
    </div>
  );
}

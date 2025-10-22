import React, { useEffect, useRef, useState, useMemo } from "react";
import { MapContainer, TileLayer , Marker, Popup, GeoJSON, CircleMarker, Polygon, useMapEvents, LayersControl, useMap, FeatureGroup } from "react-leaflet";
import { motion, AnimatePresence } from 'framer-motion';
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import shpjs from "shpjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { IoReorderThreeSharp } from "react-icons/io5";
import { IoMdCompass } from "react-icons/io"; // import icons
import { MdMyLocation } from "react-icons/md";
import { MdLayers } from "react-icons/md";
import { MdAddLocationAlt } from "react-icons/md";
import { PiPolygonDuotone } from "react-icons/pi";
import { MdOutlineLayers } from "react-icons/md";
import { CgCalibrate } from "react-icons/cg";
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';
import Sheetbtn from "../page/SheetButton";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import pointToLineDistance from "@turf/point-to-line-distance";
import polygonToLine from "@turf/polygon-to-line";
import { Fullscreen } from "lucide-react";
import 'leaflet-fullscreen/dist/Leaflet.fullscreen.js';
import 'leaflet-fullscreen/dist/leaflet.fullscreen.css';
import {  EditControl } from 'react-leaflet-draw';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';


// --- tuning constants ---
const DESIRED_ACCURACY = 25; // meters — aim for < 25m; set lower (10) if you need stricter
const SAMPLE_BUFFER_SIZE = 8; // keep this many recent samples and pick the best
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).href,
    iconUrl: new URL('leaflet/dist/images/marker-icon.png', import.meta.url).href,
    shadowUrl: new URL('leaflet/dist/images/marker-shadow.png', import.meta.url).href,
});

// function LanguageToggle({ language, setLanguage }) {
//   return (
//     <button
//       onClick={() => setLanguage(language === "en" ? "bn" : "en")}
//       style={{
//         position: "absolute",
//         top: 12,
//         left: 12,
//         zIndex: 2000,
//         padding: "6px 12px",
//         borderRadius: 6,
//         border: "none",
//         backgroundColor: "#1976d2",
//         color: "white",
//         cursor: "pointer",
//         fontWeight: "bold",
//       }}
//       title={language === "en" ? "Change Language to Bangla" : "Change Language to English"}
//     >
//       {language === "en" ? "বাংলা" : "English"}
//     </button>
//   );
// }


// helper to recenter map when location updates


// helper to recenter map when location updates
    function SetViewOnLocation({ location }) {
        const map = useMap();
        useEffect(() => {
            if (location) map.setView(location, 17, { animate: true });
        }, [location, map]);
        return null;
    }

  function MapControls({ location, geojsonData, language }) {
    const [nsOrientation, setNsOrientation] = useState(false);
    const map = useMap();
    const goToMyLocation = () => {
        if (location) {
        console.log('Flying to:', location);
        map.flyTo(location, 17, { animate: true });
        }
    };
    
    // const toggleNsPosition = () => {
    //   setNsOrientation((prev) => !prev);
    // };
    
    const goToOfficeLocation = () => {
        if (geojsonData && geojsonData.features && geojsonData.features.length > 0) {
        const feature = geojsonData.features[0];
        const coords = feature.geometry.coordinates;
        const center = Array.isArray(coords[0][0])
        ? [coords[0][0][1], coords[0][0][0]]
        : [coords[0][1], coords[0][0]];
        map.flyTo(center, 17);
        }
    };
    
    useEffect(() => {
        if (map.getContainer()) {
        map.getContainer().style.transition = "transform 0.3s ease";
        // map.getContainer().style.transform = nsOrientation ? "rotate(90deg)" : "rotate(0deg)";
        }
    }, [nsOrientation, map]);
    
    return (
        <div
            style={{
                position: "absolute",
                top: 50,
                right: 0,
                zIndex: 1500,
                display: "flex",
                flexDirection: "column",
                gap: 8,
                padding: 8,
            }}>
        <Button onClick={goToMyLocation} variant="outline" size="icon" className="bg-blue-100 hover:bg-blue-200">
            <MdMyLocation />
        </Button>
        {/* <Button onClick={toggleNsPosition} variant="outline" size="icon" className="bg-blue-100 hover:bg-blue-200">
            <IoMdCompass />
        </Button> */}
        <Button onClick={goToOfficeLocation} variant="outline" className="bg-blue-100 hover:bg-blue-200">
            <MdLayers style={{ marginRight: 5 }} />
                {language === "en" ? "Balumohal" : "বালুমহল"}
        </Button>
        </div>
    );
  }


    // LocationMarker component outside MapControls
    function LocationMarker({ location }) {
    const map = useMap();
    useEffect(() => {
        if (location) {
        map.flyTo(location, 17);
        }
    }, [location, map]);
    if (!location) return null;
    return (
        <Marker position={location}>
            <Popup>
                {language === "en" ? "You are here" : "আপনি এখানে আছেন"}
            </Popup>
        </Marker>
    );
    }

export default function MapWithBetterGPS() {
             // meters
                          // circular buffer of samples
    const [value, setValue] = useState("");
    const [geojsonData, setGeojsonData] = useState(null);
                                // [lat, lng]
    // --- end state ---
    const [location, setLocation] = useState(null);           // current best location
    const [status, setStatus] = useState("");
    const [language, setLanguage] = useState("en");
    const [isLogin, setIsLogin] = useState(true); // toggle between login and registration
    const [history, setHistory] = useState(() => {
        const saved = localStorage.getItem("locationHistory");
        return saved ? JSON.parse(saved) : [];
    });  
            // [lat, lng]
    const [accuracy, setAccuracy] = useState(null);
    const [address, setAddress] = useState("");              // reverse geocoded
    const [error, setError] = useState(null);
    const watchIdRef = useRef(null);
    const samplesRef = useRef([]);      // accuracy of current location
    // form submit handlers (to be implemented)
    const handleSubmit = (e) => {
        e.preventDefault();
        // your login or registration logic
    };
      const [polygons, setPolygons] = useState([]);
  const featureGroupRef = useRef(null);
    function calibrateNow() {
        samplesRef.current = [];
        setAddress("Calibrating — move a little and allow GPS to warm up...");
        if (!("geolocation" in navigator)) {
            setError("Geolocation not supported");
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const s = {
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                    accuracy: pos.coords.accuracy,
                    t: pos.timestamp,
                };
                    samplesRef.current.push(s);
                    setAccuracy(s.accuracy);
                    setLocation([s.lat, s.lng]);
                    // if (s.accuracy <= DESIRED_ACCURACY) reverseGeocode(s.lat, s.lng);
                },
                (err) => setError(err.message || "Calibration failed"),
                { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
            );
        }
     // Track user location
        useEffect(() => {
            if (!("geolocation" in navigator) || !geojsonData) return;
    
            const watchId = navigator.geolocation.watchPosition(
                (pos) => {
                    const s = {
                        lat: pos.coords.latitude,
                        lng: pos.coords.longitude,
                        accuracy: pos.coords.accuracy,
                        t: pos.timestamp,
                    };
                    // add to buffer for best sample selection
                    const buf = samplesRef.current;
                    buf.push(s);
                    if (buf.length > SAMPLE_BUFFER_SIZE) buf.shift();
                    const best = buf.reduce((a, b) => (a.accuracy <= b.accuracy ? a : b), buf[0]);

                    setAccuracy(best.accuracy);
                    setLocation([best.lat, best.lng]);

                    // reverse geocode if accurate
                    // if (best.accuracy <= DESIRED_ACCURACY && Date.now() - best.t < 5000) {
                    //     reverseGeocode(best.lat, best.lng);
                    // } else {
                    //     setAddress("Waiting for a more accurate GPS fix...");
                    // }
    
                    // --- geofence check using Turf ---
                    const geoPoint = { type: "Point", coordinates: [best.lng, best.lat] };
                    let inside = false;
                    let minDistance = Infinity;
    
                    geojsonData.features.forEach((feature) => {
                        if (booleanPointInPolygon(geoPoint, feature)) {
                            inside = true;
                        } else {
                            const d = pointToLineDistance(
                                geoPoint,
                                polygonToLine(feature),
                                { units: "kilometers" }
                            );
                            if (d < minDistance) minDistance = d;
                        }
                    });
    
                    if (inside) {
                        setStatus("✅ You are inside the target area!");
                    } else {
                        setStatus(`❌ You are outside the target area. Distance: ${minDistance.toFixed(2)} km`);
                    }
                },
                (err) => setError(err.message || "Error obtaining location."),
                { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
            );
            
            return () => navigator.geolocation.clearWatch(watchId);
        }, [geojsonData]);
    
        useEffect(() => {
            if (!("geolocation" in navigator)) {
                setError("Geolocation not supported by this browser.");
                return;
            }
            // success handler
            const onSuccess = (pos) => {
                const s = {
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                    accuracy: pos.coords.accuracy, // meters (smaller = better)
                    t: pos.timestamp,
                };
        
                const buf = samplesRef.current;
                buf.push(s);
                if (buf.length > SAMPLE_BUFFER_SIZE) buf.shift();
    
                // pick the best (smallest accuracy) sample from buffer
                const best = buf.reduce((a, b) => (a.accuracy <= b.accuracy ? a : b), buf[0]);
    
                setAccuracy(best.accuracy);
                setLocation([best.lat, best.lng]);
    
                // only reverse geocode when accuracy is acceptable (avoids noisy addresses)
                if (best.accuracy <= DESIRED_ACCURACY) {
                    // only reverse geocode if the best sample is fresh (last 5s)
                    if (Date.now() - best.t < 5000) reverseGeocode(best.lat, best.lng);
                }
                else {
                    setAddress("Waiting for a more accurate GPS fix...");
                }
            };
    
            const onError = (err) => {
                setError(err.message || "Error obtaining location.");
            };

            // watchPosition will continuously deliver improved samples; high accuracy requested
            watchIdRef.current = navigator.geolocation.watchPosition(onSuccess, onError, {
                enableHighAccuracy: true,
                maximumAge: 0,
                timeout: 20000,
            });
    
            return () => {
                if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current);
            };
        }, []);
    
        // simple client-side reverse geocode using Nominatim (OpenStreetMap).
        // For production use a server-side proxy or a paid geocode API (Google/Mapbox) to avoid rate limits.
        async function reverseGeocode(lat, lon) {
            try {
                const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&addressdetails=1`;
                const res = await fetch(url);
                if (!res.ok) throw new Error("Reverse geocode failed");
                const data = await res.json();
                setAddress(data.display_name || "");
            } catch (e) {
                console.error(e);
                setAddress("Unable to fetch address (try again).");
            }
        }

        // user-triggered calibration: clears buffer and requests a fresh high-accuracy reading
        
        useEffect(() => {
            const timer = setInterval(() => {
                if (location && geojsonData && accuracy !== null) {
                    // geofence check
                    const geoPoint = { type: "Point", coordinates: [location[1], location[0]] };
                    let inside = false;
                    geojsonData.features.forEach(feature => {
                        if (booleanPointInPolygon(geoPoint, feature)) inside = true;
                    });
                    // Save history item with accuracy
                    setHistory(h => {
                        const newHist = [
                            ...h,
                            {
                                lat: location[0],
                                lng: location[1],
                                inside,
                                timestamp: Date.now(),
                                accuracy
                            }
                        ];
                        localStorage.setItem("locationHistory", JSON.stringify(newHist));
                        return newHist;
                    });
                }
            }, 60000); // every 60s
    
            return () => clearInterval(timer);
        }, [location, geojsonData, accuracy]);
    
        useEffect(() => {
            const saved = localStorage.getItem("locationHistory");
            if (saved) setHistory(JSON.parse(saved));
        }, []);
    
        useEffect(() => {
            if (history.length > 0) {
                localStorage.setItem("locationHistory", JSON.stringify(history));
            }
        }, [history]);


    // --- main effects --- 
    // Load shapefile zip (local or from URL)
    // useEffect(() => {
    //     async function loadShapefile() {
    //      try {
    //             const response = await fetch("/office.zip"); // put your zip file in public folder
    //             const arrayBuffer = await response.arrayBuffer();
    //             const geojson = await shpjs(arrayBuffer);
    //             console.log("Loaded GeoJSON:", geojson);
    //             setGeojsonData(geojson);
    //         } catch (err) {
    //             console.error("Failed to load shapefile:", err);
    //         }
    //     }
    //     loadShapefile();
    // }, []);

    // const filteredHistory = useMemo(() => {
    //     const now = Date.now();

    //     return history.filter((pt) => {
    //     // Time filtering
    //     if (timeFilter !== "") {
    //         const minutes = parseInt(timeFilter, 10);
    //         const cutoff = now - minutes * 60000;
    //         if (pt.timestamp < cutoff) return false;
    //     }

    //     // Inside filtering
    //     //   if (insideFilter !== "") {
    //     //     if (insideFilter === "true" && !pt.inside) return false;
    //     //     if (insideFilter === "false" && pt.inside) return false;
    //     //   }

    //     return true;
    //     });
    // }, [history, timeFilter, insideFilter]);

    
    const ScaleControl = () => {
        const map = useMap();
        useEffect(() => {
            const scale = L.control.scale({ position: 'bottomleft' });
            scale.addTo(map);
            return () => {
                scale.remove();
            };
        }, [map]);
        return null;
    }

    const FullscreenControl = () => {
        const map = useMap();
        useEffect(() => {
            const fullscreen = L.control.fullscreen({ position: 'topleft' });
            fullscreen.addTo(map);
            return () => {
                fullscreen.remove();
            };
        }, [map]);
        return null;
    }  
    
    const LayersControl = () => {
        const map = useMap();
        useEffect(() => {
            const layersControl = L.control.layers({
                "OSM": L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                    attribution: "&copy; OpenStreetMap contributors"
                }),
                "Streets": L.tileLayer("http://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
                    subdomains: ["mt0", "mt1", "mt2", "mt3"]
                }),
                "Satellite": L.tileLayer("http://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}", {
                    subdomains: ["mt0", "mt1", "mt2", "mt3"]
                }),
                "Hybrid": L.tileLayer("http://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}", {
                    subdomains: ["mt0", "mt1", "mt2", "mt3"]
                }),
                "Terrain": L.tileLayer("http://{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}", {
                    subdomains: ["mt0", "mt1", "mt2", "mt3"]
                })
            }, {}, { position: 'bottomright', collapsed: false });
            layersControl.addTo(map);
            return () => {
                layersControl.remove();
            };
        }, [map]);
        return null;
    }   

  const onCreated = (e) => {
    const { layerType, layer } = e;
    if (layerType === 'polygon') {
      const latlngs = layer.getLatLngs();
      setPolygons((prev) => [...prev, latlngs]);
      alert(`Polygon drawn with ${latlngs[0].length} points.`);
    }
  };

    return (
        <div style={{ height: "100vh", width: "100vw", position: "relative" }}>
            <MapContainer center={[23.8103, 90.4125]} zoom={12} style={{ height: "100vh", width: "100%" }} >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
              <FeatureGroup ref={featureGroupRef}>
                    <EditControl
                        position="bottomright"
                        onCreated={onCreated}
                        draw={{
                            rectangle: false,
                            circle: false,
                            circlemarker: false,
                            marker: false,
                            polyline: false,
                            polygon: true,  // enable polygon drawing
                        }}
                        edit={{
                            remove: true,
                        }}
                    />
                </FeatureGroup>
              <LayersControl />
                {/* <LanguageToggle language={language} setLanguage={setLanguage} /> */}
                <ScaleControl />
                <FullscreenControl />
                      {location && (
                      <Marker position={location} >
                              <Popup>
                                 <div>
                                      <strong>You are here</strong>
                                      <div style={{ marginTop: 6 }}>
                                           {/* {address ? <div>{address}</div> : <div>Address: (resolving...)</div>} */}
                                          <div>Accuracy: {accuracy ? `${Math.round(accuracy)} m` : "—"}</div>
                                      </div>
                                  </div>
                              </Popup>
                        </Marker>
                      )}
                         {geojsonData && (
                          <GeoJSON
                             data={geojsonData}
                             interactive={false} // polygon won't block clicks
                          />
                          )}
                         {history.map((pt, idx) => (
                           <CircleMarker
                              key={idx}
                              center={[pt.lat, pt.lng]}
                              radius={7} // increased for easier clicking
                              zIndexOffset={1000 - idx} // newer points on top
                              pathOptions={{
                                  color: pt.inside ? "green" : "red",
                                  fillColor: pt.inside ? "green" : "red",
                                  fillOpacity: 0.7
                              }}>
                            <Popup>
                                    <div>
                                      <div><strong>Time:</strong> {new Date(pt.timestamp).toLocaleString()}</div>
                                    <div><strong>Inside:</strong> <span style={{ color: pt.inside ? "green" : "red" }}>{pt.inside ? "True" : "False"}</span></div>
                                          {pt.accuracy !== undefined && (
                                          <div><strong>Accuracy:</strong> {Math.round(pt.accuracy)} m</div>
                                          )}
                                    </div>
                              </Popup>
                            </CircleMarker>
                          ))}
                <SetViewOnLocation location={location} />
                <MapControls language={language} location={location} geojsonData={geojsonData} />
                <Sheetbtn />
            </MapContainer>
            <div
                style={{
                        position: "absolute",
                        left: 50,
                        top: 12,
                        zIndex: 1500,
                        background: "rgba(255,255,255,0.95)",
                        padding: "8px 10px",
                        borderRadius: 8,
                        boxShadow: "0 4px 8px rgba(0,0,0,0.12)",
                        fontSize: 13,
                        maxWidth: 320,
                    }}
                >
                    <div style={{ marginBottom: 6 }}>
                        <strong>GPS status</strong>
                    </div>
                    <div>Accuracy: {accuracy ? `${Math.round(accuracy)} m` : "waiting..."}</div>
                    <div>{status}</div>
                    <div style={{ marginTop: 6, minHeight: 20 }}>{address || (error ? <span style={{ color: "red" }}>{error}</span> : "Resolving address...")}</div>
                    <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                    <button onClick={calibrateNow} style={{ padding: "6px 10px", borderRadius: 6, cursor: "pointer" }}>
                      Calibrate now
                    </button>
                    </div>
                    <div style={{ marginTop: 8, fontSize: 12, color: "#444" }}>
                        Tip:
                        <ul style={{ marginTop: 4, paddingLeft: 16 }}>
                            <li>On Windows: Settings → Privacy & Security → Location → Allow apps to access location.</li>
                            <li>For best results, use a mobile device with GPS.</li>
                        </ul>
                    </div>
                </div>
        {/* <MapContainer center={[23.8103, 90.4125]} zoom={12} style={{ height: "100vh", width: "100%" }}>
            <LayersControl position="bottomright">
                <BaseLayer checked name="OpenStreetMap">
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution="&copy; OpenStreetMap contributors"
                />
                </BaseLayer>

                <BaseLayer name="Standard Map (Google)">
                <TileLayer
                    url="http://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
                    subdomains={["mt0","mt1","mt2","mt3"]}
                />
                </BaseLayer>

                <BaseLayer name="Satellite (Google)">
                <TileLayer
                    url="http://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
                    subdomains={["mt0","mt1","mt2","mt3"]}
                />
                </BaseLayer>

                <BaseLayer name="Hybrid (Google)">
                <TileLayer
                    url="http://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}"
                    subdomains={["mt0","mt1","mt2","mt3"]}
                />
                </BaseLayer>

                <BaseLayer name="Terrain (Google)">
                <TileLayer
                    url="http://{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}"
                    subdomains={["mt0","mt1","mt2","mt3"]}
                />
                </BaseLayer>
            </LayersControl>
        </MapContainer> */}
      {/* <CustomLayerSwitcher currentLayer={currentLayer} setCurrentLayer={setCurrentLayer} /> */}

    
            {/* small overlay with status + calibrate button */}

            {/* Overlay to darken background a bit */}
      {/* <div style={{
        position: "absolute",
        top: 0, left: 0,
        height: "100%", width: "100%",
        backgroundColor: "rgba(0, 0, 0, 0.3)",
        pointerEvents: "none"
      }} /> */}

      {/* Centered form container */}
      {/* <div style={{
        position: "absolute",
        top: "50%", left: "50%",
        transform: "translate(-50%, -50%)",
        backgroundColor: "rgba(255, 255, 255, 0.85)",
        padding: "24px 32px",
        borderRadius: 12,
        boxShadow: "0 8px 16px rgba(0,0,0,0.3)",
        minWidth: 320,
        maxWidth: 400,
        zIndex: 10,
      }}>
        <h2 style={{ marginBottom: 24, textAlign: "center" }}>{isLogin ? "Login" : "Register"}</h2>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div style={{ marginBottom: 16 }}>
              <label htmlFor="username" style={{ display: "block", marginBottom: 4 }}>Username</label>
              <input type="text" id="username" name="username" required style={{ width: "100%", padding: 8, borderRadius: 4, border: "1px solid #ccc" }} />
            </div>
          )}

          <div style={{ marginBottom: 16 }}>
            <label htmlFor="email" style={{ display: "block", marginBottom: 4 }}>Email</label>
            <input type="email" id="email" name="email" required style={{ width: "100%", padding: 8, borderRadius: 4, border: "1px solid #ccc" }} />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label htmlFor="password" style={{ display: "block", marginBottom: 4 }}>Password</label>
            <input type="password" id="password" name="password" required style={{ width: "100%", padding: 8, borderRadius: 4, border: "1px solid #ccc" }} />
          </div>

          <button type="submit" style={{
            width: "100%",
            padding: 12,
            backgroundColor: "#1976d2",
            color: "white",
            border: "none",
            borderRadius: 6,
            fontWeight: "bold",
            cursor: "pointer"
          }}>
            {isLogin ? "Login" : "Register"}
          </button>
        </form>

        <p style={{ marginTop: 16, textAlign: "center" }}>
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => setIsLogin(!isLogin)} style={{ border: "none", background: "none", color: "#1976d2", cursor: "pointer", fontWeight: "bold" }}>
            {isLogin ? "Register" : "Login"}
          </button>
        </p>
      </div> */}
    </div>
        
    );
}
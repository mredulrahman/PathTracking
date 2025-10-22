import React, { useState, useRef } from "react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IoReorderThreeSharp } from "react-icons/io5";
import { MdAddLocationAlt } from "react-icons/md";
import { PiPolygonDuotone } from "react-icons/pi";
import { CgCalibrate } from "react-icons/cg";
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import { GeoJSON } from 'react-leaflet';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents  } from "react-leaflet";
import "leaflet/dist/leaflet.css";




// Default marker icon fix for React Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});
export default function Sheetbtn() {
    const [position, setPosition] = useState(null);
  const [address, setAddress] = useState("");
    const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    locatedWithin: "",
    phone: "",
    website: "",
    description: "",
  });
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [geojsonData, setGeojsonData] = useState(null);
  const [open, setOpen] = useState(false);
  // Trigger file input click
  const handleChooseFile = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

    
    // Trigger file input click
  // Upload the selected GeoJSON file
  const handleUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
     
    setUploading(true);
    
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/api/map/upload/plots", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      console.log(result);
      if (response.ok) {
        alert("GeoJSON uploaded successfully.");
        // Optional: additional action like refreshing data
      } else {
        alert("Upload error: " + (result.error || "Unknown error"));
      }
    } catch (error) {
      alert("Upload failed: " + error.message);
    } finally {
      setUploading(false);
      // Clear input so same file can be selected again if needed
      event.target.value = null;
    }
  };

  // 🧭 Reverse geocode using Nominatim (OpenStreetMap)
  const reverseGeocode = async (lat, lon) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`
      );
      const data = await response.json();
      if (data && data.display_name) {
        setAddress(data.display_name);
      } else {
        setAddress("Unknown location");
      }
    } catch (error) {
      console.error("Reverse geocoding failed:", error);
      setAddress("Error retrieving address");
    }
  };

  // 📍 Map click handler
  function LocationMarker() {
    useMapEvents({
      click(e) {
        const { lat, lng } = e.latlng;
        setPosition({ lat, lng });
        reverseGeocode(lat, lng);
      },
    });
    return position === null ? null : <Marker position={position}></Marker>;
  }

 // 💾 Save place
  const handleSave = () => {
    if (!formData.name || !position) {
      alert("Please click on the map and enter a place name!");
      return;
    }

    const newPlace = {
      ...formData,
      address,
      lat: position.lat,
      lng: position.lng,
      photoName: photo ? photo.name : null,
    };

    console.log("🗺️ New Place Added:", newPlace);
    alert(`✅ Added "${formData.name}" successfully!`);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

    // 🖼️ Handle photo upload and preview
  const handlePhotoUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setPhoto(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  return (
      <div style={{
                    position: "absolute",
                    right: 12,
                    top: 12,
                    zIndex: 999,
                    fontSize: 13,
                    maxWidth: 350,
                }}>
                <Sheet>
                <SheetTrigger asChild>
                    <Button variant="outline" size="icon" className="bg-blue-100 hover:bg-blue-200"><IoReorderThreeSharp /></Button>
                </SheetTrigger>
                <SheetContent className="z-[1500] w-48 sm:w-64 overflow-scroll bg-blue-100">
                    {/* Time Filter */}
                        <h3 className="p-3">Map Control</h3>
                        <div className="p-2 flex flex-col gap-2 sticky top-0 bg-blue-100">
                            
                            {/* ✅ Dialog inside Sheet */}
            <Dialog>
              <DialogTrigger asChild>
                <Button className="bg-blue-800 text-white hover:bg-blue-900 w-[220px] font-normal rounded-full">
                  <MdAddLocationAlt /> Add new place
                </Button>
              </DialogTrigger>

              <DialogContent className="z-[1500] h-[500px] overflow-scroll sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Add Place</DialogTitle>
                  <DialogDescription>
                    Choose location
                  </DialogDescription>
                </DialogHeader>

                {/* 🗺️ Mini OpenStreetMap */}
        <div className="h-[300px] rounded-md overflow-hidden border mb-4">
          <MapContainer
            center={[23.685, 90.3563]} // Bangladesh center
            zoom={7}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <LocationMarker />
          </MapContainer>
        </div>
            {position && (
              <p className="text-sm text-gray-600">
                📍 Selected: {position.lat.toFixed(4)}, {position.lng.toFixed(4)}
              </p>
            )}

        {/* 📝 Place Info Form */}
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Place Name</Label>
            <Input
              id="name"
              name="name"
              placeholder="e.g. Café Arabica"
              value={formData.name}
              onChange={handleChange}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              name="category"
              placeholder="e.g. Restaurant, Park, School"
              value={formData.category}
              onChange={handleChange}
            />
          </div>

           <div className="grid gap-2">
            <Label htmlFor="locatedWithin">Located Within (optional)</Label>
            <Input
              id="locatedWithin"
              name="locatedWithin"
              placeholder="e.g. Bashundhara City Mall"
              value={formData.locatedWithin}
              onChange={handleChange}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="phone">Phone (optional)</Label>
            <Input
              id="phone"
              name="phone"
              placeholder="+880 1XXXXXXXXX"
              value={formData.phone}
              onChange={handleChange}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="website">Website (optional)</Label>
            <Input
              id="website"
              name="website"
              placeholder="https://example.com"
              value={formData.website}
              onChange={handleChange}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="address">Address (auto-filled)</Label>
            <Input
              id="address"
              name="address"
              placeholder="Click map to set location"
              value={address}
              readOnly
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              placeholder="Short details about the place"
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="photo">Add Photo (optional)</Label>
            <Input
              id="photo"
              name="photo"
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
            />
            {preview && (
              <img
                src={preview}
                alt="Preview"
                className="mt-2 w-32 h-32 object-cover rounded-md border"
              />
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              name="address"
              placeholder="Will auto-fill after clicking map"
              value={address}
              readOnly
            />
          </div>



          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              placeholder="Optional details"
              value={formData.description}
              onChange={handleChange}
            />
          </div>

        </div>
              

                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button onClick={handleSave}>Save Place</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

                            <Button className="bg-blue-800 text-white hover:bg-blue-900 w-[220px] font-normal rounded-full">
                                <PiPolygonDuotone /> Draw new polygon
                            </Button>
                            <input
                                type="file"
                                ref={fileInputRef}
                                accept=".geojson,application/json"
                                style={{ display: "none" }}
                                onChange={handleUpload}
                            />
                            <Button className="bg-blue-800 text-white hover:bg-blue-900 w-[220px] font-normal rounded-full" onClick={handleChooseFile}
                            variant="outline" disabled={uploading}>
                                {uploading ? "Uploading..." : "Upload GeoJSON"}
                            </Button>
                            <Button className="bg-blue-100 hover:bg-blue-50 text-black w-[220px] font-normal rounded-full outline-1 outline-offset-1 outline-solid">
                                <CgCalibrate /> Calibrate
                            </Button>
                        <hr className="border-gray-300" />
                        </div>
                        <div>
                            <h3 className="p-3">Information Support</h3>
                            <div className="w-[220px] p-2">
                                <button
                                    className="w-[220px] px-4 py-2 text-left bg-blue-200 flex justify-between items-center rounded-t-md hover:bg-blue-300 text-black font-medium"
                                    onClick={() => setOpen(!open)}
                                    aria-expanded={open}
                                    aria-controls="accordion-content"
                                > Balumohals
                                    {open ? <FiChevronUp /> : <FiChevronDown />}
                                </button>
                                <AnimatePresence initial={false}>
                                    {open && (
                                    <motion.div
                                        id="accordion-content"
                                        initial="collapsed"
                                        animate="open"
                                        exit="collapsed"
                                        variants={{
                                        open: { opacity: 1, height: 'auto' },
                                        collapsed: { opacity: 0, height: 0 }
                                        }}
                                        transition={{ duration: 0.3, ease: 'easeInOut' }}
                                        className="overflow-hidden flex flex-col px-4 py-2 text-left bg-blue-200 justify-between items-center w-[220px] rounded-b-md mb-2 gap-2"
                                    >
                                        <button className="bg-blue-100 text-center rounded-md w-[200px]">Drazer's location </button>
                                        <button className="bg-blue-100 text-center rounded-md w-[200px]">Hydrographic Survey</button>
                                        <button className="bg-blue-100 text-center rounded-md w-[200px]">Ijara related notice</button>
                                    </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>
                    <div className="p-2 flex flex-col ">
                        <Button className="bg-blue-100 hover:bg-blue-50 text-black w-[220px] font-normal rounded-full">
                                Jolmohals
                        </Button>
                    </div>

                    {/* <div className="flex items-center space-x-.5 mb-4 mt-3"> */}
                        {/* <select
                            value={timeFilter}
                            onChange={(e) => setTimeFilter(e.target.value)}
                            className="mb-4 ml-2 w-70 rounded-2xl border border-gray-300 px-2 py-1 outline-blue-500 cursor-pointer hover:bg-indigo-500 hover:text-white transition-all duration-200"
                        >
                            <option value="">All Times</option>
                            <option value="5">Last 5 minutes</option>
                            <option value="10">Last 10 minutes</option>
                            <option value="30">Last 30 minutes</option>
                            <option value="60">Last 60 minutes</option>
                        </select> */}

                        {/* Inside Filter */}
                        {/* <select
                            value={insideFilter}
                            onChange={(e) => setInsideFilter(e.target.value)}
                            className="mb-4 ml-2 w-40 rounded-2xl border border-gray-300 px-2 py-1 outline-blue-500 cursor-pointer hover:bg-indigo-500 hover:text-white transition-all duration-200"
                        >
                            <option value="true">True</option>
                            <option value="false">False</option>
                        </select> */}
                    {/* </div> */}

                    {/* <table>
                        <tbody>
                            <tr style={{ textAlign: "left", marginRight: 10 }}>
                                <td className="text-center"><strong>Location</strong></td>
                                <td><strong>Time</strong></td>
                                <td><strong>Accuracy</strong></td>
                                <td><strong>Inside</strong></td>
                            </tr>
                            <hr style={{ margin: "8px 0" }} />
                            {filteredHistory.map((pt, idx) => (
                                <tr key={idx} style={{ textAlign: "left", marginRight: 10, padding: "4px 0" }}>
                                    <td>{pt.lat}, {pt.lng}</td>
                                            <td>{new Date(pt.timestamp).toLocaleString('en-GB', {
                                                minute: '2-digit',
                                                second: '2-digit',
                                            })}</td>
                                            <td>{Math.round(pt.accuracy)} m</td>
                                            <td style={{ color: pt.inside ? "green" : "red" }}>{pt.inside ? "True" : "False"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <hr style={{ margin: "8px 0" }} />
                            </table> */}
                    {/* <SheetFooter>
                    <Button type="submit">Save changes</Button>
                    <SheetClose asChild>
                        <Button variant="outline">Close</Button>
                    </SheetClose>
                    </SheetFooter> */}
                </SheetContent>
            </Sheet>
            </div>
  )
}

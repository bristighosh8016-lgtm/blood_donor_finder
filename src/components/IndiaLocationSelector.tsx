import { useMemo, useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import {
  INDIA_STATES_AND_UTS,
  isValidIndianPin,
  lookupCoordinates,
} from '../data/indiaLocations';
import type { IndianLocation } from '../types/blood';

interface IndiaLocationSelectorProps {
  value: Partial<IndianLocation>;
  onChange: (next: Partial<IndianLocation>) => void;
  allowAllOption?: boolean;
  compact?: boolean;
  showAddressField?: boolean;
}

export function IndiaLocationSelector({
  value,
  onChange,
  allowAllOption = false,
  compact = false,
  showAddressField = false,
}: IndiaLocationSelectorProps) {
  const [pinLookupLoading, setPinLookupLoading] = useState(false);
  const [pinLookupStatus, setPinLookupStatus] = useState<string | null>(null);

  const selectedState = useMemo(
    () => INDIA_STATES_AND_UTS.find((s) => s.name === value.state),
    [value.state]
  );

  const districts = selectedState?.districts ?? [];
  const selectedDistrict = useMemo(
    () => districts.find((d) => d.name === value.district),
    [districts, value.district]
  );

  const cities = selectedDistrict?.cities ?? [];
  const selectedCity = useMemo(
    () => cities.find((c) => c.name === value.city),
    [cities, value.city]
  );

  const areas = selectedCity?.areas ?? [];

  const handleStateChange = (stateName: string) => {
    setPinLookupStatus(null);
    if (!stateName) {
      onChange({
        country: 'India',
        state: '',
        district: '',
        city: '',
        area: '',
        pincode: '',
        address: value.address || '',
      });
      return;
    }
    const st = INDIA_STATES_AND_UTS.find((s) => s.name === stateName);
    const firstDist = st?.districts[0];
    const firstCity = firstDist?.cities[0];
    const firstArea = firstCity?.areas[0];
    if (allowAllOption) {
      const coords = lookupCoordinates(stateName);
      onChange({
        ...value,
        country: 'India',
        state: stateName,
        district: '',
        city: '',
        area: '',
        pincode: '',
        lat: coords.lat,
        lng: coords.lng,
      });
    } else {
      onChange({
        ...value,
        country: 'India',
        state: stateName,
        district: firstDist?.name ?? '',
        city: firstCity?.name ?? '',
        area: firstArea?.name ?? '',
        pincode: firstArea?.pincode ?? '',
        lat: firstArea?.lat ?? firstCity?.lat,
        lng: firstArea?.lng ?? firstCity?.lng,
      });
    }
  };

  const handleDistrictChange = (districtName: string) => {
    setPinLookupStatus(null);
    if (!districtName) {
      const coords = lookupCoordinates(value.state);
      onChange({
        ...value,
        district: '',
        city: '',
        area: '',
        pincode: '',
        lat: coords.lat,
        lng: coords.lng,
      });
      return;
    }
    const dist = districts.find((d) => d.name === districtName);
    const firstCity = dist?.cities[0];
    const firstArea = firstCity?.areas[0];
    if (allowAllOption) {
      const coords = lookupCoordinates(value.state, districtName);
      onChange({
        ...value,
        district: districtName,
        city: '',
        area: '',
        pincode: '',
        lat: coords.lat,
        lng: coords.lng,
      });
    } else {
      onChange({
        ...value,
        district: districtName,
        city: firstCity?.name ?? '',
        area: firstArea?.name ?? '',
        pincode: firstArea?.pincode ?? '',
        lat: firstArea?.lat ?? firstCity?.lat,
        lng: firstArea?.lng ?? firstCity?.lng,
      });
    }
  };

  const handleCityChange = (cityName: string) => {
    setPinLookupStatus(null);
    if (!cityName) {
      const coords = lookupCoordinates(value.state, value.district);
      onChange({
        ...value,
        city: '',
        area: '',
        pincode: '',
        lat: coords.lat,
        lng: coords.lng,
      });
      return;
    }
    const cityObj = cities.find((c) => c.name === cityName);
    const firstArea = cityObj?.areas[0];
    if (allowAllOption) {
      onChange({
        ...value,
        city: cityName,
        area: '',
        pincode: '',
        lat: cityObj?.lat,
        lng: cityObj?.lng,
      });
    } else {
      onChange({
        ...value,
        city: cityName,
        area: firstArea?.name ?? '',
        pincode: firstArea?.pincode ?? '',
        lat: firstArea?.lat ?? cityObj?.lat,
        lng: firstArea?.lng ?? cityObj?.lng,
      });
    }
  };

  const handleAreaChange = (areaName: string) => {
    const areaObj = areas.find((a) => a.name === areaName);
    onChange({
      ...value,
      area: areaName,
      pincode: areaObj ? areaObj.pincode : value.pincode || '',
      lat: areaObj?.lat ?? selectedCity?.lat ?? value.lat,
      lng: areaObj?.lng ?? selectedCity?.lng ?? value.lng,
    });
  };

  const handlePinLookup = async (pinToLookup: string) => {
    if (!isValidIndianPin(pinToLookup)) return;
    setPinLookupLoading(true);
    setPinLookupStatus(null);
    try {
      const res = await fetch(`/api/locations/pincode/${encodeURIComponent(pinToLookup)}`);
      const data = (await res.json()) as {
        state?: string;
        district?: string;
        city?: string;
        area?: string;
        pincode?: string;
        lat?: number | null;
        lng?: number | null;
        error?: string;
      };
      if (res.ok && data.state && data.district && data.city) {
        onChange({
          ...value,
          country: 'India',
          state: data.state,
          district: data.district,
          city: data.city,
          area: data.area || value.area || '',
          pincode: pinToLookup,
          lat: data.lat !== undefined ? data.lat : null,
          lng: data.lng !== undefined ? data.lng : null,
        });
        setPinLookupStatus(`Resolved: ${data.area || data.city}, ${data.district}, ${data.state}`);
      } else {
        setPinLookupStatus(data.error || 'PIN not in preset directory; enter locality manually.');
      }
    } catch {
      setPinLookupStatus('Unable to reach PIN directory; enter details manually.');
    } finally {
      setPinLookupLoading(false);
    }
  };

  const handlePinChange = (pin: string) => {
    const digitsOnly = pin.replace(/\D/g, '').slice(0, 6);
    setPinLookupStatus(null);
    const coords = isValidIndianPin(digitsOnly)
      ? lookupCoordinates(value.state, value.district, value.city, value.area, digitsOnly)
      : { lat: value.lat, lng: value.lng };
    onChange({
      ...value,
      pincode: digitsOnly,
      lat: coords.lat,
      lng: coords.lng,
    });
    if (isValidIndianPin(digitsOnly)) {
      void handlePinLookup(digitsOnly);
    }
  };

  const selectClass =
    'w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-[#252525] focus:border-[#C62828] focus:outline-none focus:ring-2 focus:ring-[#C62828]/15 disabled:bg-neutral-100 disabled:text-neutral-500';
  const labelClass = 'block text-xs font-medium text-neutral-700 mb-1.5';

  // Ensure custom district/city/area resolved via India Post API still displays cleanly in dropdowns/inputs
  const districtInPresets = districts.some((d) => d.name === value.district);
  const cityInPresets = cities.some((c) => c.name === value.city);
  const areaInPresets = areas.some((a) => a.name === value.area);

  return (
    <div className="space-y-4">
      <div
        className={`grid grid-cols-1 ${
          compact ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-3'
        } gap-4`}
      >
        {/* Country */}
        <div>
          <label className={labelClass}>Country</label>
          <input
            type="text"
            value="India (+91)"
            readOnly
            aria-label="Country"
            className="w-full rounded-lg border border-neutral-200 bg-neutral-100 px-3 py-2.5 text-sm font-medium text-neutral-700 cursor-not-allowed"
          />
        </div>

        {/* State / Union Territory */}
        <div>
          <label className={labelClass}>State / Union Territory</label>
          <select
            value={value.state || ''}
            onChange={(e) => handleStateChange(e.target.value)}
            className={selectClass}
          >
            <option value="">
              {allowAllOption ? 'All 28 States & 8 UTs' : 'Select State / UT'}
            </option>
            <optgroup label="Indian States (28)">
              {INDIA_STATES_AND_UTS.filter((s) => s.type === 'State').map((st) => (
                <option key={st.code} value={st.name}>
                  {st.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Union Territories (8)">
              {INDIA_STATES_AND_UTS.filter((s) => s.type === 'Union Territory').map((st) => (
                <option key={st.code} value={st.name}>
                  {st.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        {/* District */}
        <div>
          <label className={labelClass}>District</label>
          {districts.length > 0 && (districtInPresets || !value.district) ? (
            <select
              value={value.district || ''}
              onChange={(e) => handleDistrictChange(e.target.value)}
              disabled={!value.state}
              className={selectClass}
            >
              <option value="">{allowAllOption ? 'All Districts' : 'Select District'}</option>
              {districts.map((dist) => (
                <option key={dist.name} value={dist.name}>
                  {dist.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={value.district || ''}
              onChange={(e) => onChange({ ...value, district: e.target.value })}
              placeholder="Enter district"
              className={selectClass}
            />
          )}
        </div>

        {/* City / Town */}
        <div>
          <label className={labelClass}>City / Town</label>
          {cities.length > 0 && (cityInPresets || !value.city) ? (
            <select
              value={value.city || ''}
              onChange={(e) => handleCityChange(e.target.value)}
              disabled={!value.district}
              className={selectClass}
            >
              <option value="">{allowAllOption ? 'All Cities' : 'Select City'}</option>
              {cities.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={value.city || ''}
              onChange={(e) => onChange({ ...value, city: e.target.value })}
              placeholder="Enter city or town"
              className={selectClass}
            />
          )}
        </div>

        {/* Area / Locality */}
        <div>
          <label className={labelClass}>Area / Locality</label>
          {areas.length > 0 && !allowAllOption && (areaInPresets || !value.area) ? (
            <select
              value={value.area || ''}
              onChange={(e) => handleAreaChange(e.target.value)}
              className={selectClass}
            >
              <option value="">Select Area / Locality</option>
              {areas.map((a) => (
                <option key={a.name} value={a.name}>
                  {a.name} ({a.pincode})
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={value.area || ''}
              onChange={(e) => handleAreaChange(e.target.value)}
              list="india-area-suggestions"
              placeholder={allowAllOption ? 'Any locality (optional)' : 'Enter locality / area'}
              className={selectClass}
            />
          )}
          {areas.length > 0 && allowAllOption && (
            <datalist id="india-area-suggestions">
              {areas.map((a) => (
                <option key={a.name} value={a.name} />
              ))}
            </datalist>
          )}
        </div>

        {/* 6-Digit PIN Code with Auto-Lookup */}
        <div>
          <label className={labelClass}>PIN Code (6 digits — auto-fills location)</label>
          <div className="flex gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={value.pincode || ''}
              onChange={(e) => handlePinChange(e.target.value)}
              placeholder="e.g. 713216"
              className={`${selectClass} font-mono tabular-nums`}
            />
            <button
              type="button"
              disabled={!isValidIndianPin(value.pincode || '') || pinLookupLoading}
              onClick={() => handlePinLookup(value.pincode || '')}
              title="Lookup Indian PIN Code"
              className="px-3 rounded-lg border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {pinLookupLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
            </button>
          </div>
          {value.pincode && !isValidIndianPin(value.pincode) && (
            <p className="mt-1 text-xs text-[#D32F2F]">Enter a valid 6-digit Indian PIN code.</p>
          )}
          {pinLookupStatus && (
            <p className="mt-1 text-xs text-neutral-600">{pinLookupStatus}</p>
          )}
        </div>
      </div>

      {showAddressField && (
        <div>
          <label className={labelClass}>Street Address / Landmark (Approximate Location)</label>
          <input
            type="text"
            value={value.address || ''}
            onChange={(e) => onChange({ ...value, address: e.target.value })}
            placeholder="e.g. Sector 2B, Near Junction Mall, City Centre, Durgapur"
            className={selectClass}
          />
        </div>
      )}
    </div>
  );
}

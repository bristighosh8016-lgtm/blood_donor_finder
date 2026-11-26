import { Link } from 'react-router-dom';
import { Droplet, Phone } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-white border-t border-neutral-200 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-neutral-200">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5 font-display font-bold text-lg text-[#252525]">
              <span className="w-7 h-7 rounded-lg bg-[#C62828] text-white flex items-center justify-center shrink-0">
                <Droplet className="w-4 h-4 fill-current" aria-hidden="true" />
              </span>
              <span>Blood Donor Finder – India</span>
            </div>
            <p className="text-sm text-neutral-600 max-w-md leading-relaxed">
              Voluntary blood donor registry and emergency coordination network built for Indian
              hospitals, blood centres, and families across all 28 States and 8 Union Territories.
            </p>
            <p className="text-xs text-neutral-500">
              All donations are strictly voluntary and non-remunerated (₹0) per National Blood
              Transfusion Council (NBTC) India guidelines.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#252525]">Platform</h3>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <Link to="/find-donors" className="hover:text-[#C62828] transition-colors">
                  Find Blood Donors
                </Link>
              </li>
              <li>
                <Link to="/emergency-requests" className="hover:text-[#C62828] transition-colors">
                  Emergency Requests
                </Link>
              </li>
              <li>
                <Link to="/become-a-donor" className="hover:text-[#C62828] transition-colors">
                  Become a Donor
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-[#C62828] transition-colors">
                  Donor Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#252525]">India Emergency Helplines</h3>
            <div className="text-sm text-neutral-600 space-y-1.5">
              <p className="flex items-center gap-2 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#C62828]" aria-hidden="true" />
                <span>National Health &amp; Blood Helpline: 104 / 108</span>
              </p>
              <p className="text-xs text-neutral-500">
                Mobile format: +91 · Distance: Kilometers (km) · Time zone: Asia/Kolkata (IST)
              </p>
              <p className="text-xs text-neutral-500">
                Default demo hub: Durgapur, Paschim Bardhaman, West Bengal (PIN 713216)
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} Blood Donor Finder – India. Public Healthcare Initiative.</p>
          <p>Country: India · Currency: INR (₹) · 6-Digit PIN Verified</p>
        </div>
      </div>
    </footer>
  );
}

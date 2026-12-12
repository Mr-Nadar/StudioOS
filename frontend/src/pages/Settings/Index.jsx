import { useEffect, useState } from "react";
import { Save, RotateCcw, Bell, Shield, Palette, Globe, UserCircle2 } from "lucide-react";

const SETTINGS_KEY = "studioos.settings";

const DEFAULT_SETTINGS = {
  businessName: "StudioOS",
  ownerName: "Studio Admin",
  email: "admin@studioos.local",
  phone: "",
  timezone: "Asia/Kolkata",
  currency: "INR",
  dateFormat: "DD/MM/YYYY",
  compactMode: false,
  emailAlerts: true,
  pushAlerts: true,
  autoArchiveCompleted: false,
  theme: "midnight",
  accentColor: "blue",
};

function loadSettings() {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function Settings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSettings(loadSettings());
  }, []);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setSettings((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="mt-2 text-gray-400">Configure StudioOS preferences and account defaults.</p>
        </div>
        {saved && <span className="rounded-full bg-emerald-500/15 px-4 py-2 text-sm text-emerald-400">Saved locally</span>}
      </div>

      <div className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
        <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <section className="space-y-4">
            <div className="flex items-center gap-3">
              <UserCircle2 size={18} className="text-blue-400" />
              <h2 className="text-xl font-semibold">Profile</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-gray-400">Business Name</label>
                <input name="businessName" value={settings.businessName} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-600" />
              </div>
              <div>
                <label className="mb-2 block text-sm text-gray-400">Owner Name</label>
                <input name="ownerName" value={settings.ownerName} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-600" />
              </div>
              <div>
                <label className="mb-2 block text-sm text-gray-400">Email</label>
                <input name="email" value={settings.email} onChange={handleChange} type="email" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-600" />
              </div>
              <div>
                <label className="mb-2 block text-sm text-gray-400">Phone</label>
                <input name="phone" value={settings.phone} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-600" />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-3">
              <Globe size={18} className="text-cyan-400" />
              <h2 className="text-xl font-semibold">Localization</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm text-gray-400">Timezone</label>
                <select name="timezone" value={settings.timezone} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-600">
                  <option value="Asia/Kolkata">Asia/Kolkata</option>
                  <option value="UTC">UTC</option>
                  <option value="Asia/Dubai">Asia/Dubai</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm text-gray-400">Currency</label>
                <select name="currency" value={settings.currency} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-600">
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm text-gray-400">Date Format</label>
                <select name="dateFormat" value={settings.dateFormat} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-600">
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-3">
              <Bell size={18} className="text-yellow-400" />
              <h2 className="text-xl font-semibold">Notifications</h2>
            </div>
            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              {[
                { label: "Email alerts", name: "emailAlerts" },
                { label: "Push alerts", name: "pushAlerts" },
                { label: "Auto archive completed projects", name: "autoArchiveCompleted" },
                { label: "Compact mode", name: "compactMode" },
              ].map((item) => (
                <label key={item.name} className="flex items-center justify-between gap-4 text-sm text-gray-300">
                  <span>{item.label}</span>
                  <input type="checkbox" name={item.name} checked={Boolean(settings[item.name])} onChange={handleChange} className="h-4 w-4 accent-blue-500" />
                </label>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-3">
              <Palette size={18} className="text-purple-400" />
              <h2 className="text-xl font-semibold">Theme</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-gray-400">Theme</label>
                <select name="theme" value={settings.theme} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-600">
                  <option value="midnight">Midnight</option>
                  <option value="graphite">Graphite</option>
                  <option value="sunrise">Sunrise</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm text-gray-400">Accent Color</label>
                <select name="accentColor" value={settings.accentColor} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-600">
                  <option value="blue">Blue</option>
                  <option value="green">Green</option>
                  <option value="purple">Purple</option>
                  <option value="cyan">Cyan</option>
                </select>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="submit" className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 transition hover:bg-blue-700">
              <Save size={16} /> Save Settings
            </button>
            <button type="button" onClick={handleReset} className="flex items-center gap-2 rounded-lg bg-slate-700 px-6 py-3 transition hover:bg-slate-600">
              <RotateCcw size={16} /> Reset
            </button>
          </div>
        </form>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-6 flex items-center gap-3">
              <Shield size={18} className="text-green-400" />
              <h2 className="text-xl font-semibold">Current Profile</h2>
            </div>
            <div className="space-y-3 text-sm text-gray-300">
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4"><span className="text-gray-400">Business</span><span>{settings.businessName}</span></div>
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4"><span className="text-gray-400">Owner</span><span>{settings.ownerName}</span></div>
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4"><span className="text-gray-400">Timezone</span><span>{settings.timezone}</span></div>
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4"><span className="text-gray-400">Currency</span><span>{settings.currency}</span></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-4 text-xl font-semibold">Notes</h2>
            <div className="space-y-3 text-sm text-gray-400">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">These settings are saved locally for now. No backend settings module exists yet.</div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">This keeps the Settings screen usable without changing the backend architecture.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react'

export default function Settings() {
  const [branch, setBranch] = useState('QNL Mobility - Bengaluru HQ')
  const [email, setEmail] = useState('support@qnlmoblity.com')
  const [notifications, setNotifications] = useState(true)
  const [darkMode, setDarkMode] = useState(false)

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Heading */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">General Settings</h2>
        <p className="text-sm text-gray-400 mt-1">Configure workspace branches, custom contact channels, and system preferences.</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-50 shadow-sm overflow-hidden">
        
        {/* Branch settings */}
        <div className="p-6 space-y-4">
          <h3 className="text-base font-bold text-gray-900">Dealership Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Dealership Branch Name</label>
              <input
                type="text"
                value={branch}
                onChange={e => setBranch(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-600 focus:outline-none focus:border-navy-700 font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Support Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-600 focus:outline-none focus:border-navy-700 font-medium"
              />
            </div>
          </div>
        </div>

        {/* System Settings toggles */}
        <div className="p-6 space-y-4">
          <h3 className="text-base font-bold text-gray-900">System Preferences</h3>
          
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-semibold text-gray-800">Email & WhatsApp Notifications</p>
              <p className="text-xs text-gray-400">Receive alerts when PDI reports fail or new test drives are requested.</p>
            </div>
            <button 
              onClick={() => setNotifications(!notifications)}
              className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-300 focus:outline-none ${
                notifications ? 'bg-blue-600' : 'bg-gray-200'
              }`}
            >
              <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${
                notifications ? 'translate-x-5' : 'translate-x-0'
              }`} />
            </button>
          </div>

          <div className="flex items-center justify-between py-2 border-t border-gray-50">
            <div>
              <p className="text-sm font-semibold text-gray-800">Advanced Developer Log mode</p>
              <p className="text-xs text-gray-400">Log detailed database transaction queries in console.</p>
            </div>
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-300 focus:outline-none ${
                darkMode ? 'bg-blue-600' : 'bg-gray-200'
              }`}
            >
              <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${
                darkMode ? 'translate-x-5' : 'translate-x-0'
              }`} />
            </button>
          </div>
        </div>

        {/* API access */}
        <div className="p-6 space-y-4">
          <h3 className="text-base font-bold text-gray-900">Access Control Keys</h3>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Web WhatsApp Webhook Token</label>
            <div className="relative">
              <input
                type="password"
                value="qnl_whatsapp_production_secret_key_token"
                readOnly
                className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-4 pr-12 py-2.5 text-sm text-gray-400 select-all font-mono"
              />
              <button 
                onClick={() => alert('API credentials token copied!')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 font-semibold text-xs border border-gray-200 bg-white px-2.5 py-1 rounded"
              >
                Copy
              </button>
            </div>
          </div>
        </div>

        {/* Save button */}
        <div className="p-6 bg-gray-50 flex justify-end">
          <button 
            onClick={() => alert('Settings successfully updated!')}
            className="px-6 py-2.5 bg-navy-700 hover:bg-navy-800 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm"
          >
            Save Changes
          </button>
        </div>

      </div>
    </div>
  )
}

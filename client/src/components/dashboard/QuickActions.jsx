const actions = [
  { label: 'Add Vehicle',         icon: '🚗', color: 'bg-blue-500   hover:bg-blue-600' },
  { label: 'Create Order',        icon: '📋', color: 'bg-green-500  hover:bg-green-600' },
  { label: 'Assign PDI',          icon: '🔧', color: 'bg-yellow-500 hover:bg-yellow-600' },
  { label: 'Schedule Test Drive', icon: '🛣️',  color: 'bg-purple-500 hover:bg-purple-600' },
  { label: 'Generate Report',     icon: '📈', color: 'bg-indigo-500 hover:bg-indigo-600' },
]

export default function QuickActions() {
  return (
    <div className="flex flex-wrap gap-3">
      {actions.map(a => (
        <button
          key={a.label}
          className={`${a.color} text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors`}
        >
          <span>{a.icon}</span>
          <span>{a.label}</span>
        </button>
      ))}
    </div>
  )
}
